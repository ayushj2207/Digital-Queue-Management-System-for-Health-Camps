/* Dashboard page (View/Controller): camp statistics, department distribution, doctor availability. */
(function () {
  'use strict';
  const E = DQMSEngine, { h, icon, fmtTime, mins } = UI;
  const content = document.getElementById('content');

  function render() {
    const s = DQMS.load(), st = E.stats(s), qs = E.queues(s);
    const cards = [
      ['Total registered', st.total, 'users', 'c-blue'], ['Waiting', st.waiting, 'clock', 'c-amber'],
      ['In consultation', st.consulting, 'pulse', 'c-blue'], ['Completed', st.completed, 'check', 'c-green'],
      ['Emergency / Senior', st.emergency, 'alert', 'c-red'], ['Doctors available', `${st.docsAvail}/${st.docsTotal}`, 'pulse', 'c-green'],
    ];
    const maxD = Math.max(1, ...Object.values(st.byDept));
    const seg = [['Waiting', st.waiting, 'var(--amber)'], ['Consulting', st.consulting, 'var(--blue)'],
      ['Completed', st.completed, 'var(--green)'], ['Cancelled', st.cancelled, '#9AA8BA']];
    let acc = 0;
    const grad = st.total ? seg.map(([, n, c]) => { const a = acc; acc += (n / st.total) * 100; return `${c} ${a}% ${acc}%`; }).join(',') : '#EEF2F7 0 100%';

    content.innerHTML = `
      <div class="page-head"><h2>${h(s.camp)}</h2>
        <div class="actions"><a class="btn primary" href="register.html">${icon('userPlus')}Register patient</a>
        <a class="btn" href="display.html" target="_blank" rel="noopener">${icon('monitor')}Open display board</a></div></div>
      <div class="stats">${cards.map(([l, v, i, c]) => `<div class="card stat"><div class="ico ${c}">${icon(i)}</div><div><b>${v}</b><span>${l}</span></div></div>`).join('')}</div>
      <div class="grid g2">
        <div class="card"><div class="card-h"><h3>Department-wise patients</h3><span class="muted">excluding cancelled</span></div><div class="card-b">
          ${E.DEPARTMENTS.map((d) => `<div class="bar-row"><span>${d.name}</span><div class="track"><div class="fill" style="width:${(st.byDept[d.code] / maxD) * 100}%"></div></div><b>${st.byDept[d.code]}</b></div>`).join('')}</div></div>
        <div class="card"><div class="card-h"><h3>Patient status</h3><span class="muted">avg. wait ${mins(st.avgWait)}</span></div><div class="card-b">
          <div class="donut-wrap"><div class="donut" style="background:conic-gradient(${grad})"><div><span><b>${st.total}</b>patients</span></div></div>
          <div class="legend">${seg.map(([l, n, c]) => `<span><i style="background:${c}"></i>${l}<b>${n}</b></span>`).join('')}</div></div></div></div>
      </div>
      <div class="grid g21">
        <div class="card"><div class="card-h"><h3>Doctor availability</h3><span class="muted">avg. consultation ${s.avgMinutes} min</span></div>
          <div class="table-wrap"><table><thead><tr><th>Doctor</th><th>Department</th><th>Status</th><th>Now serving</th><th>Waiting</th><th>Est. wait</th></tr></thead><tbody>
          ${s.doctors.map((d) => { const c = E.consultingOf(s, d.id); return `<tr><td><b>${h(d.name)}</b><div class="muted">${h(d.room)}</div></td><td>${E.deptName(d.dept)}</td>
            <td><span class="badge ${d.available ? 'on' : 'off'}">${d.available ? 'Available' : 'Off duty'}</span></td>
            <td class="tok">${c ? h(c.token) : '—'}</td><td>${qs.get(d.id).length}</td><td>${mins(E.estWait(s, d.id))}</td></tr>`; }).join('')}
          </tbody></table></div></div>
        <div class="card"><div class="card-h"><h3>Recent activity</h3></div><div class="card-b"><ul class="feed">
          ${s.log.slice(0, 8).map((l) => `<li class="${l.type}"><i></i><span>${h(l.msg)}</span><time>${fmtTime(l.t)}</time></li>`).join('') || '<li class="muted">No activity yet</li>'}
        </ul></div></div>
      </div>`;
  }
  render();
  UI.live(render);
  setInterval(render, 30000);   // keep "minutes" fresh
})();
