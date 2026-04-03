/**
 * ORBIT Search Engine — Frontend
 * ================================
 * Node-based visual search interface. Each search query becomes a draggable
 * node on an infinite canvas. Nodes connect via animated SVG edges and support
 * Deeper (drill-down) and Branch (related thread) child queries, both with
 * automatic context inheritance from the parent node.
 *
 * Features:
 *   - Multi-tree canvas with per-tree tab switching
 *   - Animated camera (flyTo) with fit-all view
 *   - Back / forward navigation history per tree
 *   - Results side panel (click any result card to expand)
 *   - Togglable connecting edges  [L]
 *   - Organize mode: drag nodes freely, edges update live  [O]
 *   - Deeper / Branch interactions with context inheritance
 *   - Node deletion with animated fade-out
 * */

// ─────────────────────────────────────────────────────────────────────────────
// State
// ─────────────────────────────────────────────────────────────────────────────
const app = { trees: [], activeTree: null, started: false, linesOn: true, organizeMode: false };
const el  = {
    landing:        document.getElementById('landing'),
    topbar:         document.getElementById('topbar'),
    canvasRoot:     document.getElementById('canvas-root'),
    treeTabs:       document.getElementById('tree-tabs'),
    landingInput:   document.getElementById('landing-input'),
    tbInput:        document.getElementById('tb-input'),
    sidePanel:      document.getElementById('side-panel'),
};
let NODE_ID = 0;

// ─────────────────────────────────────────────────────────────────────────────
// Tree management
// ─────────────────────────────────────────────────────────────────────────────
function createTree(query) {
    const world = document.createElement('div');
    world.className = 'tree-world';
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.classList.add('tree-svg-layer');
    world.appendChild(svg);
    el.canvasRoot.appendChild(world);

    const tree = {
        id: ++NODE_ID, query, nodes: [], edges: [],
        world, svgLayer: svg, scale: 1, tx: 0, ty: 0,
        tabEl: null, navHistory: [], navIndex: -1
    };

    const tab = document.createElement('button');
    tab.className = 'tree-tab';
    tab.textContent = query; tab.title = query;
    tab.addEventListener('click', () => switchToTree(tree));
    el.treeTabs.appendChild(tab);
    tree.tabEl = tab;

    app.trees.push(tree);
    switchToTree(tree);
    return tree;
}

function switchToTree(tree) {
    app.trees.forEach(t => { t.world.classList.remove('active'); t.tabEl.classList.remove('active'); });
    tree.world.classList.add('active');
    tree.tabEl.classList.add('active');
    app.activeTree = tree;
    applyTransform();
    updateNavButtons();
}

// ─────────────────────────────────────────────────────────────────────────────
// Back / forward navigation
// ─────────────────────────────────────────────────────────────────────────────
function updateNavButtons() {
    const tree = app.activeTree;
    document.getElementById('nav-back').disabled    = !tree || tree.navIndex <= 0;
    document.getElementById('nav-forward').disabled = !tree || tree.navIndex >= tree.navHistory.length - 1;
}

function pushNavHistory(nodeId) {
    const tree = app.activeTree;
    tree.navHistory = tree.navHistory.slice(0, tree.navIndex + 1);
    tree.navHistory.push(nodeId);
    tree.navIndex = tree.navHistory.length - 1;
    updateNavButtons();
    setActiveNode(nodeId);
}

function setActiveNode(nodeId) {
    const tree = app.activeTree;
    tree.nodes.forEach(n => n.element.classList.toggle('active-node', n.id === nodeId));
}

function navigateBack() {
    const tree = app.activeTree;
    if (!tree || tree.navIndex <= 0) return;
    tree.navIndex--;
    const id = tree.navHistory[tree.navIndex];
    flyToNode(id); setActiveNode(id); updateNavButtons();
}

function navigateForward() {
    const tree = app.activeTree;
    if (!tree || tree.navIndex >= tree.navHistory.length - 1) return;
    tree.navIndex++;
    const id = tree.navHistory[tree.navIndex];
    flyToNode(id); setActiveNode(id); updateNavButtons();
}

