/* DQMS – Sample (fictional) doctors and patients.
 * The demo state is produced by running the real queue rules, so it is always consistent. */
(function (root) {
  'use strict';
  const E = root.DQMSEngine || require('./queue.js');

  const DOCTORS = [
    { id: 'D1', name: 'Dr. Meera Nair', dept: 'GP', room: 'Room 1' },
    { id: 'D2', name: 'Dr. Rohan Mehta', dept: 'GP', room: 'Room 2' },
    { id: 'D3', name: 'Dr. Anil Kapoor', dept: 'CD', room: 'Room 3' },
    { id: 'D4', name: 'Dr. Sneha Iyer', dept: 'PD', room: 'Room 4' },
    { id: 'D5', name: 'Dr. Farhan Ali', dept: 'OR', room: 'Room 5' },
    { id: 'D6', name: 'Dr. Priya Desai', dept: 'DM', room: 'Room 6' },
  ];
  // name, age, gender, dept, priority, triage note
  const PEOPLE = [
    ['Ramesh Kulkarni', 67, 'Male', 'GP', 1, 'Fever, weakness, BP 150/95'],
    ['Sunita Devi', 34, 'Female', 'GP', 2, 'Cough and cold for 3 days'],
    ['Arjun Patil', 8, 'Male', 'PD', 2, 'Fever and sore throat'],
    ['Lakshmi Iyer', 72, 'Female', 'CD', 1, 'Chest discomfort on exertion'],
    ['Mohammed Faiz', 45, 'Male', 'OR', 2, 'Knee pain after a fall'],
    ['Kavita Sharma', 29, 'Female', 'GP', 2, 'Headache, mild dizziness'],
    ['Harish Reddy', 58, 'Male', 'CD', 1, 'Breathlessness, known hypertension'],
    ['Pooja Nair', 5, 'Female', 'PD', 2, 'Loose motions since yesterday'],
    ['Gopal Das', 81, 'Male', 'GP', 1, 'Joint pain, poor appetite'],
    ['Anita Joshi', 38, 'Female', 'DM', 2, 'Itchy rash on arms'],
    ['Vikram Singh', 52, 'Male', 'GP', 2, 'Acidity, abdominal pain'],
    ['Farida Begum', 63, 'Female', 'OR', 1, 'Lower back pain, difficulty walking'],
    ['Rahul Verma', 24, 'Male', 'GP', 2, 'Body ache, low-grade fever'],
    ['Meena Kumari', 47, 'Female', 'CD', 2, 'Palpitations, ECG review'],
    ['Sanjay Gowda', 31, 'Male', 'DM', 2, 'Suspected fungal infection'],
    ['Tanvi Rao', 3, 'Female', 'PD', 1, 'High fever, lethargy (emergency)'],
    ['Bhaskar Naidu', 69, 'Male', 'GP', 1, 'Diabetes review, dizziness'],
    ['Deepa Menon', 41, 'Female', 'GP', 2, 'Persistent cough'],
    ['Imran Sheikh', 36, 'Male', 'OR', 2, 'Shoulder pain'],
    ['Latha Krishnan', 55, 'Female', 'DM', 2, 'Skin allergy'],
    ['Naveen Kumar', 27, 'Male', 'GP', 2, 'Sore throat'],
    ['Shobha Hegde', 66, 'Female', 'CD', 1, 'Dizziness, BP check'],
  ];

  function build() {
    const t0 = Date.now() - 72 * 60000, at = (m) => t0 + m * 60000;
    const s = { version: 1, camp: 'Community Health Camp – Ward 12', avgMinutes: 8, seq: 0, counters: {}, patients: [], log: [],
      doctors: DOCTORS.map((d) => Object.assign({ available: true }, d)) };
    PEOPLE.forEach((p, i) => E.registerPatient(s, { name: p[0], age: p[1], gender: p[2], dept: p[3], priority: p[4], triage: p[5],
      phone: '9000000' + (101 + i) }, at(i * 2)));
    let t = 20;
    ['D1', 'D2', 'D3', 'D4', 'D6'].forEach((id) => {            // one finished consultation per doctor
      const p = E.callNext(s, id, at(t)); t += 6; E.complete(s, p.id, at(t)); t += 1;
    });
    const ns = E.callNext(s, 'D1', at(t)); t += 3; E.skip(s, ns.id, at(t));   // a no-show is re-queued
    ['D1', 'D2', 'D3', 'D4', 'D5'].forEach((id) => { t += 2; E.callNext(s, id, at(t)); });
    const q = E.queueOf(s, 'D2');
    if (q.length > 1) E.cancel(s, q[q.length - 1].id, at(t + 1));              // one cancelled token
    return s;
  }

  const api = { build };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DQMSSeed = api;
})(typeof window !== 'undefined' ? window : globalThis);
