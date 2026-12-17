/* DQMS – Queue engine (MODEL layer).
 * Pure functions that work on a plain `state` object, so the same rules can be
 * ported 1:1 to Java classes (Patient, Doctor, QueueManager) later.
 *   Map  (doctorId -> ordered waiting list)  ==  HashMap<String, PriorityQueue<Token>> in Java
 *   Priority 1 (emergency / senior) is placed ahead of Priority 2; equal priority = arrival order.
 */
(function (root) {
  'use strict';

  const DEPARTMENTS = [
    { code: 'GP', name: 'General Medicine' },
    { code: 'CD', name: 'Cardiology' },
    { code: 'PD', name: 'Pediatrics' },
    { code: 'OR', name: 'Orthopedics' },
    { code: 'DM', name: 'Dermatology' },
  ];
  const SKIP_BACK = 3;               // a skipped patient moves back 3 positions
  const LAST = 1e9;                  // temporary "end of queue" order value

  const deptName = (c) => (DEPARTMENTS.find((d) => d.code === c) || {}).name || c;
  const pad = (n) => String(n).padStart(3, '0');
  const byId = (s, id) => s.patients.find((p) => p.id === id);
  const doctorOf = (s, id) => s.doctors.find((d) => d.id === id);

  function log(s, msg, type, now) {
    s.log.unshift({ t: now, msg, type: type || 'info' });
    s.log.length = Math.min(s.log.length, 40);
  }

  /* ---- queues: Map<doctorId, waiting patients in calling order> ---- */
  function queues(s) {
    const map = new Map();
    s.doctors.forEach((d) => map.set(d.id, []));
    s.patients.filter((p) => p.status === 'WAITING').forEach((p) => map.get(p.doctorId).push(p));
    map.forEach((list) => list.sort((a, b) => a.order - b.order));
    return map;
  }
  const queueOf = (s, docId) => queues(s).get(docId) || [];
  const reindex = (list) => list.forEach((p, i) => { p.order = i; });
  const consultingOf = (s, docId) => s.patients.find((p) => p.doctorId === docId && p.status === 'CONSULTING');

  // index where a patient of this priority joins: P1 goes before the first P2, P2 goes last
  function slotFor(list, priority) {
    if (priority !== 1) return list.length;
    const i = list.findIndex((x) => x.priority > 1);
    return i < 0 ? list.length : i;
  }
  function insertByPriority(s, p) {
    p.order = LAST;
    const q = queueOf(s, p.doctorId).filter((x) => x.id !== p.id);
    q.splice(slotFor(q, p.priority), 0, p);
    reindex(q);
  }

  /* ---- load balancing: same specialization -> doctor with the shortest queue ---- */
  function pickDoctor(s, dept) {
    const qs = queues(s);
    const load = (d) => qs.get(d.id).length + (consultingOf(s, d.id) ? 1 : 0);
    const cands = s.doctors.filter((d) => d.dept === dept && d.available);
    if (!cands.length) throw new Error('No doctor is available in ' + deptName(dept));
    return cands.reduce((best, d) => (load(d) < load(best) ? d : best));
  }

  function previewSlot(s, dept, priority) {
    const doc = pickDoctor(s, dept);
    const q = queueOf(s, doc.id);
    const idx = slotFor(q, Number(priority) === 1 ? 1 : 2);
    const ahead = idx + (consultingOf(s, doc.id) ? 1 : 0);
    return { token: dept + '-' + pad((s.counters[dept] || 0) + 1), doctor: doc, position: idx + 1, eta: ahead * s.avgMinutes };
  }

  /* ---- actions ---- */
  function registerPatient(s, d, now) {
    const name = (d.name || '').trim();
    const age = Number(d.age);
    if (name.length < 2) throw new Error('Enter the patient name');
    if (d.age === '' || d.age == null || !(age >= 0 && age <= 120)) throw new Error('Enter a valid age (0–120)');
    if (!/^\d{10}$/.test(d.phone || '')) throw new Error('Contact number must be 10 digits');
    if (!DEPARTMENTS.some((x) => x.code === d.dept)) throw new Error('Select a department');
    const doc = pickDoctor(s, d.dept);
    const priority = Number(d.priority) === 1 ? 1 : 2;
    s.counters[d.dept] = (s.counters[d.dept] || 0) + 1;
    const p = {
      id: 'P' + (++s.seq), token: d.dept + '-' + pad(s.counters[d.dept]), name, age,
      gender: d.gender || 'Other', phone: d.phone, dept: d.dept, triage: (d.triage || '').trim(),
      priority, status: 'WAITING', doctorId: doc.id, registeredAt: now,
      calledAt: null, completedAt: null, cancelledAt: null, skipCount: 0, order: LAST,
    };
    s.patients.push(p);
    insertByPriority(s, p);
    log(s, `${p.token} registered (${priority === 1 ? 'Priority 1' : 'Regular'}) → ${doc.name}`, priority === 1 ? 'warn' : 'info', now);
    return p;
  }

  function callNext(s, docId, now) {
    const doc = doctorOf(s, docId);
    if (!doc.available) throw new Error('Doctor is marked unavailable');
    if (consultingOf(s, docId)) throw new Error('Finish the current consultation first');
    const q = queueOf(s, docId);
    if (!q.length) throw new Error('No patients are waiting');
    const p = q.shift();
    p.status = 'CONSULTING'; p.calledAt = now; p.order = null;
    reindex(q);
    log(s, `${doc.name} called ${p.token}`, 'call', now);
    return p;
  }

  function complete(s, id, now) {
    const p = byId(s, id);
    if (!p || p.status !== 'CONSULTING') throw new Error('Patient is not in consultation');
    p.status = 'COMPLETED'; p.completedAt = now;
    log(s, `${p.token} consultation completed`, 'done', now);
    return p;
  }

  // no-show: token is NOT cancelled; patient re-enters the queue 3 positions back
  function skip(s, id, now) {
    const p = byId(s, id);
    if (!p || p.status !== 'CONSULTING') throw new Error('Patient is not in consultation');
    p.status = 'WAITING'; p.skipCount++; p.calledAt = null; p.order = LAST;
    const q = queueOf(s, p.doctorId).filter((x) => x.id !== p.id);
    q.splice(Math.min(SKIP_BACK, q.length), 0, p);
    reindex(q);
    log(s, `${p.token} skipped (no-show) – moved back ${Math.min(SKIP_BACK, q.length - 1)} positions`, 'warn', now);
    return p;
  }

  function cancel(s, id, now) {
    const p = byId(s, id);
    if (!p || (p.status !== 'WAITING' && p.status !== 'CONSULTING')) throw new Error('Only active tokens can be cancelled');
    p.status = 'CANCELLED'; p.cancelledAt = now; p.order = null;
    reindex(queueOf(s, p.doctorId));
    log(s, `${p.token} cancelled`, 'cancel', now);
    return p;
  }

  // taking a doctor off duty re-balances their waiting patients to colleagues of the same department
  function setAvailability(s, docId, flag, now) {
    const doc = doctorOf(s, docId);
    doc.available = !!flag;
    let moved = 0;
    if (!flag && s.doctors.some((d) => d.dept === doc.dept && d.available)) {
      queueOf(s, docId).slice().forEach((p) => {
        p.doctorId = pickDoctor(s, doc.dept).id; insertByPriority(s, p); moved++;
      });
    }
    log(s, `${doc.name} is now ${flag ? 'available' : 'off duty'}` + (moved ? ` – ${moved} patient(s) re-assigned` : ''), 'info', now);
    return moved;
  }

  /* ---- estimates & statistics ---- */
  const estWait = (s, docId) => queueOf(s, docId).length * s.avgMinutes;           // queue size × avg time
  function patientEta(s, p) {
    const q = queueOf(s, p.doctorId);
    return (q.findIndex((x) => x.id === p.id) + (consultingOf(s, p.doctorId) ? 1 : 0)) * s.avgMinutes;
  }

  function stats(s) {
    const P = s.patients, c = (st) => P.filter((p) => p.status === st).length;
    const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
    const byDept = {};
    DEPARTMENTS.forEach((d) => { byDept[d.code] = 0; });
    P.filter((p) => p.status !== 'CANCELLED').forEach((p) => { byDept[p.dept]++; });
    return {
      total: P.length, waiting: c('WAITING'), consulting: c('CONSULTING'), completed: c('COMPLETED'), cancelled: c('CANCELLED'),
      emergency: P.filter((p) => p.priority === 1 && p.status !== 'CANCELLED').length,
      docsAvail: s.doctors.filter((d) => d.available).length, docsTotal: s.doctors.length, byDept,
      avgWait: mean(P.filter((p) => p.calledAt).map((p) => (p.calledAt - p.registeredAt) / 60000)),
      avgConsult: mean(P.filter((p) => p.status === 'COMPLETED').map((p) => (p.completedAt - p.calledAt) / 60000)),
    };
  }

  const api = { DEPARTMENTS, SKIP_BACK, deptName, byId, doctorOf, queues, queueOf, consultingOf, pickDoctor, previewSlot,
    registerPatient, callNext, complete, skip, cancel, setAvailability, estWait, patientEta, stats };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DQMSEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