function flyToNode(nodeId) {
    const node = app.activeTree.nodes.find(n => n.id === nodeId);
    if (!node) return;
    flyTo(node.wx + 180, node.wy + node.h() / 2, Math.max(app.activeTree.scale, 0.75));
}

// ─────────────────────────────────────────────────────────────────────────────
// Utility
// ─────────────────────────────────────────────────────────────────────────────
function esc(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
function uid()  { return ++NODE_ID; }
function getContext(node) {
    if (!node) return '';
    return node.query.trim().split(/\s+/).slice(0, 3).join(' ');
}

// ─────────────────────────────────────────────────────────────────────────────
// Results side panel
// ─────────────────────────────────────────────────────────────────────────────
function openSidePanel(result, sourceNode) {
    document.getElementById('sp-title').textContent   = result.title;
    document.getElementById('sp-url').textContent     = result.url;
    document.getElementById('sp-snippet').textContent = result.snippet;
    document.getElementById('sp-open-link').href      = result.url;
    document.getElementById('sp-followup-btn').onclick = () => {
        closeSidePanel();
        doSearch(result.title, sourceNode, false);
    };
    el.sidePanel.classList.add('open');
}

function closeSidePanel() { el.sidePanel.classList.remove('open'); }

// ─────────────────────────────────────────────────────────────────────────────
// Togglable lines
// ─────────────────────────────────────────────────────────────────────────────
function toggleLines() {
    app.linesOn = !app.linesOn;
    el.canvasRoot.classList.toggle('lines-hidden', !app.linesOn);
    document.getElementById('lines-btn').classList.toggle('lines-off', !app.linesOn);
}

// ─────────────────────────────────────────────────────────────────────────────
// Organize mode
// ─────────────────────────────────────────────────────────────────────────────
function toggleOrganize() {
    app.organizeMode = !app.organizeMode;
    document.body.classList.toggle('organize-mode', app.organizeMode);
    document.getElementById('organize-btn').classList.toggle('active', app.organizeMode);
    document.getElementById('organize-banner').classList.toggle('show', app.organizeMode);
}

// ─────────────────────────────────────────────────────────────────────────────
// Drag and drop
// ─────────────────────────────────────────────────────────────────────────────
function updateEdgeNow(edge) {
    const tree = app.activeTree;
    const fn   = tree.nodes.find(n => n.id === edge.from);
    const tn   = tree.nodes.find(n => n.id === edge.to);
    if (!fn || !tn || !edge.element) return;
    const x1 = fn.wx + (fn.element.offsetWidth  || 360);
    const y1 = fn.wy + (fn.element.offsetHeight || 300) / 2;
    const x2 = tn.wx;
    const y2 = tn.wy + (tn.element.offsetHeight || 300) / 2;
    edge.element.setAttribute('d', `M ${x1} ${y1} C ${x1+90} ${y1}, ${x2-90} ${y2}, ${x2} ${y2}`);
}

function initDrag(nodeEl, nodeObj) {
    let dragging = false, startMX, startMY, startWX, startWY;
    nodeEl.addEventListener('mousedown', e => {
        if (!app.organizeMode) return;
        if (e.target.closest('button, input, textarea, a')) return;
        e.preventDefault(); e.stopPropagation();
        dragging = true;
        startMX = e.clientX; startMY = e.clientY;
        startWX = nodeObj.wx; startWY = nodeObj.wy;
        nodeEl.classList.add('dragging');
    });
    document.addEventListener('mousemove', e => {
        if (!dragging) return;
        const scale = app.activeTree ? app.activeTree.scale : 1;
        nodeObj.wx = startWX + (e.clientX - startMX) / scale;
        nodeObj.wy = startWY + (e.clientY - startMY) / scale;
        nodeEl.style.left = `${nodeObj.wx}px`;
        nodeEl.style.top  = `${nodeObj.wy}px`;
        app.activeTree.edges
            .filter(edge => edge.from === nodeObj.id || edge.to === nodeObj.id)
            .forEach(updateEdgeNow);
    });
    document.addEventListener('mouseup', () => {
        if (dragging) { dragging = false; nodeEl.classList.remove('dragging'); }
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// Node creation
// ─────────────────────────────────────────────────────────────────────────────
function createQueryNode({ wx, wy, query, parentId, isRoot }) {
    const id     = uid();
    const nodeEl = document.createElement('div');
    nodeEl.className = `qnode${isRoot ? ' root' : ''}`;
    nodeEl.style.left = `${wx}px`;
    nodeEl.style.top  = `${wy}px`;
    nodeEl.dataset.nodeId = id;

    // Delete button — appears on node hover
    const delBtn = document.createElement('button');
    delBtn.className = 'qnode-delete'; delBtn.title = 'Remove'; delBtn.textContent = '×';
    delBtn.addEventListener('click', e => { e.stopPropagation(); deleteNode(id); });
    nodeEl.appendChild(delBtn);

    // Header
    const header  = document.createElement('div');
    header.className = 'qnode-header';

    const labelEl = document.createElement('div');
    labelEl.className = 'qnode-label';
    labelEl.textContent = isRoot ? '● root query' : '↳ follow-up';

    const queryEl = document.createElement('div');
    queryEl.className = 'qnode-query';
    queryEl.textContent = query;

    // Simplified interactions: Deeper + Branch (with non-destructive refine + context inheritance)
    const interactWrap   = document.createElement('div'); interactWrap.className = 'node-interact';
    const interactRow    = document.createElement('div'); interactRow.className  = 'interact-row';
    const deeperBtn      = document.createElement('button'); deeperBtn.className = 'interact-btn deeper'; deeperBtn.textContent = '↓ Deeper';
    const branchBtn      = document.createElement('button'); branchBtn.className = 'interact-btn branch'; branchBtn.textContent = '⤢ Branch';
    interactRow.appendChild(deeperBtn); interactRow.appendChild(branchBtn);

    const deeperInputRow = document.createElement('div'); deeperInputRow.className = 'interact-input-row';
    const deeperInput    = document.createElement('input'); deeperInput.type = 'text'; deeperInput.className = 'interact-input';
    const deeperGo       = document.createElement('button'); deeperGo.className = 'interact-go deeper'; deeperGo.textContent = '→';
    deeperInputRow.appendChild(deeperInput); deeperInputRow.appendChild(deeperGo);

    const branchInputRow = document.createElement('div'); branchInputRow.className = 'interact-input-row';
    const branchInput    = document.createElement('input'); branchInput.type = 'text'; branchInput.className = 'interact-input';
    const branchGo       = document.createElement('button'); branchGo.className = 'interact-go branch'; branchGo.textContent = '→';
    branchInputRow.appendChild(branchInput); branchInputRow.appendChild(branchGo);

    const thisNode = () => app.activeTree.nodes.find(n => n.id === id);

    deeperBtn.addEventListener('click', () => {
        const open = deeperBtn.classList.toggle('open');
        branchBtn.classList.remove('open'); branchInputRow.classList.remove('open');
        deeperInputRow.classList.toggle('open', open);
        if (open) { const ctx = getContext(thisNode()); deeperInput.placeholder = ctx ? `Dig deeper… (carrying: “${ctx}…”)` : 'Dig deeper into this topic…'; deeperInput.focus(); }
    });
    branchBtn.addEventListener('click', () => {
        const open = branchBtn.classList.toggle('open');
        deeperBtn.classList.remove('open'); deeperInputRow.classList.remove('open');
        branchInputRow.classList.toggle('open', open);
        if (open) { const ctx = getContext(thisNode()); branchInput.placeholder = ctx ? `Related thread… (carrying: “${ctx}…”)` : 'Start a related thread…'; branchInput.focus(); }
    });

    const doDeeper = () => {
        if (app.organizeMode) return;
        const extra = deeperInput.value.trim(); if (!extra) return;
        const ctx = getContext(thisNode());
        const compound = ctx ? `${ctx} ${extra}` : extra;
        deeperInput.value = ''; deeperBtn.classList.remove('open'); deeperInputRow.classList.remove('open');
        doSearch(compound, thisNode(), false);
    };
    const doBranch = () => {
        if (app.organizeMode) return;
        const extra = branchInput.value.trim(); if (!extra) return;
        const ctx = getContext(thisNode());
        const compound = ctx ? `${ctx} ${extra}` : extra;
        branchInput.value = ''; branchBtn.classList.remove('open'); branchInputRow.classList.remove('open');
        doSearch(compound, thisNode(), false);
    };
    deeperGo.addEventListener('click', doDeeper);
    branchGo.addEventListener('click', doBranch);
    deeperInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doDeeper(); } });
    branchInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doBranch(); } });

    interactWrap.appendChild(interactRow);
    interactWrap.appendChild(deeperInputRow);
    interactWrap.appendChild(branchInputRow);

    header.appendChild(labelEl);
    header.appendChild(queryEl);

    // Navigation + fit-all action row
    const actRow = document.createElement('div');
    actRow.className = 'node-actions';

    const backBtn = document.createElement('button');
    backBtn.className = 'node-nav-btn'; backBtn.title = 'Back'; backBtn.textContent = '←';
    backBtn.addEventListener('click', navigateBack);

    const fwdBtn = document.createElement('button');
    fwdBtn.className = 'node-nav-btn'; fwdBtn.title = 'Forward'; fwdBtn.textContent = '→';
    fwdBtn.addEventListener('click', navigateForward);

    const fitBtn = document.createElement('button');
    fitBtn.className = 'node-fit-btn'; fitBtn.title = 'Fit all  [F]'; fitBtn.textContent = '⊞';
    fitBtn.addEventListener('click', fitAll);

    actRow.appendChild(backBtn);
    actRow.appendChild(fwdBtn);
    actRow.appendChild(fitBtn);

    const tabBar = document.createElement('div'); tabBar.className = 'tab-bar';
    const panels = document.createElement('div'); panels.className = 'panels';
    panels.innerHTML = `<div class="loading"><div class="spin"></div>searching</div>`;

    nodeEl.appendChild(header);
    nodeEl.appendChild(interactWrap);
    nodeEl.appendChild(actRow);
    nodeEl.appendChild(tabBar);
    nodeEl.appendChild(panels);
    app.activeTree.world.appendChild(nodeEl);

    const node = {
        id, wx, wy, query, parentId, isRoot,
        element: nodeEl, header, tabBar, panels, results: null,
        h: () => nodeEl.offsetHeight
    };
    app.activeTree.nodes.push(node);
    initDrag(nodeEl, node);
    return node;
}

