/* Patient Queue page: doctor-wise waiting lanes + searchable patient table with token management. */
(function () {
  'use strict';
  const E = DQMSEngine, { h, icon, toast, fmtTime, mins, priorityBadge, statusBadge, openModal, $ } = UI;
  const content = document.getElementById('content');
  const RANK = { CONSULTING: 0, WAITING: 1, COMPLETED: 2, CANCELLED: 3 };

  content.innerHTML = `
    <div class="page-head"><h2>Doctor queues</h2><span class="muted">Priority 1 tokens are shown in red · dashed = skipped earlier</span></div>
    <div class="lanes" id="lanes"></div>
    <div class="card">
      <div class="card-h"><h3>All registered patients</h3><span class="muted" id="count"></span></div>
      <div class="card-b"><div class="toolbar">
        <div class="search">${icon('search')}<input class="input" id="q" placeholder="Search by patient name or token (e.g. GP-003)" autocomplete="off"></div>
        <select class="input" id="fStatus"><option value="">All statuses</option><option value="WAITING">Waiting</option><option value="CONSULTING">Consulting</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select>
        <select class="input" id="fDept"><option value="">All departments</option>${E.DEPARTMENTS.map((d) => `<option value="${d.code}">${d.name}</option>`).join('')}</select>
      </div></div>
      <div class="table-wrap" id="table"></div>
    </div>`;

  function lanes(s) {
    const qs = E.queues(s);
    $('#lanes').innerHTML = s.doctors.map((d) => {
      const c = E.consultingOf(s, d.id), q = qs.get(d.id);
      return `<div class="card lane"><div class="lane-h"><div><b>${h(d.name)}</b><span class="muted">${E.deptName(d.dept)} · ${h(d.room)}</span></div>
        <span class="badge ${d.available ? 'on' : 'off'}">${d.available ? 'Available' : 'Off duty'}</span></div>
        <div class="now ${c ? '' : 'idle'}">${icon('pulse')}${c ? `Now: <b class="tok">${h(c.token)}</b> ${h(c.name)}` : 'No patient in consultation'}</div>
        <div class="chips">${q.map((p) => `<span class="chip tok ${p.priority === 1 ? 'p1' : ''} ${p.skipCount ? 'sk' : ''}" title="${h(p.name)}">${h(p.token)}</span>`).join('') || '<span class="muted">Queue is empty</span>'}</div>
        <div class="lane-f"><span>${q.length} waiting</span><span>Est. wait ${mins(E.estWait(s, d.id))}</span></div></div>`;
    }).join('');
  }

  function table(s) {
    const term = $('#q').value.trim().toLowerCase(), st = $('#fStatus').value, dp = $('#fDept').value;
    const docs = Object.fromEntries(s.doctors.map((d) => [d.id, d]));
    const rows = s.patients.filter((p) => (!term || p.name.toLowerCase().includes(term) || p.token.toLowerCase().includes(term)) && (!st || p.status === st) && (!dp || p.dept === dp))
      .sort((a, b) => RANK[a.status] - RANK[b.status] || a.registeredAt - b.registeredAt);
    $('#count').textContent = `${rows.length} of ${s.patients.length} shown`;
    const pos = (p) => {
      if (p.status === 'WAITING') return `#${E.queueOf(s, p.doctorId).findIndex((x) => x.id === p.id) + 1} · ~${E.patientEta(s, p)} min`;
      return p.status === 'CONSULTING' ? 'In consultation' : p.status === 'COMPLETED' ? 'Done' : '—';
    };
    $('#table').innerHTML = rows.length ? `<table><thead><tr><th>Token</th><th>Patient</th><th>Age / Sex</th><th>Doctor</th><th>Priority</th><th>Status</th><th>Position · ETA</th><th class="right-al">Actions</th></tr></thead><tbody>
      ${rows.map((p) => `<tr><td class="tok">${h(p.token)}</td><td><b>${h(p.name)}</b>${p.skipCount ? `<span class="tag">Skipped ×${p.skipCount}</span>` : ''}</td><td class="nw">${p.age} / ${h(p.gender[0])}</td>
        <td><b>${h(docs[p.doctorId].name)}</b><div class="muted">${E.deptName(p.dept)}</div></td><td>${priorityBadge(p.priority)}</td><td>${statusBadge(p.status)}</td><td class="nw">${pos(p)}</td>
        <td class="right-al"><button class="btn sm" data-view="${p.id}" title="View details" aria-label="View details">${icon('eye')}</button>
        ${p.status === 'WAITING' || p.status === 'CONSULTING' ? `<button class="btn sm danger" data-cancel="${p.id}">${icon('x')}Cancel</button>` : ''}</td></tr>`).join('')}
      </tbody></table>` : '<div class="empty">No patients match your search.</div>';
  }

  function render() { const s = DQMS.load(); lanes(s); table(s); }

  $('#table').addEventListener('click', (e) => {
    const v = e.target.closest('[data-view]'), c = e.target.closest('[data-cancel]');
    const s = DQMS.load();
    if (v) {
      const p = E.byId(s, v.dataset.view), d = E.doctorOf(s, p.doctorId);
      openModal(`<h3>${h(p.token)} · ${h(p.name)}</h3><dl class="kv">
        <dt>Age / gender</dt><dd>${p.age} / ${h(p.gender)}</dd><dt>Contact</dt><dd>${h(p.phone)}</dd><dt>Department</dt><dd>${E.deptName(p.dept)}</dd>
        <dt>Doctor</dt><dd>${h(d.name)} · ${h(d.room)}</dd><dt>Priority</dt><dd>${priorityBadge(p.priority)}</dd><dt>Status</dt><dd>${statusBadge(p.status)}</dd>
        <dt>Triage notes</dt><dd>${h(p.triage) || '—'}</dd><dt>Registered</dt><dd>${fmtTime(p.registeredAt)}</dd><dt>Called</dt><dd>${fmtTime(p.calledAt)}</dd>
        <dt>Completed</dt><dd>${fmtTime(p.completedAt)}</dd><dt>Times skipped</dt><dd>${p.skipCount}</dd></dl>
        <div class="btn-row" style="margin-top:18px"><button class="btn primary" data-close>Close</button></div>`);
    }
    if (c) {
      const p = E.byId(s, c.dataset.cancel);
      if (!confirm(`Cancel token ${p.token} for ${p.name}?`)) return;
      try { DQMS.mutate((st) => E.cancel(st, p.id, Date.now())); toast(`Token ${p.token} cancelled`); render(); } catch (err) { toast(err.message, 'err'); }
    }
  });
  ['q', 'fStatus', 'fDept'].forEach((id) => $('#' + id).addEventListener('input', () => table(DQMS.load())));
  render();
  UI.live(render);
  setInterval(render, 30000);
})();
