/* Сторінка кошика: список товарів, синхронізація з базою, оформлення замовлення */

const root = $('#cart-root');
let notices = [];                 // повідомлення про зміни цін і залишків
let formError = '';               // помилка форми оформлення
const draft = { phone: '', city: '', method: 'branch', point: '', street: '' };  // щоб не губити вибране при оновленні

/* Міста та кількість відділень (демонстраційні дані).
   Для реальних відділень потрібне підключення API «Нової пошти». */
const CITIES = [
  ['Київ', 40], ['Харків', 30], ['Одеса', 30], ['Дніпро', 30], ['Львів', 30],
  ['Запоріжжя', 20], ['Кривий Ріг', 15], ['Миколаїв', 15], ['Вінниця', 15], ['Полтава', 15],
  ['Чернігів', 12], ['Черкаси', 12], ['Суми', 12], ['Житомир', 12], ['Хмельницький', 12],
  ['Рівне', 12], ['Івано-Франківськ', 12], ['Тернопіль', 12], ['Луцьк', 10], ['Ужгород', 10],
  ['Чернівці', 12], ['Кропивницький', 12], ['Біла Церква', 10], ['Кременчук', 10],
].map(([name, branches]) => ({ name, branches })).sort((a, b) => a.name.localeCompare(b.name, 'uk'));

const METHODS = [
  ['branch', 'Відділення Нової пошти'],
  ['postomat', 'Поштомат Нової пошти'],
  ['courier', 'Кур’єр за адресою'],
];

const TRASH = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';

/* Звіряємо кошик з актуальними цінами й залишками на сервері */
async function syncCart() {
  const cart = getCart();
  if (!cart.length) return;
  try {
    const byId = Object.fromEntries((await api('/api/products')).map(p => [p.id, p]));
    const next = [];
    for (const i of cart) {
      const p = byId[i.id];
      if (!p || p.stock_quantity < 1) {
        notices.push(`«${i.name}» закінчився, тому ми прибрали його з кошика.`);
        continue;
      }
      const price = Number(p.price);
      const stock = Number(p.stock_quantity);
      let quantity = i.quantity;
      if (price !== i.price) notices.push(`Ціну «${p.name}» змінено: було ${fmt(i.price)}, тепер ${fmt(price)}.`);
      if (quantity > stock) {
        quantity = stock;
        notices.push(`Кількість «${p.name}» зменшено до ${stock} шт. — стільки зараз є в наявності.`);
      }
      next.push({ ...i, name: p.name, price, stock, quantity, category_id: p.category_id });
    }
    saveCart(next);
  } catch {
    /* немає зв'язку з сервером — лишаємо кошик як є */
  }
}

/* ---------- Відображення ---------- */
function itemHtml(i) {
  return `
    <div class="cart-item">
      <div class="cart-ico ${catClass(i.category_id)}">${icon(i.category_id)}</div>
      <div class="cart-info">
        <a href="/product.html?id=${i.id}">${esc(i.name)}</a>
        <div class="muted">${fmt(i.price)} за шт.</div>
        ${i.quantity >= i.stock ? `<div class="cart-limit">Максимум: ${i.stock} шт.</div>` : ''}
      </div>
      <div class="qty">
        <button data-dec="${i.id}" aria-label="Менше">−</button>
        <span>${i.quantity}</span>
        <button data-inc="${i.id}" aria-label="Більше">+</button>
      </div>
      <strong class="cart-line">${fmt(i.price * i.quantity)}</strong>
      <button class="cart-remove" data-remove="${i.id}" aria-label="Видалити «${esc(i.name)}»">${TRASH}</button>
    </div>`;
}

/* Друге поле доставки залежить від міста й способу: відділення, поштомат або вулиця */
function pointHtml() {
  const city = CITIES.find(c => c.name === draft.city);
  if (!city) {
    return `<label class="field"><span>Відділення або поштомат</span>
      <select disabled><option>Спочатку оберіть місто</option></select></label>`;
  }
  if (draft.method === 'courier') {
    return `<label class="field"><span>Вулиця, будинок, квартира</span>
      <input name="street" required maxlength="100" placeholder="вул. Хрещатик, 1, кв. 5" value="${esc(draft.street)}"></label>`;
  }
  const post = draft.method === 'postomat';
  const count = post ? city.branches * 2 : city.branches;
  const label = post ? 'Поштомат' : 'Відділення';
  const options = Array.from({ length: count }, (_, i) =>
    `<option value="${i + 1}"${String(i + 1) === draft.point ? ' selected' : ''}>${label} №${i + 1}</option>`).join('');
  return `<label class="field"><span>${label} Нової пошти</span>
    <select name="point" required><option value="">Оберіть ${post ? 'поштомат' : 'відділення'}</option>${options}</select></label>`;
}

