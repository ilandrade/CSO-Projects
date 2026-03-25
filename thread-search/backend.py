"""
ThreadSearch — Flask Backend
=============================
Standalone Flask server for the ThreadSearch vertical journal interface.
Provides the /api/search endpoint via DuckDuckGo.

Runs alongside Next.js dev server (npm run dev on :3000, Flask on :5003).
For production, serves the Next.js static export directly.

Author: Isabella Andrade
Course: CS 178
Date: March 2026
"""

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import os
from ddgs import DDGS

app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(__file__)
STATIC_DIR = os.path.join(BASE_DIR, 'out')  # Next.js static export output


# ── Static serving (production only) ─────────────────────────────────────────

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    """Serve Next.js static export. Only used in production (npm run build && next export)."""
    if not os.path.exists(STATIC_DIR):
        return jsonify({'error': 'Frontend not built. Run: npm run build'}), 404
    target = os.path.join(STATIC_DIR, path)
    if path and os.path.exists(target):
        return send_from_directory(STATIC_DIR, path)
    return send_from_directory(STATIC_DIR, 'index.html')


# ── Search endpoint ───────────────────────────────────────────────────────────

@app.route('/api/search')
def search():
    query = request.args.get('q', '').strip()

    if not query:
        return jsonify({'error': 'No query provided'}), 400

    try:
        ddgs = DDGS()
        results = []

        for r in ddgs.text(query, region='wt-wt', safesearch='off', timelimit='y', max_results=10):
            results.append({
                'title':  r.get('title', ''),
                'body':   r.get('body', ''),
                'href':   r.get('href', ''),
                'source': 'DuckDuckGo'
            })

        return jsonify(results)

    except Exception as e:
        print(f"[ThreadSearch] Search error for '{query}': {e}")
        return jsonify({'error': 'Search failed', 'message': str(e)}), 500


# ── Error handlers ────────────────────────────────────────────────────────────

@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Not found'}), 404

@app.errorhandler(500)
def server_error(error):
    return jsonify({'error': 'Internal server error'}), 500


# ── Entry point ───────────────────────────────────────────────────────────────

if __name__ == '__main__':
    print("\n  ThreadSearch backend running at http://localhost:5003")
    print("  Frontend dev server: npm run dev (http://localhost:3000)\n")
    app.run(debug=True, host='0.0.0.0', port=5003, threaded=True)
