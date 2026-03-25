# ThreadSearch

A vertical, branching search journal. Real results via DuckDuckGo.

## Setup

### 1. Python backend
```bash
pip install flask flask-cors ddgs
python backend.py
# runs on http://localhost:5003
```

### 2. Next.js frontend (separate terminal)
```bash
npm install
npm run dev
# runs on http://localhost:3000
```

Open http://localhost:3000. Next.js proxies `/api/search` → Flask automatically.

## How it works

- **Search** — type a query, hit Enter or SEARCH ↵
- **Intent tags** — label each search as Research / Explore / Verify / Compare, or type a custom intent (cosmetic label, doesn't affect results)
- **Fork** — click ⌥ FORK on any result to branch a sub-thread from that result
- **Expand** — click EXPAND on a result to read the full snippet inline
- **Collapse** — click any card header to collapse it without losing history
- Result titles link out to the real page

## Project structure

```
backend.py                        # Flask + DuckDuckGo search server (port 5003)
next.config.js                    # Proxies /api/search → localhost:5003
src/
  app/
    page.js                       # Root page
    layout.js                     # HTML shell + fonts
    globals.css
  components/
    ThreadSearch.js               # Main React component
    ThreadSearch.module.css
```

## Production

```bash
npm run build          # outputs to /out
python backend.py      # Flask serves both /api/search and the static build
```
