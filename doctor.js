/* Doctor Dashboard: view own queue, call next, complete, skip (no-show), set availability. */
(function () {
  'use strict';
  const E = DQMSEngine, { h, icon, toast, fmtTime, mins, priorityBadge, $ } = UI;
  const content = document.getElementById('content');
  let docId = 'D1';
  try { docId = localStorage.getItem('dqms_doctor') || 'D1'; } catch (e) { /* ignore */ }
  const me = Auth.user(), locked = !!(me && me.doctorId);      // a logged-in doctor only sees their own queue
  if (locked) docId = me.doctorId;

  content.innerHTML = `
    <div class="card pad toolbar"><label for="docSel"><b>Signed in as</b></label><select class="input" id="docSel"></select>
      <span class="muted" id="docMeta"></span><div style="margin-left:auto"><button class="btn" id="availBtn"></button></div></div>
    <div id="body" class="content" style="padding:0;gap:20px"></div>`;

  function render() {
    const s = DQMS.load();
    if (!E.doctorOf(s, docId)) docId = s.doctors[0].id;
    const sel = $('#docSel');
    sel.innerHTML = s.doctors.filter((d) => !locked || d.id === docId).map((d) => `<option value="${d.id}">${h(d.name)} — ${E.deptName(d.dept)}</option>`).join('');
    sel.value = docId; sel.disabled = locked;
    const d = E.doctorOf(s, docId), q = E.queueOf(s, docId), cur = E.consultingOf(s, docId);
    const mine = s.patients.filter((p) => p.doctorId === docId);
    $('#docMeta').textContent = `${d.room} · ${E.deptName(d.dept)}`;
    $('#availBtn').innerHTML = d.available ? `${icon('x')}Go off duty` : `${icon('check')}Mark available`;
    $('#availBtn').className = 'btn ' + (d.available ? 'warn' : 'success');

    const stats = [['Waiting patients', q.length, 'clock', 'c-amber'], ['Completed', mine.filter((p) => p.status === 'COMPLETED').length, 'check', 'c-green'],
      ['Skipped (no-shows)', mine.reduce((n, p) => n + p.skipCount, 0), 'skip', 'c-gray'], ['Est. wait for next arrival', mins(E.estWait(s, docId)), 'pulse', 'c-blue']];
    const done = mine.filter((p) => p.status === 'COMPLETED').sort((a, b) => b.completedAt - a.completedAt).slice(0, 4);

    $('#body').innerHTML = `
      <div class="stats">${stats.map(([l, v, i, c]) => `<div class="card stat"><div class="ico ${c}">${icon(i)}</div><div><b>${v}</b><span>${l}</span></div></div>`).join('')}</div>
      <div class="grid g12">
        <div class="card serving ${cur ? '' : 'idle'}"><div class="muted"><b>CURRENTLY CONSULTING</b></div>
          ${cur ? `<div class="big">${h(cur.token)}</div><dl class="kv"><dt>Patient</dt><dd>${h(cur.name)}</dd><dt>Age / gender</dt><dd>${cur.age} / ${h(cur.gender)}</dd>
            <dt>Contact</dt><dd>${h(cur.phone)}</dd><dt>Priority</dt><dd>${priorityBadge(cur.priority)}</dd><dt>Triage notes</dt><dd>${h(cur.triage) || '—'}</dd><dt>Called at</dt><dd>${fmtTime(cur.calledAt)}</dd></dl>
            <div class="btn-row"><button class="btn success" data-act="done">${icon('check')}Mark completed</button><button class="btn warn" data-act="skip">${icon('skip')}Skip / no-show</button></div>
            <p class="hint">A skipped patient keeps the token and returns ${E.SKIP_BACK} positions back in the queue.</p>`
          : `<div class="big">—</div><p class="muted">No patient in consultation.</p>`}
          <button class="btn primary lg" data-act="call" ${cur || !q.length || !d.available ? 'disabled' : ''}>${icon('play')}Call next patient</button>
          ${!d.available ? '<p class="hint">You are off duty – mark yourself available to call patients.</p>' : ''}
        </div>
        <div class="card"><div class="card-h"><h3>Waiting queue</h3><span class="muted">${q.length} waiting</span></div>
          <div class="table-wrap">${q.length ? `<table><thead><tr><th>#</th><th>Token</th><th>Patient</th><th>Age</th><th>Priority</th><th>Triage notes</th><th>Est. wait</th></tr></thead><tbody>
          ${q.map((p, i) => `<tr><td>${i + 1}</td><td class="tok">${h(p.token)}</td><td>${h(p.name)}${p.skipCount ? `<span class="tag">Skipped ×${p.skipCount}</span>` : ''}</td><td>${p.age}</td><td>${priorityBadge(p.priority)}</td>
            <td style="max-width:240px">${h(p.triage) || '—'}</td><td>${mins((i + (cur ? 1 : 0)) * s.avgMinutes)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">The queue is empty.</div>'}</div></div>
      </div>
      <div class="card"><div class="card-h"><h3>Recently completed</h3></div><div class="card-b">${done.length
        ? done.map((p) => `<span class="chip tok" style="margin-right:8px">${h(p.token)} · ${h(p.name)}</span>`).join('') : '<span class="muted">None yet</span>'}</div></div>`;
  }

  function act(fn, msg) {
    try { const p = DQMS.mutate(fn); toast(typeof msg === 'function' ? msg(p) : msg); } catch (e) { toast(e.message, 'err'); }
    render();
  }

  $('#docSel').addEventListener('change', (e) => { docId = e.target.value; try { localStorage.setItem('dqms_doctor', docId); } catch (x) { /* ignore */ } render(); });
  $('#availBtn').addEventListener('click', () => {
    const on = !E.doctorOf(DQMS.load(), docId).available;
    act((s) => E.setAvailability(s, docId, on, Date.now()), (moved) => (on ? 'You are now available' : `You are off duty${moved ? ` – ${moved} patient(s) re-assigned to a colleague` : ''}`));
  });
  $('#body').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const cur = E.consultingOf(DQMS.load(), docId);
    if (b.dataset.act === 'call') act((s) => E.callNext(s, docId, Date.now()), (p) => `Calling ${p.token} – ${p.name}`);
    if (b.dataset.act === 'done') act((s) => E.complete(s, cur.id, Date.now()), (p) => `${p.token} marked completed`);
    if (b.dataset.act === 'skip') act((s) => E.skip(s, cur.id, Date.now()), (p) => `${p.token} skipped – now #${E.queueOf(DQMS.load(), docId).findIndex((x) => x.id === p.id) + 1} in queue`);
  });

  render();
  UI.live(render);
})();
