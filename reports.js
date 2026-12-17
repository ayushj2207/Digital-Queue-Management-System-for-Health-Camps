/* Reports page: statistics, charts, CSV export, camp settings. */
(function () {
  'use strict';
  const E = DQMSEngine, { h, icon, toast, mins, fmtTime, downloadCSV, $ } = UI;
  const content = document.getElementById('content');
  const today = () => new Date().toISOString().slice(0, 10);
  const min = (a, b) => (a && b ? Math.round((a - b) / 60000) : '');

  content.innerHTML = `
    <div class="page-head"><h2>Camp report</h2><div class="actions">
      <button class="btn primary" id="exPatients">${icon('download')}Patients CSV</button>
      <button class="btn" id="exDept">${icon('download')}Department summary CSV</button>
      <button class="btn" id="exDoc">${icon('download')}Doctor summary CSV</button></div></div>
    <div id="report" class="content" style="padding:0;gap:20px"></div>
    <div class="card"><div class="card-h"><h3>Camp settings</h3><span class="muted">Used for estimated waiting time = queue size × average consultation time</span></div>
      <div class="card-b"><form class="form" id="settings" style="max-width:700px">
        <div class="field"><label for="camp">Camp name</label><input class="input" id="camp" maxlength="60"></div>
        <div class="field"><label for="avg">Average consultation time (minutes)</label><input class="input" id="avg" type="number" min="1" max="60"></div>
        <div class="btn-row"><button class="btn success" type="submit">${icon('check')}Save settings</button></div></form></div></div>`;

  function summaries(s) {
    const dept = E.DEPARTMENTS.map((d) => { const P = s.patients.filter((p) => p.dept === d.code); const c = (st) => P.filter((p) => p.status === st).length;
      return { name: d.name, registered: P.length, waiting: c('WAITING'), consulting: c('CONSULTING'), completed: c('COMPLETED'), cancelled: c('CANCELLED'), emergency: P.filter((p) => p.priority === 1).length }; });
    const doc = s.doctors.map((d) => { const P = s.patients.filter((p) => p.doctorId === d.id && p.status === 'COMPLETED');
      const avg = P.length ? P.reduce((n, p) => n + (p.completedAt - p.calledAt) / 60000, 0) / P.length : 0;
      return { name: d.name, dept: E.deptName(d.dept), room: d.room, available: d.available ? 'Yes' : 'No', seen: P.length, waiting: E.queueOf(s, d.id).length, avg }; });
    return { dept, doc };
  }

  function render() {
    const s = DQMS.load(), st = E.stats(s), { dept, doc } = summaries(s);
    const p1 = s.patients.filter((p) => p.priority === 1 && p.status !== 'CANCELLED').length, active = st.total - st.cancelled;
    const maxD = Math.max(1, ...Object.values(st.byDept));
    const kpi = [['Total registered', st.total, 'users', 'c-blue'], ['Completed', st.completed, 'check', 'c-green'], ['Avg. waiting time', mins(st.avgWait), 'clock', 'c-amber'],
      ['Avg. consultation', mins(st.avgConsult), 'pulse', 'c-blue'], ['Cancelled tokens', st.cancelled, 'x', 'c-gray'], ['Emergency / Senior share', active ? Math.round((p1 / active) * 100) + '%' : '0%', 'alert', 'c-red']];
    $('#report').innerHTML = `
      <div class="stats">${kpi.map(([l, v, i, c]) => `<div class="card stat"><div class="ico ${c}">${icon(i)}</div><div><b>${v}</b><span>${l}</span></div></div>`).join('')}</div>
      <div class="grid g2">
        <div class="card"><div class="card-h"><h3>Patients by department</h3></div><div class="card-b">
          ${E.DEPARTMENTS.map((d) => `<div class="bar-row"><span>${d.name}</span><div class="track"><div class="fill" style="width:${(st.byDept[d.code] / maxD) * 100}%"></div></div><b>${st.byDept[d.code]}</b></div>`).join('')}</div></div>
        <div class="card"><div class="card-h"><h3>Priority split</h3></div><div class="card-b"><div class="donut-wrap">
          <div class="donut" style="background:conic-gradient(var(--red) 0 ${active ? (p1 / active) * 100 : 0}%,var(--blue) 0 100%)"><div><span><b>${active}</b>active tokens</span></div></div>
          <div class="legend"><span><i style="background:var(--red)"></i>Priority 1 – Emergency/Senior<b>${p1}</b></span><span><i style="background:var(--blue)"></i>Priority 2 – Regular<b>${active - p1}</b></span></div></div></div></div>
      </div>
      <div class="card"><div class="card-h"><h3>Department summary</h3></div><div class="table-wrap"><table><thead><tr><th>Department</th><th>Registered</th><th>Waiting</th><th>Consulting</th><th>Completed</th><th>Cancelled</th><th>Emergency/Senior</th></tr></thead><tbody>
        ${dept.map((d) => `<tr><td><b>${d.name}</b></td><td>${d.registered}</td><td>${d.waiting}</td><td>${d.consulting}</td><td>${d.completed}</td><td>${d.cancelled}</td><td>${d.emergency}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><div class="card-h"><h3>Doctor summary</h3></div><div class="table-wrap"><table><thead><tr><th>Doctor</th><th>Department</th><th>Room</th><th>Available</th><th>Patients seen</th><th>Waiting</th><th>Avg. consultation</th></tr></thead><tbody>
        ${doc.map((d) => `<tr><td><b>${h(d.name)}</b></td><td>${d.dept}</td><td>${h(d.room)}</td><td><span class="badge ${d.available === 'Yes' ? 'on' : 'off'}">${d.available === 'Yes' ? 'Available' : 'Off duty'}</span></td><td>${d.seen}</td><td>${d.waiting}</td><td>${d.seen ? mins(d.avg) : '—'}</td></tr>`).join('')}</tbody></table></div></div>`;
  }

  function fillSettings() { const s = DQMS.load(); $('#camp').value = s.camp; $('#avg').value = s.avgMinutes; }

  $('#settings').addEventListener('submit', (e) => {
    e.preventDefault();
    const avg = Number($('#avg').value), camp = $('#camp').value.trim();
    if (!camp || !(avg >= 1 && avg <= 60)) return toast('Enter a camp name and a time between 1 and 60 minutes', 'err');
    DQMS.mutate((s) => { s.camp = camp; s.avgMinutes = Math.round(avg); });
    toast('Settings saved'); render();
  });
  $('#exPatients').onclick = () => {
    const s = DQMS.load(), docs = Object.fromEntries(s.doctors.map((d) => [d.id, d.name]));
    downloadCSV(`dqms_patients_${today()}.csv`, [['Token', 'Name', 'Age', 'Gender', 'Contact', 'Department', 'Doctor', 'Priority', 'Status', 'Times skipped', 'Triage notes', 'Registered', 'Called', 'Completed', 'Wait (min)', 'Consultation (min)']]
      .concat(s.patients.map((p) => [p.token, p.name, p.age, p.gender, p.phone, E.deptName(p.dept), docs[p.doctorId], p.priority === 1 ? 'Priority 1' : 'Priority 2', p.status, p.skipCount, p.triage,
        fmtTime(p.registeredAt), fmtTime(p.calledAt), fmtTime(p.completedAt), min(p.calledAt, p.registeredAt), min(p.completedAt, p.calledAt)])));
    toast('Patients report downloaded');
  };
  $('#exDept').onclick = () => { downloadCSV(`dqms_departments_${today()}.csv`, [['Department', 'Registered', 'Waiting', 'Consulting', 'Completed', 'Cancelled', 'Emergency/Senior']]
    .concat(summaries(DQMS.load()).dept.map((d) => [d.name, d.registered, d.waiting, d.consulting, d.completed, d.cancelled, d.emergency]))); toast('Department summary downloaded'); };
  $('#exDoc').onclick = () => { downloadCSV(`dqms_doctors_${today()}.csv`, [['Doctor', 'Department', 'Room', 'Available', 'Patients seen', 'Waiting', 'Avg consultation (min)']]
    .concat(summaries(DQMS.load()).doc.map((d) => [d.name, d.dept, d.room, d.available, d.seen, d.waiting, d.seen ? d.avg.toFixed(1) : '']))); toast('Doctor summary downloaded'); };

  fillSettings(); render();
  UI.live(render);
})();
