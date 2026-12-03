const next = new URLSearchParams(location.search).get('next');
const dest = next && next.startsWith('/') && !next.startsWith('//') ? next : '/account.html';
if (getToken()) location.replace(dest);

const forms = { login: $('#login-form'), register: $('#register-form') };
function show(which) {
  for (const k in forms) {
    forms[k].hidden = k !== which;
    $('#tab-' + k).classList.toggle('active', k === which);
  }
  $('#msg').innerHTML = '';
}
$('#tab-login').onclick = () => show('login');
$('#tab-register').onclick = () => show('register');
if (new URLSearchParams(location.search).get('tab') === 'register') show('register');

for (const [kind, form] of Object.entries(forms)) {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button');
    btn.disabled = true;
    try {
      const data = await api('/api/' + kind, { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      setAuth(data.token, data.user);
      location.href = dest;
    } catch (err) {
      $('#msg').innerHTML = `<div class="alert alert-err">${esc(err.message)}</div>`;
      btn.disabled = false;
    }
  });
}