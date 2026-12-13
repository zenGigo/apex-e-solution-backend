// APEX - E - SOLUTION — Backend API client (drop-in for the frontend)
// ----------------------------------------------------------------------
// Copy this file to ../website/js/api.js and load it AFTER config.js in
// index.html, store.html and admin.html (see config.js in this folder).
// What it does:
//  - When window.APEX_API_BASE is set to the deployed Worker URL, it
//    exposes window.APEX_API with: loadContent(), login(), and admin
//    helpers (saveProduct, setStock, deleteProduct, saveNews, deleteNews,
//    saveService, saveSite, changePassword). The pages keep working
//    exactly as today when the API is unreachable (fallback to local
//    data/*.json + localStorage) — the site never goes blank.
//  - The Admin Panel should call APEX_API.login(password) instead of
//    comparing against the client-side demo password 'apex123'.
//    That demo password is NOT valid on the backend.
//  - The login token is kept in sessionStorage and sent as a Bearer token.
//    It lasts 12 hours. Logging out clears it.
// No password is stored in this file.
(function () {
  var BASE = (window.APEX_API_BASE || '').replace(/\/$/, '');
  var TOKEN_KEY = 'apex_api_token';

  function headers(withAuth) {
    var h = { 'Content-Type': 'application/json' };
    if (withAuth) {
      var t = null;
      try { t = sessionStorage.getItem(TOKEN_KEY); } catch (e) {}
      if (t) h.Authorization = 'Bearer ' + t;
    }
    return h;
  }

  async function call(path, opts) {
    if (!BASE) throw new Error('APEX_API_BASE is not set (see config.js).');
    var res = await fetch(BASE + path, opts);
    var data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error((data && data.error) || ('Request failed: ' + res.status));
    return data;
  }

  async function loadContent() {
    var data = await call('/api/content');
    // Shape matches the frontend's data/*.json shape exactly:
    // { site, services: [{id,name,desc,icon}], products, news }
    return data;
  }

  async function login(password) {
    var data = await call('/api/admin/login', {
      method: 'POST', headers: headers(false),
      body: JSON.stringify({ password: password }),
    });
    try { sessionStorage.setItem(TOKEN_KEY, data.token); } catch (e) {}
    return data;
  }
  function logout() { try { sessionStorage.removeItem(TOKEN_KEY); } catch (e) {} }
  function isLoggedIn() {
    try { return Boolean(sessionStorage.getItem(TOKEN_KEY)); } catch (e) { return false; }
  }

  function admin(method, path, body) {
    return call(path, {
      method: method, headers: headers(true),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  window.APEX_API = {
    base: BASE,
    loadContent: loadContent,
    login: login, logout: logout, isLoggedIn: isLoggedIn,
    dashboard: function () { return admin('GET', '/api/admin/dashboard'); },
    changePassword: function (current, next) {
      return admin('POST', '/api/admin/change-password', { current: current, next: next });
    },
    saveProduct: function (p) {
      return p.id
        ? admin('PUT', '/api/admin/products/' + encodeURIComponent(p.id), p)
        : admin('POST', '/api/admin/products', p);
    },
    setStock: function (id, available) {
      return admin('PATCH', '/api/admin/products/' + encodeURIComponent(id) + '/stock', { available: available });
    },
    deleteProduct: function (id) {
      return admin('DELETE', '/api/admin/products/' + encodeURIComponent(id));
    },
    saveNews: function (n) {
      return n.id
        ? admin('PUT', '/api/admin/news/' + encodeURIComponent(n.id), n)
        : admin('POST', '/api/admin/news', n);
    },
    deleteNews: function (id) {
      return admin('DELETE', '/api/admin/news/' + encodeURIComponent(id));
    },
    saveService: function (s) {
      return admin('POST', '/api/admin/services', s);
    },
    deleteService: function (id) {
      return admin('DELETE', '/api/admin/services/' + encodeURIComponent(id));
    },
    saveSite: function (site) {
      return admin('POST', '/api/admin/site', site);
    },
    listNewsSources: function () { return admin('GET', '/api/admin/news-sources'); },
    addNewsSource: function (s) { return admin('POST', '/api/admin/news-sources', s); },
    deleteNewsSource: function (id) { return admin('DELETE', '/api/admin/news-sources/' + encodeURIComponent(id)); },
  };
})();
