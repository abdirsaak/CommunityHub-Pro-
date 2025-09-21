from app.config import create_app
from flask import jsonify, send_from_directory
import os

if __name__ == '__main__':
    app = create_app()
    
    # Add a simple test endpoint for connectivity testing
    @app.route('/test', methods=['GET', 'OPTIONS'])
    def test_connection():
        return jsonify({'status': 'success', 'message': 'Backend is reachable!'})
    
    print("Starting server on http://localhost:5000")
    print("Also accessible at: http://127.0.0.1:5000")
    print("Test endpoint available at: http://localhost:5000/test")
    print("Upload files served at: http://localhost:5000/uploads/<filename>")
    app.run(debug=True, host='0.0.0.0', port=5000)