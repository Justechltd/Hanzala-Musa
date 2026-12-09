/* Demo store. With server.py running, bookings are shared across devices via /api/*.
   Opened as plain files, it falls back to this browser's localStorage (same browser only). */
(function () {
  var KEY = 'hm-demo-store';
  var mode = 'server';

  function local() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { enquiries: [], changes: {} }; }
    catch (e) { return { enquiries: [], changes: {} }; }
  }
  function saveLocal(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }

  function post(path, body) {
    return fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }

  window.hmStore = {
    mode: function () { return mode; },
    load: function () {
      return fetch('/api/store', { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .catch(function () { mode = 'local'; return local(); });
    },
    addEnquiry: function (e) {
      return post('/api/enquiries', e).catch(function () {
        mode = 'local'; var d = local(); d.enquiries.push(e); saveLocal(d);
      });
    },
    change: function (id, patch) {
      return post('/api/changes', { id: id, patch: patch }).catch(function () {
        mode = 'local'; var d = local(); d.changes[id] = Object.assign(d.changes[id] || {}, patch); saveLocal(d);
      });
    },
    reset: function () {
      return post('/api/reset', {}).catch(function () { mode = 'local'; saveLocal({ enquiries: [], changes: {} }); });
    }
  };
})();
