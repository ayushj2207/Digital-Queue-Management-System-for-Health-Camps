/* Login page: demo credentials -> redirect to the role's permitted page. */
(function () {
  'use strict';
  const { $, h, LOGO } = UI;
  $('#brand').innerHTML = `${LOGO}<div><b>DQMS</b><span>Health Camp Queue</span></div>`;

  // one row per role (all six doctor accounts share the password)
  const rows = [Auth.DEMO_USERS[0], Auth.DEMO_USERS[1], Auth.DEMO_USERS[2]];
  $('#creds').innerHTML = `<thead><tr><th>Role</th><th>Username</th><th>Password</th></tr></thead><tbody>
    ${rows.map((u) => `<tr data-u="${h(u.username)}" data-p="${h(u.password)}" style="cursor:pointer"><td><b>${Auth.ROLE_LABEL[u.role]}</b></td><td>${h(u.username)}</td><td>${h(u.password)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td colspan="3" class="muted" style="padding:10px 14px">Other doctors: dr.rohan, dr.anil, dr.sneha, dr.farhan, dr.priya (same password).</td></tr></tfoot>`;
  $('#creds').addEventListener('click', (e) => {
    const r = e.target.closest('tr[data-u]'); if (!r) return;
    $('#u').value = r.dataset.u; $('#p').value = r.dataset.p; $('#err').textContent = '';
  });

  $('#loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const s = Auth.login($('#u').value, $('#p').value);
    if (!s) { $('#err').textContent = 'Incorrect username or password.'; $('#p').value = ''; return; }
    const next = new URLSearchParams(location.search).get('next');
    location.replace(Auth.safeNext(next, s));
  });
})();
