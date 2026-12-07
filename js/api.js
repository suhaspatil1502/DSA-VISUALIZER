/**
 * Native C Backend API Client
 * Communicates with the C99 HTTP/1.1 server (/api/*) and updates live status HUD.
 * Gracefully falls back to client-side execution when opened via file:// or static hosting.
 */

class CBackendClient {
  constructor() {
    this.baseUrl = (window.location.protocol === 'http:' || window.location.protocol === 'https:')
      ? window.location.origin
      : 'http://localhost:3000';
    this.connected = false;
    this.engineLabel = 'Checking C Backend...';
  }

  async checkHealth() {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1800);
      const res = await fetch(`${this.baseUrl}/api/health`, {
        method: 'GET',
        signal: controller.signal
      });
      clearTimeout(timer);

      if (res.ok) {
        const data = await res.json();
        if (data && data.backend === 'C') {
          this.connected = true;
          this.engineLabel = 'C99 BACKEND LIVE';
          this.updateBadge(true);
          return true;
        }
      }
    } catch (e) {
      // C backend not reachable (e.g., opened via file://)
    }

    this.connected = false;
    this.engineLabel = 'STATIC FALLBACK';
    this.updateBadge(false);
    return false;
  }

  updateBadge(isConnected) {
    const badge = document.getElementById('backend-status-badge');
    if (!badge) return;

    if (isConnected) {
      badge.className = 'backend-pill online';
      badge.innerHTML = '<span class="backend-dot"></span><span>C BACKEND</span>';
      badge.title = 'Connected to Native C99 HTTP Backend Server';
    } else {
      badge.className = 'backend-pill offline';
      badge.innerHTML = '<span class="backend-dot"></span><span>LOCAL JS</span>';
      badge.title = 'C server offline — running in client-side fallback mode. Start backend/dsa_server.exe to use native C.';
    }
  }

  async request(path, method = 'GET', payload = null) {
    try {
      const opts = {
        method,
        headers: {}
      };
      if (payload !== null) {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(payload);
      }
      const res = await fetch(`${this.baseUrl}${path}`, opts);
      if (!res.ok) return null;
      const data = await res.json();
      if (!this.connected && data && data.backend === 'C') {
        this.connected = true;
        this.updateBadge(true);
      }
      return data;
    } catch (err) {
      if (this.connected) {
        this.connected = false;
        this.updateBadge(false);
      }
      return null;
    }
  }

  get(path) {
    return this.request(path, 'GET', null);
  }

  post(path, payload = {}) {
    return this.request(path, 'POST', payload);
  }
}

window.cApi = new CBackendClient();
