# ORBIT Search Engine

## Project Overview

ORBIT is a visual search engine that transforms traditional search results into an interactive, node-based exploration interface. Built with a Flask backend and modern frontend, it provides a unique way to navigate search results spatially.

**Author**: Isabella Andrade  
**Course**: CS 178  
**Date**: March 2026  
**Version**: 1.0.0

## Features

### Core Functionality
- **Visual Search Interface**: Node-based visualization of search results
- **DuckDuckGo Integration**: Real search results via DuckDuckGo Search API
- **Interactive Exploration**: Follow-up searches create connected nodes
- **Google-inspired Design**: Clean, modern light theme interface
- **Responsive Canvas**: Pan, zoom, and navigate the search space

### Technical Features
- **RESTful API**: Clean backend architecture with proper error handling
- **Real-time Search**: Asynchronous search with loading states
- **Keyboard Shortcuts**: Quick access and navigation
- **XSS Protection**: Input sanitization and HTML escaping
- **Performance Optimized**: Efficient DOM manipulation and animations

## Architecture

### Backend (`backend/app_clean.py`)
```
├── Flask Application
├── DuckDuckGo Search API Integration
├── REST API Endpoints
├── Error Handling
└── CORS Support
```

### Frontend (`templates/index_clean.html`)
```
├── HTML5 Semantic Structure
├── CSS Variables & Google Design System
├── Vanilla JavaScript (ES6+)
├── Canvas-based Visualization
└── Event-driven Architecture
```

## Installation & Setup

### Prerequisites
- Python 3.8+
- Modern web browser with JavaScript support

### Backend Setup

1. **Install Dependencies**
   ```bash
   cd /path/to/CSO/Projects
   pip install -r requirements.txt
   ```

2. **Start Development Server**
   ```bash
   cd backend
   python app_clean.py
   ```

3. **Access Application**
   Open `http://localhost:5001` in your web browser

### Dependencies

#### Python Packages (`requirements.txt`)
```
flask==2.3.3          # Web framework
flask-cors==4.0.0     # CORS support
python-dotenv==1.0.0  # Environment variables
ddgs                   # DuckDuckGo Search API
```

## API Documentation

### Search Endpoint
```
GET /api/search?q=<query>
```

**Parameters:**
- `q` (string, required): Search query

**Response:**
```json
[
  {
    "title": "Result Title",
    "body": "Result description/snippet",
    "href": "https://example.com",
    "source": "DuckDuckGo"
  }
]
```

**Error Responses:**
- `400 Bad Request`: Missing query parameter
- `500 Internal Server Error`: API failure

### Health Check
```
GET /api/data
```

**Response:**
```json
{
  "status": "success",
  "message": "ORBIT Search Engine API is running",
  "version": "1.0.0"
}
```

## Usage Guide

### Basic Search
1. Enter your search query in the landing page
2. Press Enter or click "Search"
3. View results as interactive nodes

### Advanced Features
- **Follow-up Searches**: Click "ASK →" on any result to explore related topics
- **Tab Navigation**: Switch between multiple results per query
- **Canvas Controls**: 
  - Scroll to zoom in/out
  - Click and drag to pan
  - Press `/` to focus search bar

### Keyboard Shortcuts
- `/`: Focus search bar
- `Enter`: Submit search
- `Shift + Enter`: New line in text areas

## Code Quality Standards

### Backend Standards
- **PEP 8 Compliance**: Consistent Python formatting
- **Type Hints**: Function parameter and return types
- **Error Handling**: Comprehensive exception management
- **Documentation**: Detailed docstrings and comments
- **Security**: Input validation and sanitization

### Frontend Standards
- **ES6+ JavaScript**: Modern syntax and features
- **Semantic HTML5**: Proper element usage and accessibility
- **CSS Variables**: Consistent theming and maintainability
- **Event Delegation**: Efficient event handling
- **Performance**: Optimized DOM operations

### Code Organization
- **Modular Structure**: Separated concerns and single responsibility
- **Clear Naming**: Descriptive variable and function names
- **Commented Logic**: Complex algorithms explained
- **Consistent Formatting**: Uniform code style throughout

## Security Considerations

### Implemented Protections
- **XSS Prevention**: HTML escaping for user content
- **Input Validation**: Query parameter sanitization
- **CORS Configuration**: Controlled cross-origin requests
- **Error Handling**: Safe error message display

### Best Practices
- No inline JavaScript in HTML
- Content Security Policy ready
- Secure API communication
- Rate limiting consideration

## Performance Optimization

### Frontend Optimizations
- **Lazy Loading**: Content loaded on demand
- **Efficient Animations**: CSS transforms and transitions
- **Event Delegation**: Minimal event listeners
- **Memory Management**: Proper cleanup and garbage collection

### Backend Optimizations
- **Async Operations**: Non-blocking search requests
- **Response Caching**: Considered for future implementation
- **Error Recovery**: Graceful fallback handling
- **Resource Management**: Efficient API usage

## Browser Compatibility

### Supported Browsers
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### Required Features
- ES6+ JavaScript support
- CSS Grid and Flexbox
- SVG support
- Modern DOM APIs

## Development Workflow

### Code Review Checklist
- [ ] Code follows style guidelines
- [ ] Functions are properly documented
- [ ] Error handling is implemented
- [ ] Security best practices are followed
- [ ] Performance is considered
- [ ] Browser compatibility is maintained
- [ ] Accessibility standards are met

### Testing Considerations
- Manual testing of search functionality
- Cross-browser compatibility verification
- Error condition testing
- Performance benchmarking
- Accessibility testing

## Future Enhancements

### Planned Features
- Search history and bookmarks
- Export functionality
- Advanced filtering options
- Collaborative search sessions
- Mobile-responsive design

### Technical Improvements
- Unit testing suite
- Integration tests
- Performance monitoring
- Analytics integration
- Deployment automation

## Troubleshooting

### Common Issues
1. **Backend not starting**: Check Python dependencies and port availability
2. **Search not working**: Verify DuckDuckGo API connectivity
3. **Styling issues**: Clear browser cache and check CSS loading
4. **JavaScript errors**: Check browser console for detailed messages

### Debug Information
- Backend logs available in terminal
- Frontend errors in browser console
- Network requests visible in DevTools

## License

MIT License - See LICENSE file for details

## Contact

**Isabella Andrade**  
CS 178 - Harvard University  
March 2026
