/* DQMS – shared UI helpers (sidebar, top bar, toasts, badges, CSV, modal). */
(function (root) {
  'use strict';
  const $ = (sel, el) => (el || document).querySelector(sel);
  const h = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    pulse: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    skip: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
    play: '<polygon points="5 3 19 12 5 21 5 3"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    full: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
  };
  const icon = (n, c) => `<svg class="ic ${c || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  const LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1A6FE0"/><stop offset="1" stop-color="#12A57A"/></linearGradient></defs><rect width="40" height="40" rx="11" fill="url(#lg)"/><path d="M20 10v20M10 20h20" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/></svg>';

  const NAV = [
    { key: 'dashboard', href: 'index.html', label: 'Dashboard', icon: 'grid' },
    { key: 'register', href: 'register.html', label: 'Patient Registration', icon: 'userPlus' },
    { key: 'queue', href: 'queue.html', label: 'Patient Queue', icon: 'users' },
    { key: 'doctor', href: 'doctor.html', label: 'Doctor Dashboard', icon: 'pulse' },
    { key: 'display', href: 'display.html', label: 'Public Display Board', icon: 'monitor', ext: true },
    { key: 'reports', href: 'reports.html', label: 'Reports', icon: 'file' },
  ];

  /* ---- small formatters / badges ---- */
  const fmtTime = (t) => (t ? new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—');
  const mins = (n) => `${Math.round(n)} min`;
  const priorityBadge = (p) => (p === 1 ? '<span class="badge p1">P1 · Emergency/Senior</span>' : '<span class="badge p2">P2 · Regular</span>');
  const LABEL = { WAITING: 'Waiting', CONSULTING: 'Consulting', COMPLETED: 'Completed', CANCELLED: 'Cancelled' };
  const statusBadge = (s) => `<span class="badge ${s}">${LABEL[s] || s}</span>`;

  function toast(msg, type) {
    let box = $('#toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + (type || 'ok'); t.textContent = msg; box.appendChild(t);
    setTimeout(() => t.classList.add('out'), 3200); setTimeout(() => t.remove(), 3600);
  }

  /* ---- modal ---- */
  function openModal(html) {
    let m = $('#modal');
    if (!m) {
      m = document.createElement('div'); m.id = 'modal'; m.className = 'modal';
      m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) m.classList.remove('open'); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') m.classList.remove('open'); });
      document.body.appendChild(m);
    }
    m.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true">${html}</div>`;
    m.classList.add('open');
  }

  /* ---- CSV export (opens in Excel) ---- */
  function downloadCSV(name, rows) {
    const esc = (v) => {
      v = v == null ? '' : String(v);
      if (/^[=+\-@]/.test(v)) v = "'" + v;                 // avoid spreadsheet formula injection
      return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    };
    const text = '\ufeff' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }

  /* ---- shell (sidebar + top bar) ---- */
  function initShell() {
    const side = $('#sidebar'), top = $('#topbar');
    if (!side) return;
    const page = document.body.dataset.page;
    const me = Auth.user(), admin = me && me.role === 'ADMIN';
    side.innerHTML = `
      <div class="brand">${LOGO}<div><b>DQMS</b><span>Health Camp Queue</span></div></div>
      <div class="nav-label">Menu</div>
      <nav class="nav">${NAV.filter((n) => Auth.can(n.key)).map((n) => `<a href="${n.href}" ${n.ext ? 'target="_blank" rel="noopener"' : ''} class="${n.key === page ? 'active' : ''}">${icon(n.icon)}${n.label}${n.ext ? icon('ext', 'ext') : ''}</a>`).join('')}</nav>
      <div class="side-foot"><b>Demo mode</b>Sample data is stored in this browser only. No internet needed.
        ${admin ? `<button class="btn sm" id="resetBtn">${icon('refresh')}Reset demo data</button>` : ''}</div>`;
    top.innerHTML = `
      <button class="btn sm menu-btn" id="menuBtn" aria-label="Menu">${icon('menu')}</button>
      <div><h1>${h(document.body.dataset.title)}</h1><div class="sub">${h(document.body.dataset.sub || '')}</div></div>
      <div class="right"><span class="clock" id="clock"></span><span class="live"><i></i>Live</span>
        <div class="user-chip"><span class="av">${h(me.name[0])}</span><span class="nm"><b>${h(me.name)}</b><small>${Auth.ROLE_LABEL[me.role]}</small></span></div>
        <button class="btn sm" id="logoutBtn">${icon('x')}Logout</button></div>`;
    const tick = () => { const c = $('#clock'); if (c) c.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
    tick(); setInterval(tick, 1000);
    $('#menuBtn').onclick = () => document.body.classList.toggle('nav-open');
    $('#scrim').onclick = () => document.body.classList.remove('nav-open');
    $('#logoutBtn').onclick = () => Auth.logout();
    if (new URLSearchParams(location.search).has('denied')) {
      toast('You do not have access to that page.', 'err'); history.replaceState(null, '', location.pathname);
    }
    if ($('#resetBtn')) $('#resetBtn').onclick = () => {
      if (confirm('Reset all data back to the demo sample? Current tokens will be lost.')) { DQMS.reset(); location.reload(); }
    };
  }

  root.UI = { $, h, icon, LOGO, toast, openModal, downloadCSV, fmtTime, mins, priorityBadge, statusBadge, LABEL,
    live: (cb) => DQMS.onChange(cb) };
  document.addEventListener('DOMContentLoaded', initShell);
})(window);
