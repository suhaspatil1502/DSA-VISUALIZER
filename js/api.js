/**
 * Native C Backend API Client
 * Communicates with the C99 HTTP/1.1 server (/api/*) and updates live status HUD.
 * Gracefully switches to instant static-mode execution when hosted on GitHub Pages or file://.
 */

class CBackendClient {
  constructor() {
    this.baseUrl = (window.location.protocol === 'http:' || window.location.protocol === 'https:')
      ? window.location.origin
      : 'http://localhost:3000';
    this.connected = false;
    this.staticMode = false;
    this.engineLabel = 'Checking C Backend...';
  }

  async checkHealth() {
    const host = window.location.hostname || '';
    if (window.location.protocol === 'file:' || host.endsWith('github.io')) {
      this.staticMode = true;
      this.connected = false;
      this.engineLabel = host.endsWith('github.io') ? 'WEB ENGINE' : 'LOCAL JS';
      this.updateBadge(false);
      return false;
    }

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
          this.staticMode = false;
          this.engineLabel = 'C99 BACKEND LIVE';
          this.updateBadge(true);
          return true;
        }
      }
    } catch (e) {
      // C backend not reachable
    }

    this.staticMode = true;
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
    } else if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      badge.className = 'backend-pill online';
      badge.innerHTML = '<span class="backend-dot"></span><span>WEB ENGINE</span>';
      badge.title = 'Running in Interactive Web Mode (Native C99 Backend available locally)';
    } else {
      badge.className = 'backend-pill offline';
      badge.innerHTML = '<span class="backend-dot"></span><span>LOCAL JS</span>';
      badge.title = 'C server offline — running in client-side fallback mode. Start backend/dsa_server.exe to use native C.';
    }
  }

  async request(path, method = 'GET', payload = null) {
    if (this.staticMode) return null;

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
