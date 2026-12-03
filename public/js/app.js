
const svgIcon = inner =>
  `<svg class="ico-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`;

const PATHS = {
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  laptop: '<rect x="5" y="5" width="14" height="10.5" rx="1.6"/><path d="M2.5 19h19"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6.5" rx="1.6"/><rect x="17" y="14" width="4" height="6.5" rx="1.6"/>',
  watch: '<rect x="7" y="6.5" width="10" height="11" rx="3"/><path d="M9 6.5 10 2.5h4l1 4M9 17.5l1 4h4l1-4M12 10v2.5l1.6 1"/>',
  box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z"/><path d="m3.5 7.5 8.5 4.5 8.5-4.5M12 12v9"/>',
  bag: '<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 7H6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 9.5"/>',
};

const ICONS = { 1: 'phone', 2: 'laptop', 3: 'headphones', 4: 'watch' };  // іконки категорій за id
const ico = name => svgIcon(PATHS[name] || PATHS.box);
const icon = id => ico(ICONS[Number(id)] || 'box');
const catClass = id => 'cat-' + (ICONS[Number(id)] ? Number(id) : 0);
const fmt = n => Number(n || 0).toLocaleString('uk-UA') + ' ₴';
const $ = (s, r = document) => r.querySelector(s);

function esc(text) {
  const d = document.createElement('div');
  d.textContent = text ?? '';
  return d.innerHTML;
}

function getCart() {
  try { return JSON.parse(localStorage.getItem('cart')) || []; } catch { return []; }
}
function saveCart(cart) {
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
}
function addToCart(product, qty = 1) {
  if (!product) return;
  const cart = getCart();
  const stock = Number(product.stock_quantity ?? product.stock ?? 99);
  const addQty = Math.max(1, Number(qty) || 1);
  const item = cart.find(i => i.id === product.id);
  if (item) {
    item.quantity = Math.min(item.quantity + addQty, stock);
    item.stock = stock;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      category_id: product.category_id,
      stock,
      quantity: Math.min(addQty, stock),
    });
  }
  saveCart(cart);
  toast(`«${product.name}» додано до кошика`);
}
function updateCartCount() {
  const el = $('#cart-count');
  if (el) el.textContent = getCart().reduce((s, i) => s + i.quantity, 0);
}

const getToken = () => localStorage.getItem('token');
function getUser() {
  try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
}
function setAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}
function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}
function logout() { clearAuth(); location.href = '/'; }

async function api(url, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) clearAuth();
    throw new Error(data.error || 'Щось пішло не так. Спробуйте ще раз');
  }
  return data;
}