// ─────────────────────────────────────────────────────────────────────────────
// Populate results
// ─────────────────────────────────────────────────────────────────────────────
function populateResults(node, results) {
    node.results = results;
    node.tabBar.innerHTML = '';
    node.panels.innerHTML = '';

    if (!results || !results.length) {
        node.panels.innerHTML = `<div class="error-state">No results found.</div>`;
        return;
    }

    results.forEach((r, i) => {
        let label = (r.title || '').split(' ').slice(0, 2).join(' ');
        if (label.length > 14) label = label.substring(0, 13) + '…';
        const tab = document.createElement('div');
        tab.className = `tab${i === 0 ? ' active' : ''}`;
        tab.textContent = label; tab.title = r.title;
        tab.addEventListener('click', () => switchTab(node, i));
        node.tabBar.appendChild(tab);
    });

    results.forEach((r, i) => {
        const panel = document.createElement('div');
        panel.className = `tab-panel${i === 0 ? ' active' : ''}`;

        // Result card — click to open in side panel
        const card = document.createElement('div');
        card.className = 'result-card';
        card.innerHTML = `
            <div class="result-title">${esc(r.title)}</div>
            <div class="result-url">${esc(r.url)}</div>
            <div class="result-snippet">${esc(r.snippet)}</div>
            <span class="expand-hint">⊕ click to expand</span>
        `;
        card.addEventListener('click', () => openSidePanel(r, node));

        panel.appendChild(card);
        node.panels.appendChild(panel);
    });
}

