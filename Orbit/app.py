"""
ORBIT Search Engine — Interface #2 Standalone Backend
======================================================
Standalone Flask server for the ORBIT node-based visualization.
Serves the interface and provides the /api/search endpoint.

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


@app.route('/')
def index():
    return send_from_directory(BASE_DIR, 'index.html')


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
    return jsonify({'error': 'Not Found'}), 404


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5002, threaded=True)