let toastTimer;
function toast(msg) {
  let el = $('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function renderLayout() {
  const user = getUser();
  const q = new URLSearchParams(location.search).get('q') || '';
  const cartCount = getCart().reduce((s, i) => s + i.quantity, 0);

  document.body.insertAdjacentHTML('afterbegin', `
    <header class="site-header">
      <div class="wrap bar">
        <button class="burger-btn" type="button" aria-label="Меню">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
          <span class="dot-indicator"></span>
        </button>

        <a href="/" class="brand-logo">
          <div class="logo-badge">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M4 4L8 9H16L20 4L21 13C21 17.5 17 21 12 21C7 21 3 17.5 3 13L4 4Z" fill="#fff"/>
              <circle cx="9" cy="13" r="1.4" fill="#ff6b1a"/>
              <path d="M13.5 12.5C14.3 11.7 15.7 11.7 16.5 12.5" stroke="#ff6b1a" stroke-width="1.8" stroke-linecap="round"/>
              <path d="M9.5 16.5C10.8 17.8 13.2 17.8 14.5 16.5" stroke="#ff6b1a" stroke-width="1.8" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="logo-text-wrap">
            <span class="logo-title">FOXTECH</span>
          </div>
        </a>

        <div class="catalog-wrap">
          <button type="button" class="catalog-btn" id="catalog-btn" aria-expanded="false" aria-controls="catalog-menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
              <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
              <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
              <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
            </svg>
            <span>Каталог</span>
          </button>
          <nav class="catalog-menu" id="catalog-menu" aria-label="Каталог електроніки" hidden></nav>
        </div>

        <form class="search" action="/" role="search" autocomplete="off">
          <span class="search-ico" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
              <circle cx="11" cy="11" r="7"></circle>
              <line x1="20" y1="20" x2="16.2" y2="16.2"></line>
            </svg>
          </span>
          <input name="q" type="search" placeholder="Я шукаю..." value="${esc(q)}" aria-label="Пошук товарів">
          <button type="button" class="mic-btn" aria-label="Голосовий пошук">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <rect x="9" y="2" width="6" height="11" rx="3"></rect>
              <path d="M5 10a7 7 0 0 0 14 0"></path>
              <line x1="12" y1="17" x2="12" y2="21"></line>
              <line x1="8" y1="21" x2="16" y2="21"></line>
            </svg>
          </button>
          <button type="submit" class="search-submit">Знайти</button>
          <div class="suggest" id="suggest" hidden></div>
        </form>

        <div class="actions">
          <a href="${user ? '/account.html' : '/login.html'}" class="header-ico-btn" aria-label="${user ? esc(user.first_name) : 'Увійти'}">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </a>

          <a href="/cart.html" class="header-ico-btn" aria-label="Кошик">
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="9" cy="20" r="1.5"></circle>
              <circle cx="18" cy="20" r="1.5"></circle>
              <path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 7H6"></path>
            </svg>
            <span class="ico-badge orange" id="cart-count">${cartCount}</span>
          </a>
        </div>
      </div>
    </header>
  `);

  document.body.insertAdjacentHTML('beforeend',
    '<footer class="site-footer"><div class="wrap">© 2026 FoxTech — магазин електроніки</div></footer>');

  updateCartCount();
  initCatalogMenu();
  initSuggest();
  initDrawer();
}

/* Меню «Каталог» */
function initCatalogMenu() {
  const btn = $('#catalog-btn'), menu = $('#catalog-menu');
  let loaded = false;
  const close = () => {
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  };

  btn.addEventListener('click', async () => {
    if (!menu.hidden) return close();
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    if (loaded) return;
    try {
      const cats = await api('/api/categories');
      menu.innerHTML = cats.map(c =>
        `<a href="/?category=${c.id}" class="cat-item"><span class="ico">${icon(c.id)}</span><span>${esc(c.name)}</span></a>`).join('');
      loaded = true;
    } catch (e) {
      menu.innerHTML = `<p>${esc(e.message)}</p>`;
    }
  });

  document.addEventListener('click', e => { if (!e.target.closest('.catalog-wrap')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

/* Підказки під час пошуку */
function initSuggest() {
  const input = $('.search input'), box = $('#suggest');
  let timer, seq = 0;
  const hide = () => { box.hidden = true; };

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) return hide();
    timer = setTimeout(async () => {
      const my = ++seq;
      try {
        const list = (await api('/api/products?q=' + encodeURIComponent(q))).slice(0, 5);
        if (my !== seq) return;
        box.innerHTML = list.length
          ? list.map(p => `<a href="/product.html?id=${p.id}"><span class="ico">${icon(p.category_id)}</span>
              <span>${esc(p.name)}</span><span class="s-price">${fmt(p.price)}</span></a>`).join('')
          : '<p>Нічого не знайдено</p>';
        box.hidden = false;
      } catch { hide(); }
    }, 250);
  });

  document.addEventListener('click', e => { if (!e.target.closest('.search')) hide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
}

const DRAWER_ICONS = {
  close: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>',
  orders: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h.01M11 8h5M8 12h.01M11 12h5M8 16h.01M11 16h5"/></svg>',
  user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  cart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 7H6"/></svg>',
  logout: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
};

const ORDERS_URL = '/account.html#orders';
let drawerCats = null;

function drawerHtml() {
  const user = getUser();
  const cartCount = getCart().reduce((s, i) => s + i.quantity, 0);
  const ordersHref = user ? ORDERS_URL : '/login.html?next=' + encodeURIComponent(ORDERS_URL);

  const account = user ? `
    <div class="drawer-user">
      <span class="avatar">${esc((user.first_name || '?').trim().charAt(0).toUpperCase())}</span>
      <div class="drawer-user-info">
        <strong>${esc(user.first_name)} ${esc(user.last_name)}</strong>
        <span>${esc(user.email)}</span>
      </div>
    </div>` : `
    <div class="drawer-user">
      <span class="avatar avatar-guest">${DRAWER_ICONS.user}</span>
      <div class="drawer-user-info">
        <strong>Ви не авторизовані</strong>
        <span>Увійдіть, щоб бачити свої замовлення</span>
      </div>
    </div>
    <div class="drawer-auth">
      <a class="btn" href="/login.html">Увійти</a>
      <a class="btn btn-ghost" href="/login.html?tab=register">Реєстрація</a>
    </div>`;

  return `
    <div class="drawer-head">
      <a class="brand-logo" href="/" aria-label="На головну"><span class="logo-badge"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 4L8 9H16L20 4L21 13C21 17.5 17 21 12 21C7 21 3 17.5 3 13L4 4Z" fill="#fff"/><circle cx="9" cy="13" r="1.4" fill="#ff6b1a"/><path d="M13.5 12.5C14.3 11.7 15.7 11.7 16.5 12.5" stroke="#ff6b1a" stroke-width="1.8" stroke-linecap="round"/><path d="M9.5 16.5C10.8 17.8 13.2 17.8 14.5 16.5" stroke="#ff6b1a" stroke-width="1.8" stroke-linecap="round"/></svg></span><span class="logo-title">FOXTECH</span></a>
      <button type="button" class="drawer-close" data-drawer-close aria-label="Закрити меню">${DRAWER_ICONS.close}</button>
    </div>
    <div class="drawer-body">
      ${account}
      <a class="btn btn-block drawer-orders" href="${ordersHref}">${DRAWER_ICONS.orders}Мої замовлення</a>
      <p class="drawer-hint">Тут можна відстежити статус кожного замовлення</p>

      <nav class="drawer-links" aria-label="Розділи">
        ${user ? `<a href="/account.html">${DRAWER_ICONS.user}Мій профіль</a>` : ''}
        <a href="/cart.html">${DRAWER_ICONS.cart}Кошик${cartCount ? `<span class="drawer-count">${cartCount}</span>` : ''}</a>
      </nav>

      <div class="drawer-title">Каталог</div>
      <nav class="drawer-links" id="drawer-cats" aria-label="Категорії"></nav>
    </div>
    ${user ? `<div class="drawer-foot"><button type="button" class="drawer-logout" data-logout>${DRAWER_ICONS.logout}Вийти з акаунта</button></div>` : ''}`;
}

async function fillDrawerCategories() {
  const box = $('#drawer-cats');
  if (!box) return;
  try {
    drawerCats = drawerCats || await api('/api/categories');
    box.innerHTML = drawerCats.map(c => `<a href="/?category=${c.id}"><span class="drawer-ico">${icon(c.id)}</span>${esc(c.name)}</a>`).join('');
  } catch {
    box.innerHTML = '<p class="drawer-hint">Не вдалося завантажити категорії</p>';
  }
}

function initDrawer() {
  const burger = $('.burger-btn');
  if (!burger) return;
  document.body.insertAdjacentHTML('beforeend', `
    <div class="drawer-overlay" id="drawer-overlay"></div>
    <aside class="drawer" id="drawer" aria-label="Меню"></aside>`);
  const drawer = $('#drawer'), overlay = $('#drawer-overlay');
  burger.setAttribute('aria-controls', 'drawer');
  burger.setAttribute('aria-expanded', 'false');

  const open = () => {
    drawer.innerHTML = drawerHtml();
    drawer.classList.add('open');
    overlay.classList.add('open');
    document.body.classList.add('no-scroll');
    burger.setAttribute('aria-expanded', 'true');
    $('.drawer-close', drawer).focus();
    fillDrawerCategories();
  };
  const close = () => {
    if (!drawer.classList.contains('open')) return;
    drawer.classList.remove('open');
    overlay.classList.remove('open');
    document.body.classList.remove('no-scroll');
    burger.setAttribute('aria-expanded', 'false');
    burger.focus();
  };

  burger.addEventListener('click', () => (drawer.classList.contains('open') ? close() : open()));
  overlay.addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  drawer.addEventListener('click', e => {
    if (e.target.closest('[data-drawer-close]')) close();
    if (e.target.closest('[data-logout]')) logout();
  });
}

renderLayout();