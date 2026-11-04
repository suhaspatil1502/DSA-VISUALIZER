"""
Zero-dependency local HTTP server for DSA Visualizer
Layer 3 Execution Tool
"""

import http.server
import socketserver
import os
import sys

PORT = int(os.environ.get("PORT", 3000))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()

def run():
    os.chdir(ROOT)
    with socketserver.TCPServer(("", PORT), CustomHandler) as httpd:
        print(f"\n======================================================")
        print(f"  🌟 Premium DSA Visualizer is running!")
        print(f"  🔗 Local URL: http://localhost:{PORT}")
        print(f"  📁 Root Dir:  {ROOT}")
        print(f"======================================================\n")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server...")

if __name__ == "__main__":
    run()

