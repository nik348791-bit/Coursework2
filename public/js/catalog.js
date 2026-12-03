const SLIDES = [
  { cat: 1, cls: 's1', title: 'Смартфони на будь-який бюджет', text: 'Від Redmi до iPhone — порівнюйте характеристики й обирайте.' },
  { cat: 2, cls: 's2', title: 'Ноутбуки для роботи та навчання', text: 'Легкі моделі для щоденних завдань.' },
  { cat: 3, cls: 's3', title: 'Навушники з шумопоглинанням', text: 'Бездротові моделі Sony та Apple.' },
];

const params = new URLSearchParams(location.search);
const state = { category: params.get('category') || '', q: params.get('q') || '', sort: 'default' };
let categories = [];
let productsById = {};

async function init() {
  try {
    categories = await api('/api/categories');
  } catch (e) {
    $('#products').innerHTML = `<div class="empty"><p class="alert alert-err">${esc(e.message)}</p></div>`;
    return;
  }
  renderCategories();
  renderBanner();
  loadProducts();
}

/* ---------- Категорії ---------- */
function renderCategories() {
  const items = [{ id: '', name: 'Усі товари', ico: ico('bag') }, ...categories.map(c => ({ ...c, ico: icon(c.id) }))];
  $('#categories').innerHTML = items.map(c => `
    <button class="cat-link${String(c.id) === state.category ? ' active' : ''}" data-id="${c.id}">
      <span class="ico">${c.ico}</span>${esc(c.name)}
    </button>`).join('');
}

$('#categories').addEventListener('click', e => {
  const btn = e.target.closest('.cat-link');
  if (!btn) return;
  state.category = btn.dataset.id;
  state.q = '';
  $('.search input').value = '';
  history.replaceState(null, '', state.category ? `/?category=${state.category}` : '/');
  renderCategories();
  renderBanner();
  loadProducts();
});

/* ---------- Банер ---------- */
function renderBanner() {
  const el = $('#banner');
  if (state.q || state.category) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `
    <div class="banner-track">${SLIDES.map(s => `
      <a class="slide ${s.cls}" href="/?category=${s.cat}">
        <div><h2>${s.title}</h2><p>${s.text}</p><span class="btn">Дивитися</span></div>
        <span class="slide-ico" aria-hidden="true">${icon(s.cat)}</span>
      </a>`).join('')}</div>
    <button class="banner-arrow prev" aria-label="Попередній слайд">‹</button>
    <button class="banner-arrow next" aria-label="Наступний слайд">›</button>
    <div class="dots">${SLIDES.map((_, i) => `<button aria-label="Слайд ${i + 1}"></button>`).join('')}</div>`;

  const track = $('.banner-track', el);
  const dots = [...el.querySelectorAll('.dots button')];
  let i = 0, timer;
  const go = n => {
    i = (n + SLIDES.length) % SLIDES.length;
    track.style.transform = `translateX(-${i * 100}%)`;
    dots.forEach((d, k) => d.classList.toggle('active', k === i));
  };
  const play = () => {
    clearInterval(timer);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => go(i + 1), 5000);
  };
  $('.prev', el).onclick = () => { go(i - 1); play(); };
  $('.next', el).onclick = () => { go(i + 1); play(); };
  dots.forEach((d, k) => d.onclick = () => { go(k); play(); });
  el.onmouseenter = () => clearInterval(timer);
  el.onmouseleave = play;
  go(0);
  play();
}

/* ---------- Товари ---------- */
function listTitle() {
  if (state.q) return `Результати за запитом «${state.q}»`;
  const c = categories.find(c => String(c.id) === state.category);
  return c ? c.name : 'Усі товари';
}

async function loadProducts() {
  const qs = new URLSearchParams({ sort: state.sort });
  if (state.category) qs.set('category', state.category);
  if (state.q) qs.set('q', state.q);
  $('#list-title').textContent = listTitle();
  const root = $('#products');
  try {
    const products = await api('/api/products?' + qs);
    productsById = Object.fromEntries(products.map(p => [p.id, p]));
    $('#result-info').textContent = `Товарів: ${products.length}`;
    root.innerHTML = products.length ? products.map(card).join('') : `
      <div class="empty"><div class="big">${ico('search')}</div>
        <h2>Нічого не знайдено</h2>
        <p class="muted">Перевірте запит або перегляньте весь каталог.</p>
        <a class="btn" href="/">Показати всі товари</a></div>`;
  } catch (e) {
    root.innerHTML = `<div class="empty"><p class="alert alert-err">${esc(e.message)}</p></div>`;
  }
}

/* Зірки та кількість відгуків на картці */
function ratingHtml(p) {
  const count = Number(p.reviews_count) || 0;
  const avg = Number(p.rating) || 0;
  const full = Math.round(avg);
  const word = { one: 'відгук', few: 'відгуки' }[new Intl.PluralRules('uk-UA').select(count)] || 'відгуків';
  const label = count ? `Оцінка ${avg.toLocaleString('uk-UA', { maximumFractionDigits: 1 })} з 5` : 'Ще немає оцінок';
  return `
    <a class="card-rating" href="/product.html?id=${p.id}#reviews" title="${label}">
      <span class="stars" role="img" aria-label="${label}">${'★'.repeat(full)}<span class="stars-off">${'★'.repeat(5 - full)}</span></span>
      <span>${count ? `${avg.toLocaleString('uk-UA', { maximumFractionDigits: 1 })} · ` : ''}${count} ${word}</span>
    </a>`;
}

function card(p) {
  const href = `/product.html?id=${p.id}`;
  const inStock = p.stock_quantity > 0;
  return `
    <article class="card">
      <a class="card-media ${catClass(p.category_id)}" href="${href}" aria-label="${esc(p.name)}">${icon(p.category_id)}</a>
      <div class="card-body">
        <a class="card-title" href="${href}">${esc(p.name)}</a>
        <span class="brand">${esc(p.brand)}</span>
        ${ratingHtml(p)}
        <div class="card-foot">
          <div>
            <strong class="price">${fmt(p.price)}</strong>
            ${inStock ? '<span class="stock">В наявності</span>' : '<span class="stock-out">Немає в наявності</span>'}
          </div>
          ${inStock ? `<button class="cart-btn" data-add="${p.id}" aria-label="Додати «${esc(p.name)}» до кошика">${ico('cart')}</button>` : ''}
        </div>
      </div>
    </article>`;
}

$('#sort').addEventListener('change', e => { state.sort = e.target.value; loadProducts(); });
$('#products').addEventListener('click', e => {
  const btn = e.target.closest('[data-add]');
  if (btn) addToCart(productsById[btn.dataset.add]);
});

init();