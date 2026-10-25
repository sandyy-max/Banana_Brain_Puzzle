'use strict';

// Remembers the CSRF token for this page so we don't refetch it every click.
let csrfToken = null;

const api = {
  async ensureCsrf() {
    if (csrfToken) return csrfToken;
    const data = await this.request('/api/csrf-token', { method: 'GET', skipCsrf: true });
    csrfToken = data.csrfToken;
    return csrfToken;
  },

  setCsrf(token) {
    csrfToken = token || null;
  },

  clearCsrf() {
    csrfToken = null;
  },

  async request(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    };

    // Cookie auth means browsers can be tricked into POST — CSRF header blocks that.
    if (!options.skipCsrf && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      const token = await this.ensureCsrf();
      headers['X-CSRF-Token'] = token;
    }

    // credentials: include the session cookie on same-origin calls.
    const res = await fetch(path, {
      credentials: 'same-origin',
      ...options,
      headers,
    });

    let data = null;
    const text = await res.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { error: 'Invalid JSON from server' };
      }
    }

    if (!res.ok) {
      const err = new Error((data && data.error) || res.statusText || 'Request failed');
      err.status = res.status;
      err.data = data;
      throw err;
    }

    return data;
  },

  get(path) {
    return this.request(path);
  },

  post(path, body) {
    return this.request(path, { method: 'POST', body: JSON.stringify(body) });
  },

  put(path, body) {
    return this.request(path, { method: 'PUT', body: JSON.stringify(body) });
  },

  delete(path) {
    return this.request(path, { method: 'DELETE' });
  },
};

window.api = api;