function checkoutHtml(user) {
  if (!user) {
    return `
      <p class="muted">Щоб оформити замовлення, увійдіть в акаунт або створіть новий. Кошик збережеться.</p>
      <a class="btn btn-block" href="/login.html?next=/cart.html">Увійти або зареєструватися</a>`;
  }
  const phone = draft.phone || user.phone || '';
  return `
    <form id="order-form" novalidate>
      <h3>Дані отримувача</h3>
      <p class="muted cart-recipient">${esc(user.first_name)} ${esc(user.last_name)}</p>
      <label class="field"><span>Телефон</span>
        <input name="phone" type="tel" required maxlength="20" placeholder="+380…" autocomplete="tel" value="${esc(phone)}"></label>
      <h3 class="cart-subtitle">Доставка</h3>
      <label class="field"><span>Місто</span>
        <select name="city" required>
          <option value="">Оберіть місто</option>
          ${CITIES.map(c => `<option value="${esc(c.name)}"${c.name === draft.city ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select></label>
      <label class="field"><span>Спосіб доставки</span>
        <select name="method">
          ${METHODS.map(([k, l]) => `<option value="${k}"${k === draft.method ? ' selected' : ''}>${l}</option>`).join('')}
        </select></label>
      <div id="point-box">${pointHtml()}</div>
      <div class="pay-option"><span class="pay-dot"></span><div><strong>Оплата при отриманні</strong>
        <div class="muted">Готівкою або карткою у відділенні</div></div></div>
      <div id="msg">${formError ? `<div class="alert alert-err">${esc(formError)}</div>` : ''}</div>
      <button class="btn btn-block" id="order-btn">Підтвердити замовлення</button>
    </form>`;
}

function render() {
  const cart = getCart();
  const noticeHtml = notices.length
    ? `<div class="alert alert-warn" role="status">${notices.map(n => `<div>${esc(n)}</div>`).join('')}</div>` : '';

  if (!cart.length) {
    root.innerHTML = `${noticeHtml}
      <div class="panel empty"><div class="big">${ico('cart')}</div><h2>Кошик порожній</h2>
        <p class="muted">Додайте товари з каталогу — вони з’являться тут.</p>
        <a class="btn" href="/">Перейти до каталогу</a></div>`;
    return;
  }

  const count = cart.reduce((s, i) => s + i.quantity, 0);
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  root.innerHTML = `${noticeHtml}
    <div class="cart-layout">
      <section class="panel">
        <div class="cart-list-head">
          <span>Товарів у кошику: ${count}</span>
          <button class="link-btn" data-clear>Очистити кошик</button>
        </div>
        ${cart.map(itemHtml).join('')}
      </section>
      <aside class="panel sum">
        <h2>Разом</h2>
        <div class="sum-row"><span>Товарів: ${count}</span><span>${fmt(total)}</span></div>
        <div class="sum-row muted"><span>Доставка</span><span>За тарифами перевізника</span></div>
        <div class="sum-total sum-row"><span>До сплати</span><span>${fmt(total)}</span></div>
        ${checkoutHtml(getUser())}
      </aside>
    </div>`;
}

/* ---------- Дії ---------- */
root.addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) return;
  let cart = getCart();
  const byId = id => cart.find(i => i.id === Number(id));
  let item;

  if (t.dataset.inc && (item = byId(t.dataset.inc))) {
    if (item.quantity < item.stock) item.quantity++;
    else toast(`Більше немає в наявності (максимум ${item.stock} шт.)`);
  } else if (t.dataset.dec && (item = byId(t.dataset.dec))) {
    item.quantity = Math.max(1, item.quantity - 1);
  } else if (t.dataset.remove) {
    cart = cart.filter(i => i.id !== Number(t.dataset.remove));
  } else if ('clear' in t.dataset) {
    if (!confirm('Видалити всі товари з кошика?')) return;
    cart = [];
  } else return;

  notices = [];
  saveCart(cart);
  render();
});

root.addEventListener('input', e => {
  if (e.target.name in draft) draft[e.target.name] = e.target.value;
  if (formError && e.target.closest('#order-form')) {   // користувач виправляє — ховаємо стару помилку
    formError = '';
    $('#msg').innerHTML = '';
  }
});

// при зміні міста чи способу доставки оновлюємо тільки поле відділення
root.addEventListener('change', e => {
  if (e.target.name !== 'city' && e.target.name !== 'method') return;
  draft.point = '';
  $('#point-box').innerHTML = pointHtml();
});

root.addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  const btn = $('#order-btn');
  const phone = form.phone.value.trim();
  const city = form.city.value;
  const method = form.method.value;
  const point = form.elements.point?.value || '';
  const street = form.elements.street?.value.trim() || '';

  if (!phone || !city || (method === 'courier' ? !street : !point)) {
    formError = 'Заповніть телефон і оберіть місто та спосіб доставки';
    return render();
  }
  formError = '';
  btn.disabled = true;
  btn.textContent = 'Оформлюємо…';

  try {
    const user = getUser();
    // якщо в профілі ще немає телефону — зберігаємо його
    if (!user.phone) {
      try {
        const u = await api('/api/me', { method: 'PUT', body: { first_name: user.first_name, last_name: user.last_name, phone } });
        localStorage.setItem('user', JSON.stringify(u));
      } catch { /* не критично */ }
    }
    const where = method === 'courier'
      ? `${city}, ${street} (кур’єр)`
      : `${city}, ${method === 'postomat' ? 'поштомат' : 'відділення'} Нової пошти №${point}`;
    const fullAddress = `${where} (тел. ${phone})`;
    const order = await api('/api/orders', {
      method: 'POST',
      body: { address: fullAddress, items: getCart().map(i => ({ id: i.id, quantity: i.quantity })) },
    });
    saveCart([]);
    notices = [];
    root.innerHTML = `
      <div class="panel success">
        <div class="big">${ico('check')}</div>
        <h2>Замовлення №${order.id} оформлено</h2>
        <p>Сума до сплати при отриманні: <strong>${fmt(order.total)}</strong></p>
        <p class="muted">Доставка: ${esc(fullAddress)}</p>
        <div class="success-actions">
          <a class="btn" href="/account.html">Мої замовлення</a>
          <a class="btn btn-ghost" href="/">Продовжити покупки</a>
        </div>
      </div>`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    formError = getToken() ? err.message : 'Сесія завершилась. Увійдіть в акаунт ще раз.';
    notices = [];
    await syncCart();           // можливо, змінилися залишки
    render();
  }
});

(async () => {
  await syncCart();
  render();
})();