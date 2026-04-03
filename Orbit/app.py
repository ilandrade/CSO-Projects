"""
ORBIT Search Engine — Interface #2 Standalone Backend
======================================================
Standalone Flask server for the ORBIT node-based visualization.
Serves the interface and provides the /api/search endpoint.
"""

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import os
from ddgs import DDGS


app = Flask(__name__)
CORS(app)

BASE_DIR = os.path.dirname(__file__)


@app.route('/')
def index():
    """Serve the single-page frontend."""
    return send_from_directory(BASE_DIR, 'index.html')


@app.route('/api/search')
def search():
    """
    Query parameter: ?q=<search term>
    Returns a JSON array of up to 10 results, each with:
      title, body (snippet), href (URL), source
    Uses DuckDuckGo via the ddgs library — no API key required.
    """
    query = request.args.get('q', '').strip()

    if not query:
        return jsonify({'error': 'No query provided'}), 400

    try:
        ddgs = DDGS()
        results = []

        for r in ddgs.text(query, region='wt-wt', safesearch='off', timelimit='y', max_results=10):
            results.append({
                'title': r.get('title', ''),
                'body':  r.get('body', ''),
                'href':  r.get('href', ''),
                'source': 'DuckDuckGo'
            })

        return jsonify(results)

    except Exception as e:
        print(f"Search error for query '{query}': {e}")
        return jsonify({'error': 'Search failed', 'message': str(e)}), 500


@app.errorhandler(404)
def not_found(error):
    """Return JSON 404 instead of the default HTML error page."""
    return jsonify({'error': 'Not Found'}), 404


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5002, threaded=True)
