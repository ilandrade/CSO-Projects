"""
ORBIT Search Engine Backend
===========================

A Flask-based search engine backend using DuckDuckGo Search API.
Provides REST endpoints for web search functionality.

Author: Isabella Andrade
Course: CS 178
Date: March 2026
"""

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
import os
from ddgs import DDGS


# =============================================================================
# Application Configuration
# =============================================================================

app = Flask(
    __name__,
    static_folder='../static'
)
CORS(app)


# =============================================================================
# API Routes
# =============================================================================

@app.route('/')
def index():
    """
    Redirect root to Interface #2 (ORBIT node-based visualization).
    """
    return interface2()


@app.route('/interface2')
def interface2():
    """
    Serve Interface #2 - ORBIT node-based visualization.

    Returns:
        HTML file for the ORBIT search interface
    """
    interface2_dir = os.path.join(os.path.dirname(__file__), '..', 'interface2')
    return send_from_directory(interface2_dir, 'index.html')


@app.route('/interface1')
def interface1():
    """
    Serve Interface #1 - Intent-First Search.
    
    Returns:
        HTML file for the intent-first search interface
    """
    interface1_dir = os.path.join(os.path.dirname(__file__), '..', 'interface1')
    return send_from_directory(interface1_dir, 'index.html')


@app.route('/api/search')
def search():
    """
    Search endpoint using DuckDuckGo Search API.
    
    Query Parameters:
        q (str): Search query string
        
    Returns:
        JSON: Array of search results with title, body, href, and source
        
    Error Responses:
        400: Bad Request - No query provided
        500: Internal Server Error - Search API failure
    """
    query = request.args.get('q', '').strip()
    
    if not query:
        return jsonify({
            'error': 'No query provided',
            'message': 'Search query parameter "q" is required'
        }), 400
    
    try:
        # Initialize DuckDuckGo Search
        ddgs = DDGS()
        results = []
        
        # Perform search with specified parameters
        search_results = ddgs.text(
            query,
            region='wt-wt',      # Worldwide results
            safesearch='off',    # No content filtering
            timelimit='y',       # Results from past year
            max_results=10       # Limit to 10 results
        )
        
        # Format results for frontend consumption
        for result in search_results:
            formatted_result = {
                'title': result.get('title', ''),
                'body': result.get('body', ''),
                'href': result.get('href', ''),
                'source': 'DuckDuckGo'
            }
            results.append(formatted_result)
        
        return jsonify(results)
        
    except Exception as e:
        # Log error for debugging
        print(f"Search error for query '{query}': {str(e)}")
        
        return jsonify({
            'error': 'Search failed',
            'message': str(e)
        }), 500


@app.route('/api/data')
def get_data():
    """
    Health check endpoint.
    
    Returns:
        JSON: Status information
    """
    return jsonify({
        'status': 'success',
        'message': 'ORBIT Search Engine API is running',
        'version': '1.0.0'
    })


# =============================================================================
# Error Handlers
# =============================================================================

@app.errorhandler(404)
def not_found(error):
    """Handle 404 Not Found errors."""
    return jsonify({
        'error': 'Not Found',
        'message': 'The requested endpoint does not exist'
    }), 404


@app.errorhandler(500)
def internal_error(error):
    """Handle 500 Internal Server errors."""
    return jsonify({
        'error': 'Internal Server Error',
        'message': 'An unexpected error occurred'
    }), 500


# =============================================================================
# Application Entry Point
# =============================================================================

if __name__ == '__main__':
    # Development server configuration
    app.run(
        debug=True,
        host='0.0.0.0',
        port=5001,
        threaded=True
    )
