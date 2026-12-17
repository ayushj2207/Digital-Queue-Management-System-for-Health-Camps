/* Public Display Board: NOW SERVING + NEXT IN QUEUE + estimated waiting time (queue size × avg consultation time).
 * Refreshes automatically when reception/doctor pages change the data. Patient names are never shown. */
(function () {
  'use strict';
  const E = DQMSEngine, { h, LOGO } = UI;
  const board = document.getElementById('board');
  let prev = null;                       // doctorId -> token currently shown (to flash on change)

  function render() {
    const s = DQMS.load(), qs = E.queues(s), now = new Date();
    const cur = {};
    const cards = s.doctors.map((d) => {
      const c = E.consultingOf(s, d.id); cur[d.id] = c ? c.token : '';
      const flash = prev && prev[d.id] !== cur[d.id] && c ? ' flash' : '';
      const cls = c ? '' : ' idle';
      return `<div class="sv${cls}${flash}${d.available ? '' : ' off'}"><div class="dept">${E.deptName(d.dept).toUpperCase()}</div>
        <div><div class="token">${c ? h(c.token) : d.available ? 'Next patient soon' : 'Not available'}</div><div class="doc">${h(d.name)} <small>· ${h(d.room)}</small></div></div>
        <div class="meta"><span>${qs.get(d.id).length} waiting</span><span>Est. ~${E.estWait(s, d.id)} min</span></div></div>`;
    }).join('');
    prev = cur;

    const lanes = s.doctors.map((d) => {
      const q = qs.get(d.id), show = q.slice(0, 5);
      return `<div class="ln"><div class="ln-h"><b>${E.deptName(d.dept)} · ${h(d.room)}</b><span>~${E.estWait(s, d.id)} min wait</span></div>
        <div class="chips">${show.map((p) => `<span class="chip ${p.priority === 1 ? 'p1' : ''}">${h(p.token)}</span>`).join('') || '<span class="none">No one waiting</span>'}
        ${q.length > 5 ? `<span class="chip more">+${q.length - 5} more</span>` : ''}</div></div>`;
    }).join('');

    board.innerHTML = `
      <header class="d-head"><div class="d-brand">${LOGO}<div><h1>${h(s.camp)}</h1><p>Digital Queue Management System</p></div></div>
        <div class="d-right"><div class="d-time">${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        <div class="d-date">${now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div></div></header>
      <main class="d-main">
        <section class="panel"><h2>NOW SERVING</h2><div class="cards">${cards}</div></section>
        <section class="panel next"><h2>NEXT IN QUEUE</h2><div class="lanes">${lanes}</div></section>
      </main>
      <footer class="d-foot"><span class="legend"><i></i>Red tokens: emergency &amp; senior citizens are called first</span>
        <span>Estimated wait = patients waiting × ${s.avgMinutes} min average consultation</span></footer>
      <div class="d-ctrl"><button id="fs">Fullscreen</button><a href="index.html">Exit</a></div>`;
    document.getElementById('fs').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
    };
  }

  render();
  UI.live(render);
  setInterval(render, 15000);            // keeps the clock and minute estimates fresh
})();
