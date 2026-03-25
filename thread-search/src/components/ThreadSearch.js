'use client'

import { useState, useRef, useCallback } from 'react'
import styles from './ThreadSearch.module.css'

// ── Helpers ───────────────────────────────────────────────────────────────────
function tagClass(intent) {
  const k = intent?.toLowerCase()
  if (k === 'research') return `${styles.tag} ${styles.tagResearch}`
  if (k === 'explore')  return `${styles.tag} ${styles.tagExplore}`
  if (k === 'verify')   return `${styles.tag} ${styles.tagVerify}`
  if (k === 'compare')  return `${styles.tag} ${styles.tagCompare}`
  return `${styles.tag} ${styles.tagCustom}`
}

function nowStr() {
  return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

// ── Search via Flask/DuckDuckGo proxy ────────────────────────────────────────
// Flask backend returns: [{ title, body, href, source }]
// Next.js rewrites /api/search → http://localhost:5003/api/search
async function doSearch(query) {
  const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || 'Search failed')
  }
  return res.json() // returns array directly
}

// ── ResultItem ────────────────────────────────────────────────────────────────
function ResultItem({ result, idx, onFork }) {
  const [expanded, setExpanded] = useState(false)
  // DuckDuckGo fields: title, body, href
  return (
    <div className={styles.result}>
      <span className={styles.resultNum}>{String(idx + 1).padStart(2, '0')}</span>
      <a
        className={styles.resultTitle}
        href={result.href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={e => { e.stopPropagation() }}
      >
        {result.title}
      </a>
      {result.href && (
        <div className={styles.resultUrl}>
          {(() => { try { return new URL(result.href).hostname } catch { return result.href } })()}
        </div>
      )}
      <div
        className={styles.snippet}
        style={{ maxHeight: expanded ? '200px' : '0', overflow: 'hidden', transition: 'max-height 0.2s ease' }}
      >
        {result.body}
      </div>
      <div className={styles.resultActions}>
        <button className={styles.btnExpand} onClick={() => setExpanded(e => !e)}>
          {expanded ? 'COLLAPSE' : 'EXPAND'}
        </button>
        <button className={styles.btnFork} onClick={() => onFork(result.title)}>
          ⌥ FORK
        </button>
      </div>
    </div>
  )
}

// ── SearchCard ────────────────────────────────────────────────────────────────
function SearchCard({ node, globalIdx, onFork }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className={styles.node} data-depth={node.depth}>
      <div className={`${styles.card} ${node.depth > 0 ? styles.cardForked : ''}`}>
        {/* HEAD */}
        <div className={styles.cardHead} onClick={() => setCollapsed(c => !c)}>
          <span className={styles.cardNum}>{String(globalIdx + 1).padStart(2, '0')}</span>
          <div className={styles.cardMain}>
            {node.forkFrom && (
              <div className={styles.forkFrom}>↳ forked · "{node.forkFrom}"</div>
            )}
            <div className={styles.query}>{node.query}</div>
            <div className={styles.cardMeta}>
              <span className={tagClass(node.intent)}>{node.intent?.toUpperCase()}</span>
              <span className={styles.time}>{node.time}</span>
              {!node.loading && node.results && (
                <span className={styles.time}>{node.results.length} results</span>
              )}
            </div>
          </div>
          <button className={styles.toggleBtn}>{collapsed ? '[+]' : '[–]'}</button>
        </div>

        {/* BODY */}
        {!collapsed && (
          <div className={styles.cardBody}>
            {node.loading && (
              <div className={styles.loading}>
                <div className={styles.spinner} />
                searching…
              </div>
            )}
            {node.error && (
              <div className={styles.error}>Error: {node.error}</div>
            )}
            {!node.loading && node.results && (
              <>
                {node.results.map((r, i) => (
                  <ResultItem
                    key={i}
                    result={r}
                    idx={i}
                    onFork={(title) => onFork(node.id, title)}
                  />
                ))}
              </>
            )}
          </div>
        )}
        {collapsed && !node.loading && node.results && (
          <div className={styles.collapsedSummary} onClick={() => setCollapsed(false)}>
            — {node.results.length} results hidden · click to expand
          </div>
        )}
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function ThreadSearch() {
  const [nodes, setNodes] = useState([])
  const [query, setQuery] = useState('')
  const [intent, setIntent] = useState('research')
  const [customIntent, setCustomIntent] = useState('')
  const [forkCtx, setForkCtx] = useState(null)
  const [isSearching, setIsSearching] = useState(false)
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)
  const nodeId = useRef(0)

  const activeIntent = customIntent.trim() || intent

  const submit = useCallback(async () => {
    const q = query.trim()
    if (!q || isSearching) return
    setIsSearching(true)

    const parentNode = forkCtx ? nodes.find(n => n.id === forkCtx.parentId) : null
    const depth = parentNode ? Math.min(parentNode.depth + 1, 3) : 0
    const id = nodeId.current++

    const newNode = {
      id,
      query: q,
      intent: activeIntent,
      time: nowStr(),
      loading: true,
      results: null,
      error: null,
      depth,
      parentId: forkCtx?.parentId ?? null,
      forkFrom: forkCtx?.title ?? null,
    }

    setNodes(prev => {
      if (forkCtx) {
        const idx = prev.findIndex(n => n.id === forkCtx.parentId)
        const next = [...prev]
        next.splice(idx + 1, 0, newNode)
        return next
      }
      return [...prev, newNode]
    })

    setQuery('')
    setForkCtx(null)
    setIsSearching(false)
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60)

    try {
      const results = await doSearch(q)
      setNodes(prev => prev.map(n => n.id === id ? { ...n, loading: false, results } : n))
    } catch (err) {
      setNodes(prev => prev.map(n => n.id === id ? { ...n, loading: false, error: err.message } : n))
    }
  }, [query, intent, customIntent, forkCtx, nodes, isSearching, activeIntent])

  const handleFork = (parentId, title) => {
    setForkCtx({ parentId, title })
    textareaRef.current?.focus()
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
  }

  return (
    <div className={styles.root}>
      {/* HEADER */}
      <header className={styles.header}>
        <div className={styles.logo}>
          <div className={styles.logoMark}>
            <svg viewBox="0 0 10 10" fill="none" width="10" height="10">
              <line x1="1" y1="2" x2="9" y2="2" stroke="#2a4a8a" strokeWidth="1.2"/>
              <line x1="1" y1="5" x2="7" y2="5" stroke="#2a4a8a" strokeWidth="1.2"/>
              <line x1="1" y1="8" x2="5" y2="8" stroke="#2a4a8a" strokeWidth="1.2"/>
            </svg>
          </div>
          ThreadSearch
        </div>
        <div className={styles.headerRight}>
          {nodes.length} NODE{nodes.length !== 1 ? 'S' : ''} · SESSION
        </div>
      </header>

      {/* BODY */}
      <main className={styles.body}>
        {nodes.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyTitle}>Start your thread.</div>
            <div className={styles.emptySub}>every search adds to a running record ↓</div>
          </div>
        ) : (
          <div className={styles.thread}>
            {nodes.map((node, i) => (
              <SearchCard key={node.id} node={node} globalIdx={i} onFork={handleFork} />
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </main>

      {/* COMPOSE */}
      <div className={styles.compose}>
        <div className={styles.composeInner}>
          {forkCtx && (
            <div className={styles.forkBanner}>
              <span>⌥ FORK FROM: "{forkCtx.title}"</span>
              <button className={styles.forkCancel} onClick={() => setForkCtx(null)}>✕ cancel</button>
            </div>
          )}
          <div className={styles.inputRow}>
            <textarea
              ref={textareaRef}
              className={styles.textarea}
              rows={1}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKey}
              placeholder={forkCtx ? `Dig deeper on "${forkCtx.title}"…` : 'What are you looking for…'}
              onInput={e => {
                e.target.style.height = 'auto'
                e.target.style.height = Math.min(e.target.scrollHeight, 80) + 'px'
              }}
            />
            <button
              className={styles.submitBtn}
              onClick={submit}
              disabled={!query.trim() || isSearching}
            >
              {isSearching ? '…' : 'SEARCH ↵'}
            </button>
          </div>
          <div className={styles.intentRow}>
            <span className={styles.intentLabel}>INTENT</span>
            <div className={styles.intentChips}>
              {['research', 'explore', 'verify', 'compare'].map(i => (
                <button
                  key={i}
                  className={`${styles.chip} ${!customIntent && intent === i ? styles[`activeChip_${i}`] : ''}`}
                  onClick={() => { setIntent(i); setCustomIntent('') }}
                >
                  {i}
                </button>
              ))}
            </div>
            <input
              className={styles.customInput}
              placeholder="custom intent…"
              value={customIntent}
              onChange={e => setCustomIntent(e.target.value)}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
