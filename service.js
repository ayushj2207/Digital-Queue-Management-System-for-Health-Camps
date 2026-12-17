/* DQMS – Data / service layer.
 * This is the ONLY file that stores or loads data (browser localStorage for now).
 * When the Java + MySQL backend is added, replace load()/save() with fetch() calls
 * to the Java servlet / REST endpoints (which use JDBC); no page script needs to change.
 */
(function (root) {
  'use strict';
  const KEY = 'dqms_state_v1';
  let memory = null;                       // fallback if localStorage is blocked

  function read() {
    try { return localStorage.getItem(KEY); } catch (e) { return memory; }
  }
  function write(text) {
    try { localStorage.setItem(KEY, text); } catch (e) { memory = text; }
  }

  const DQMS = {
    load() {
      let raw = read();
      if (!raw) { write(JSON.stringify(DQMSSeed.build())); raw = read(); }
      return JSON.parse(raw);
    },
    save(state) { write(JSON.stringify(state)); },
    // load -> apply a change -> save. Throws if the rule is violated (nothing is saved then).
    mutate(fn) {
      const s = this.load();
      const result = fn(s);
      this.save(s);
      return result;
    },
    reset() { write(JSON.stringify(DQMSSeed.build())); },
    // call cb when ANOTHER tab/page changes the data (live updates for the display board)
    onChange(cb) {
      let last = read();
      window.addEventListener('storage', (e) => { if (e.key === KEY) { last = read(); cb(); } });
      setInterval(() => { const now = read(); if (now !== last) { last = now; cb(); } }, 1500);
    },
  };
  root.DQMS = DQMS;
})(window);