function switchTab(node, idx) {
    node.tabBar.querySelectorAll('.tab').forEach((t, i)   => t.classList.toggle('active', i === idx));
    node.panels.querySelectorAll('.tab-panel').forEach((p, i) => p.classList.toggle('active', i === idx));
}

// ─────────────────────────────────────────────────────────────────────────────
// Node deletion
// ─────────────────────────────────────────────────────────────────────────────
function deleteNode(nodeId) {
    const tree = app.activeTree;
    const idx  = tree.nodes.findIndex(n => n.id === nodeId);
    if (idx === -1) return;

    tree.edges = tree.edges.filter(e => {
        if (e.from === nodeId || e.to === nodeId) { if (e.element) e.element.remove(); return false; }
        return true;
    });

    const node = tree.nodes[idx];
    node.element.style.transition = 'opacity .2s, transform .2s';
    node.element.style.opacity    = '0';
    node.element.style.transform  = 'scale(.85)';
    setTimeout(() => node.element.remove(), 220);
    tree.nodes.splice(idx, 1);

    // Purge from nav history
    tree.navHistory = tree.navHistory.filter(id => id !== nodeId);
    tree.navIndex   = Math.min(tree.navIndex, tree.navHistory.length - 1);
    updateNavButtons();
}

// ─────────────────────────────────────────────────────────────────────────────
// Edges
// ─────────────────────────────────────────────────────────────────────────────
function drawEdge(fromNode, toNode) {
    const edge = { from: fromNode.id, to: toNode.id, element: null };
    app.activeTree.edges.push(edge);
    updateEdge(edge);
}

