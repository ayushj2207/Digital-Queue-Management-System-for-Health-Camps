/* Patient Registration page: form -> validation -> unique token -> printable ticket. */
(function () {
  'use strict';
  const E = DQMSEngine, { h, icon, toast, fmtTime, priorityBadge, statusBadge, $ } = UI;
  const content = document.getElementById('content');
  let autoPriority = true;       // true until the receptionist picks a priority manually

  content.innerHTML = `
    <div class="grid g21">
      <form class="card pad" id="regForm" novalidate>
        <div class="form">
          <div class="field full"><label for="name">Patient name *</label><input class="input" id="name" autocomplete="off" placeholder="e.g. Asha Verma" maxlength="60"></div>
          <div class="field"><label for="age">Age *</label><input class="input" id="age" type="number" min="0" max="120" placeholder="Years"></div>
          <div class="field"><label for="gender">Gender</label><select class="input" id="gender"><option>Female</option><option>Male</option><option>Other</option></select></div>
          <div class="field"><label for="phone">Contact number *</label><input class="input" id="phone" inputmode="numeric" maxlength="10" placeholder="10-digit mobile number"></div>
          <div class="field"><label for="dept">Department / specialization *</label><select class="input" id="dept">${E.DEPARTMENTS.map((d) => `<option value="${d.code}">${d.name}</option>`).join('')}</select></div>
          <div class="field full"><label>Priority</label><div class="prio">
            <label class="p1"><input type="radio" name="prio" value="1"><span>Priority 1 – Emergency / Senior<small>Seen before regular patients (age 60+ suggested automatically)</small></span></label>
            <label><input type="radio" name="prio" value="2" checked><span>Priority 2 – Regular<small>First come, first served</small></span></label></div>
            <span class="hint" id="prioHint"></span></div>
          <div class="field full"><label for="triage">Basic triage notes</label><textarea class="input" id="triage" maxlength="200" placeholder="Symptoms, vitals, how long, any known conditions…"></textarea></div>
        </div>
        <div class="btn-row" style="margin-top:18px"><button class="btn primary lg" type="submit">${icon('check')}Register &amp; generate token</button>
          <button class="btn lg" type="reset" id="resetForm">Clear</button></div>
      </form>
      <div id="side"></div>
    </div>
    <div class="card"><div class="card-h"><h3>Recently registered</h3><a class="muted" href="queue.html">View all patients →</a></div>
      <div class="table-wrap" id="recent"></div></div>`;

  const val = (id) => $('#' + id).value;
  const prio = () => Number(document.querySelector('input[name=prio]:checked').value);

  function preview() {
    const s = DQMS.load(); let body;
    try {
      const p = E.previewSlot(s, val('dept'), prio());
      body = `<div class="muted">Next token for ${E.deptName(val('dept'))}</div><div class="ticket" style="margin-top:10px;border-style:solid;border-color:var(--line)"><div class="muted">Token preview</div><div class="t-big">${p.token}</div>
        <dl><dt>Assigned to</dt><dd>${h(p.doctor.name)} · ${h(p.doctor.room)}</dd><dt>Queue position</dt><dd>#${p.position}</dd><dt>Est. wait</dt><dd>${p.eta} min</dd></dl></div>
        <p class="hint" style="margin-top:10px">Normal patients go to the doctor with the shortest queue.</p>`;
    } catch (e) { body = `<div class="empty">${icon('alert')}<br>${h(e.message)}</div>`; }
    $('#side').innerHTML = `<div class="card pad">${body}</div>`;
  }

  function recent() {
    const s = DQMS.load(), docs = Object.fromEntries(s.doctors.map((d) => [d.id, d]));
    const rows = s.patients.slice(-8).reverse();
    $('#recent').innerHTML = `<table><thead><tr><th>Token</th><th>Patient</th><th>Department</th><th>Doctor</th><th>Priority</th><th>Status</th><th>Time</th></tr></thead><tbody>
      ${rows.map((p) => `<tr><td class="tok">${h(p.token)}</td><td>${h(p.name)}</td><td>${E.deptName(p.dept)}</td><td>${h(docs[p.doctorId].name)}</td><td>${priorityBadge(p.priority)}</td><td>${statusBadge(p.status)}</td><td>${fmtTime(p.registeredAt)}</td></tr>`).join('')}</tbody></table>`;
  }

  function showTicket(p) {
    const s = DQMS.load(), d = E.doctorOf(s, p.doctorId), eta = E.patientEta(s, p);
    $('#side').innerHTML = `<div class="card pad"><div class="ticket" id="ticket"><div class="muted">${h(s.camp)}</div><b>Your token</b><div class="t-big">${h(p.token)}</div>
      <dl><dt>Patient</dt><dd>${h(p.name)} (${p.age}, ${h(p.gender)})</dd><dt>Department</dt><dd>${E.deptName(p.dept)}</dd><dt>Doctor</dt><dd>${h(d.name)} · ${h(d.room)}</dd>
      <dt>Priority</dt><dd>${p.priority === 1 ? 'Priority 1 – Emergency/Senior' : 'Priority 2 – Regular'}</dd><dt>Est. wait</dt><dd>${eta} min</dd><dt>Issued</dt><dd>${fmtTime(p.registeredAt)}</dd></dl>
      <p class="hint" style="margin-top:12px">Please watch the display board for your token.</p></div>
      <div class="btn-row" style="margin-top:14px"><button class="btn primary" id="printBtn">${icon('printer')}Print token</button><button class="btn" id="anotherBtn">Register another</button></div></div>`;
    $('#printBtn').onclick = () => window.print();
    $('#anotherBtn').onclick = () => { $('#regForm').reset(); autoPriority = true; $('#prioHint').textContent = ''; preview(); $('#name').focus(); };
  }

  $('#age').addEventListener('input', () => {
    const a = Number($('#age').value);
    if (!autoPriority) return;
    const senior = $('#age').value !== '' && a >= 60;
    document.querySelector(`input[name=prio][value="${senior ? 1 : 2}"]`).checked = true;
    $('#prioHint').textContent = senior ? 'Senior citizen (60+) – Priority 1 selected automatically. You can change it.' : '';
    preview();
  });
  document.querySelectorAll('input[name=prio]').forEach((r) => r.addEventListener('change', () => { autoPriority = false; preview(); }));
  $('#dept').addEventListener('change', preview);
  $('#phone').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, ''); });
  $('#regForm').addEventListener('reset', () => setTimeout(() => { if (!$('#ticket')) preview(); }));

  $('#regForm').addEventListener('submit', (ev) => {
    ev.preventDefault();
    try {
      const p = DQMS.mutate((s) => E.registerPatient(s, { name: val('name'), age: val('age'), gender: val('gender'), phone: val('phone'),
        dept: val('dept'), priority: prio(), triage: val('triage') }, Date.now()));
      toast(`Token ${p.token} generated for ${p.name}`);
      $('#regForm').reset(); autoPriority = true; $('#prioHint').textContent = '';
      showTicket(p); recent();
    } catch (e) { toast(e.message, 'err'); }
  });

  preview(); recent();
  UI.live(() => { if (!$('#ticket')) preview(); recent(); });
})();
