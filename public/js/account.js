const root = $('#account-root');
const STATUS = { new: ['Нове', ''], processing: ['В обробці', ''], shipped: ['Відправлено', ''], done: ['Виконано', 'done'], cancelled: ['Скасовано', 'cancel'] };

async function init() {
  if (!getToken()) return location.replace('/login.html?next=/account.html');
  try {
    const [user, orders] = await Promise.all([api('/api/me'), api('/api/orders')]);
    localStorage.setItem('user', JSON.stringify(user));
    root.innerHTML = `
      <h1>Мій акаунт</h1>
      <div class="account">
        <form class="panel" id="profile">
          <h2>Профіль</h2>
          <div id="msg"></div>
          <label class="field"><span>Email</span><input value="${esc(user.email)}" readonly></label>
          <label class="field"><span>Ім’я</span><input name="first_name" value="${esc(user.first_name)}" required></label>
          <label class="field"><span>Прізвище</span><input name="last_name" value="${esc(user.last_name)}" required></label>
          <label class="field"><span>Телефон</span><input name="phone" type="tel" value="${esc(user.phone || '')}"></label>
          <button class="btn btn-block">Зберегти зміни</button>
          <p style="text-align:center;margin:14px 0 0"><button type="button" class="link-btn" id="logout">Вийти з акаунта</button></p>
        </form>
        <section class="panel" id="orders">
          <h2>Мої замовлення</h2>
          ${orders.length ? orders.map(orderHtml).join('') : `
            <p class="muted">Замовлень ще немає.</p><a class="btn" href="/">Перейти до каталогу</a>`}
        </section>
      </div>`;
    $('#logout').onclick = logout;
    if (location.hash === '#orders') $('#orders').scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('#profile').addEventListener('submit', async e => {
      e.preventDefault();
      try {
        const u = await api('/api/me', { method: 'PUT', body: Object.fromEntries(new FormData(e.target)) });
        localStorage.setItem('user', JSON.stringify(u));
        $('#msg').innerHTML = '<div class="alert alert-ok">Зміни збережено</div>';
      } catch (err) {
        $('#msg').innerHTML = `<div class="alert alert-err">${esc(err.message)}</div>`;
      }
    });
  } catch (e) {
    if (!getToken()) return location.replace('/login.html?next=/account.html');
    root.innerHTML = `<div class="panel alert alert-err">${esc(e.message)}</div>`;
  }
}

const FLOW = [['new', 'Прийнято'], ['processing', 'В обробці'], ['shipped', 'Відправлено'], ['done', 'Отримано']];

function trackerHtml(status) {
  if (status === 'cancelled') return '';
  const cur = Math.max(0, FLOW.findIndex(([k]) => k === status));
  return `<ol class="track" aria-label="Відстеження замовлення">${FLOW.map(([, label], i) =>
    `<li class="${i < cur ? 'done' : i === cur ? 'current' : ''}">${label}</li>`).join('')}</ol>`;
}

function orderHtml(o) {
  const [label, cls] = STATUS[o.status] || [o.status, ''];
  const date = new Date(o.created_at).toLocaleString('uk-UA', { dateStyle: 'long', timeStyle: 'short' });
  return `<article class="order">
    <div class="order-head"><strong>Замовлення №${o.id}</strong><span class="tag ${cls}">${esc(label)}</span></div>
    <div class="muted">${date}</div>
    ${trackerHtml(o.status)}
    <ul>${o.items.map(i => `<li>${esc(i.name)} × ${i.quantity} — ${fmt(i.unit_price * i.quantity)}</li>`).join('')}</ul>
    <div class="muted">Доставка: ${esc(o.delivery_address)}</div>
    <strong>Разом: ${fmt(o.total)}</strong>
  </article>`;
}
init();