function updateEdge(edge) {
    const tree = app.activeTree;
    const fn   = tree.nodes.find(n => n.id === edge.from);
    const tn   = tree.nodes.find(n => n.id === edge.to);
    if (!fn || !tn) return;
    setTimeout(() => {
        const x1  = fn.wx + (fn.element.offsetWidth  || 360);
        const y1  = fn.wy + (fn.element.offsetHeight || 300) / 2;
        const x2  = tn.wx;
        const y2  = tn.wy + (tn.element.offsetHeight || 300) / 2;
        const cx1 = x1 + 90, cx2 = x2 - 90;
        const d   = `M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
        if (!edge.element) {
            edge.element = document.createElementNS('http://www.w3.org/2000/svg','path');
            edge.element.classList.add('edge','child');
            tree.svgLayer.appendChild(edge.element);
        }
        edge.element.setAttribute('d', d);
    }, 300);
}

function updateEdgesForNode(nodeId) {
    app.activeTree.edges.filter(e => e.from === nodeId || e.to === nodeId).forEach(updateEdge);
}

// ─────────────────────────────────────────────────────────────────────────────
// Layout
// ─────────────────────────────────────────────────────────────────────────────
function findAvailablePosition(parentNode = null) {
    const nodes = app.activeTree.nodes;
    const W = 410, H = 360, cands = [];

    if (parentNode) {
        const { wx: px, wy: py } = parentNode;
        cands.push({ x: px+W, y: py }, { x: px+W, y: py+H }, { x: px+W, y: py-H }, { x: px, y: py+H }, { x: px, y: py-H });
    }
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) cands.push({ x: c*W, y: r*H });

    for (const pos of cands) {
        let ok = true;
        for (const n of nodes) {
            if (!(pos.x+W <= n.wx || pos.x >= n.wx+W || pos.y+H <= n.wy || pos.y >= n.wy+H)) { ok = false; break; }
        }
        if (ok) return pos;
    }
    return { x: nodes.length * W, y: 0 };
}

// ─────────────────────────────────────────────────────────────────────────────
// Search — fetches results, creates node, draws edge, auto-zooms
// ─────────────────────────────────────────────────────────────────────────────
async function doSearch(query, parentNode = null, isRoot = false) {
    const pos  = findAvailablePosition(parentNode);
    const node = createQueryNode({ wx: pos.x, wy: pos.y, query, parentId: parentNode?.id, isRoot });

    if (parentNode) drawEdge(parentNode, node);

    // Auto-zoom into the new node
    const targetScale = isRoot ? 0.85 : Math.max(app.activeTree.scale, 0.72);
    flyTo(pos.x + 180, pos.y + 150, targetScale);

    pushNavHistory(node.id);

    try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.error) throw new Error(data.message || data.error);

        populateResults(node, data.slice(0, 5).map(r => ({
            title:   r.title || '(no title)',
            url:     r.href  || '#',
            snippet: r.body  || ''
        })));

    } catch (err) {
        console.error('Search error:', err);
        node.panels.innerHTML = `
            <div class="error-state">
                ⚠ Search failed<br>
                <span style="font-size:10px;color:var(--text-3)">${esc(err.message)}</span><br><br>
                <span style="font-size:10px;color:var(--text-3)">Make sure the Flask server is running on port 5002.</span>
            </div>`;
    }

    if (isRoot) {
        setTimeout(fitAll, 650);
    } else {
        setTimeout(() => updateEdgesForNode(node.id), 500);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Camera
// ─────────────────────────────────────────────────────────────────────────────
function flyTo(x, y, targetScale) {
    const tree = app.activeTree; if (!tree) return;
    const dur = 900;
    const sx = tree.tx, sy = tree.ty, ss = tree.scale;
    const ex = window.innerWidth  / 2 - x * targetScale;
    const ey = window.innerHeight / 2 - y * targetScale;
    const t0 = performance.now();

    (function tick(now) {
        const t = Math.min((now - t0) / dur, 1);
        const e = t < .5 ? 2*t*t : 1 - Math.pow(-2*t+2,2)/2;
        tree.tx    = sx + (ex - sx) * e;
        tree.ty    = sy + (ey - sy) * e;
        tree.scale = ss + (targetScale - ss) * e;
        applyTransform();
        if (t < 1) requestAnimationFrame(tick);
    })(performance.now());
}

// Fit all nodes into view — topbar ⊞ Fit button or [F]
function fitAll() {
    const tree = app.activeTree;
    if (!tree || !tree.nodes.length) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    tree.nodes.forEach(n => {
        x0 = Math.min(x0, n.wx); y0 = Math.min(y0, n.wy);
        x1 = Math.max(x1, n.wx + (n.element.offsetWidth  || 360));
        y1 = Math.max(y1, n.wy + n.h());
    });
    const pad = 100;
    const s = Math.min((window.innerWidth - pad*2) / (x1-x0), (window.innerHeight - pad*2) / (y1-y0), 1);
    tree.tx    = window.innerWidth  / 2 - ((x0+x1)/2) * s;
    tree.ty    = window.innerHeight / 2 - ((y0+y1)/2) * s;
    tree.scale = s;
    applyTransform();
}

function applyTransform() {
    const t = app.activeTree; if (!t) return;
    t.world.style.transform = `translate(${t.tx}px,${t.ty}px) scale(${t.scale})`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Event handlers
// ─────────────────────────────────────────────────────────────────────────────
function handleLandingSubmit(e) {
    e.preventDefault();
    const q = el.landingInput.value.trim(); if (!q) return false;
    launchSearch(q); return false;
}

function handleTopbarSubmit(e) {
    e.preventDefault();
    const q = el.tbInput.value.trim(); if (!q) return false;
    el.tbInput.value = '';
    createTree(q); doSearch(q, null, true);
    return false;
}

function launchSearch(query) {
    if (!app.started) {
        app.started = true;
        el.landing.classList.add('gone');
        el.topbar.classList.add('show');
    }
    el.landingInput.value = '';
    createTree(query); doSearch(query, null, true);
}

el.canvasRoot.addEventListener('wheel', e => e.preventDefault(), { passive: false });

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeSidePanel(); return; }
    if (e.key === 'f' && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) { fitAll(); return; }
    if (e.key === 'l' && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) { toggleLines(); return; }
    if (e.key === 'o' && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) { toggleOrganize(); return; }
    if (e.altKey && e.key === 'ArrowLeft')  { e.preventDefault(); navigateBack();    return; }
    if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); navigateForward(); return; }
    if (e.key === '/' && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        (app.started ? el.tbInput : el.landingInput).focus();
    }
});
