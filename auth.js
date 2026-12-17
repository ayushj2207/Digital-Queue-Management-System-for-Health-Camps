/* DQMS – DEMO authentication & role-based access control.
 * Credentials are hard-coded and checked in the browser, so this is NOT secure; it only demonstrates
 * the flow. Later, login() is replaced by a call to the Java backend (JDBC + MySQL users table) and
 * the same role rules must be enforced again on the server.
 * Load this file in <head> of every page: it guards the page before anything is shown.
 */
(function (root) {
  'use strict';
  const KEY = 'dqms_session';
  let memory = null;                                       // fallback if sessionStorage is blocked

  const DEMO_USERS = [
    { username: 'admin', password: 'admin123', role: 'ADMIN', name: 'Admin' },
    { username: 'reception', password: 'reception123', role: 'RECEPTIONIST', name: 'Reception Desk' },
    { username: 'dr.meera', password: 'doctor123', role: 'DOCTOR', name: 'Dr. Meera Nair', doctorId: 'D1' },
    { username: 'dr.rohan', password: 'doctor123', role: 'DOCTOR', name: 'Dr. Rohan Mehta', doctorId: 'D2' },
    { username: 'dr.anil', password: 'doctor123', role: 'DOCTOR', name: 'Dr. Anil Kapoor', doctorId: 'D3' },
    { username: 'dr.sneha', password: 'doctor123', role: 'DOCTOR', name: 'Dr. Sneha Iyer', doctorId: 'D4' },
    { username: 'dr.farhan', password: 'doctor123', role: 'DOCTOR', name: 'Dr. Farhan Ali', doctorId: 'D5' },
    { username: 'dr.priya', password: 'doctor123', role: 'DOCTOR', name: 'Dr. Priya Desai', doctorId: 'D6' },
  ];
  // which pages each role may open (the Public Display Board is open to everyone, no login)
  const ACCESS = {
    ADMIN: ['dashboard', 'register', 'queue', 'reports'],
    RECEPTIONIST: ['dashboard', 'register', 'queue'],
    DOCTOR: ['doctor'],
  };
  const HOME = { ADMIN: 'index.html', RECEPTIONIST: 'index.html', DOCTOR: 'doctor.html' };
  const PAGE_OF = { '': 'dashboard', 'index.html': 'dashboard', 'register.html': 'register', 'queue.html': 'queue',
    'doctor.html': 'doctor', 'reports.html': 'reports', 'display.html': 'display', 'login.html': 'login' };
  const PUBLIC = ['display', 'login'];
  const ROLE_LABEL = { ADMIN: 'Admin', RECEPTIONIST: 'Receptionist', DOCTOR: 'Doctor' };

  const read = () => { try { return sessionStorage.getItem(KEY); } catch (e) { return memory; } };
  const write = (v) => { try { if (v) sessionStorage.setItem(KEY, v); else sessionStorage.removeItem(KEY); } catch (e) { memory = v; } };

  const user = () => { try { return JSON.parse(read()); } catch (e) { return null; } };
  const can = (page) => { const u = user(); return !!u && (ACCESS[u.role] || []).includes(page); };
  const homeFor = (u) => HOME[(u || user() || {}).role] || 'login.html';
  // only known, permitted pages may be used as a post-login redirect target
  const safeNext = (next, u) => {
    const p = next ? PAGE_OF[String(next).toLowerCase()] : null;
    return p && (ACCESS[u.role] || []).includes(p) ? next : homeFor(u);
  };

  function login(username, password) {
    const u = DEMO_USERS.find((x) => x.username === String(username).trim().toLowerCase() && x.password === password);
    if (!u) return null;
    const session = { username: u.username, role: u.role, name: u.name, doctorId: u.doctorId || null };
    write(JSON.stringify(session));
    return session;
  }
  function logout() { write(null); location.replace('login.html'); }

  /* ---- page guard: blocks direct URL access ---- */
  function guard() {
    const file = location.pathname.split('/').pop().toLowerCase();
    const page = PAGE_OF[file];
    if (page === undefined) return;                       // not one of our pages
    const u = user();
    if (page === 'display') { show(); return; }           // public
    if (page === 'login') { if (u) location.replace(homeFor(u)); else show(); return; }
    if (!u) { hide(); location.replace('login.html?next=' + encodeURIComponent(file || 'index.html')); return; }
    if (!can(page)) { hide(); location.replace(homeFor(u) + '?denied=1'); return; }
    show();
  }
  const hide = () => { document.documentElement.style.visibility = 'hidden'; };
  const show = () => { document.documentElement.style.visibility = ''; };

  hide(); guard();
  // Back button after logout can show a cached page: re-check when a page is restored from cache
  window.addEventListener('pageshow', (e) => { if (e.persisted) { hide(); guard(); } });

  root.Auth = { DEMO_USERS, ROLE_LABEL, user, can, login, logout, homeFor, safeNext };
})(window);
