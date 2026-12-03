const root = $('#product-root');
const id = new URLSearchParams(location.search).get('id');
const reviewsUrl = `/api/products/${encodeURIComponent(id)}/reviews`;

const stars = n =>
  `<span class="stars" role="img" aria-label="Оцінка ${n} з 5">${'★'.repeat(n)}<span class="stars-off">${'★'.repeat(5 - n)}</span></span>`;

async function init() {
  try {
    const p = await api('/api/products/' + encodeURIComponent(id));
    document.title = `${p.name} — FoxTech`;
    const inStock = p.stock_quantity > 0;
    let qty = 1;
    const specs = Object.entries(p.specs || {});

    root.innerHTML = `
      <nav class="crumbs"><a href="/">Каталог</a> / ${esc(p.category)} / ${esc(p.name)}</nav>
      <div class="product">
        <div class="product-media ${catClass(p.category_id)}">${icon(p.category_id)}</div>
        <div class="product-info">
          <span class="brand">${esc(p.brand)}</span>
          <h1>${esc(p.name)}</h1>
          <a class="rating-link" id="rating-link" href="#reviews">Відгуки</a>
          <p>${esc(p.description)}</p>
          <strong class="price">${fmt(p.price)}</strong>
          <p class="${inStock ? 'status-ok' : 'status-out'}">${inStock ? `В наявності: ${p.stock_quantity} шт.` : 'Немає в наявності'}</p>
          ${inStock ? `<div class="buy">
            <div class="qty"><button id="minus" aria-label="Менше">−</button><span id="qty">1</span><button id="plus" aria-label="Більше">+</button></div>
            <button class="btn" id="add">У кошик</button></div>` : ''}
        </div>
      </div>
      <div class="product-more">
        <section class="panel" id="specs">
          <h2>Характеристики</h2>
          ${specs.length ? `<table class="specs">${specs.map(([k, v]) =>
            `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`
            : '<p class="muted">Характеристики скоро з’являться.</p>'}
        </section>
        <section class="panel" id="reviews">
          <h2>Відгуки</h2>
          <div id="reviews-box"><p class="muted">Завантажуємо відгуки…</p></div>
        </section>
      </div>`;

    if (inStock) {
      const show = () => { $('#qty').textContent = qty; };
      $('#minus').onclick = () => { qty = Math.max(1, qty - 1); show(); };
      $('#plus').onclick = () => { qty = Math.min(p.stock_quantity, qty + 1); show(); };
      $('#add').onclick = () => addToCart(p, qty);
    }

    await loadReviews();
    if (location.hash === '#reviews') $('#reviews').scrollIntoView();
  } catch (e) {
    root.innerHTML = `<div class="panel empty"><div class="big">${ico('alert')}</div><h2>${esc(e.message)}</h2>
      <a class="btn" href="/">Повернутися до каталогу</a></div>`;
  }
}

async function loadReviews() {
  try {
    renderReviews(await api(reviewsUrl));
  } catch (e) {
    $('#reviews-box').innerHTML = `<div class="alert alert-err">${esc(e.message)}</div>`;
  }
}

function reviewHtml(r) {
  const date = new Date(r.created_at).toLocaleDateString('uk-UA', { dateStyle: 'long' });
  return `<article class="review">
    <div class="review-head"><strong>${esc(r.author)}</strong><span class="review-date">${date}</span></div>
    ${stars(r.rating)}
    <p>${esc(r.comment)}</p>
  </article>`;
}

function reviewFormHtml(mine) {
  return `
    <form id="review-form" class="review-form">
      <h3>${mine ? 'Змінити ваш відгук' : 'Залишити відгук'}</h3>
      <fieldset class="star-pick"><legend>Ваша оцінка</legend><div>
        ${[5, 4, 3, 2, 1].map(n => `
          <input type="radio" name="rating" id="star${n}" value="${n}" required${mine?.rating === n ? ' checked' : ''}>
          <label for="star${n}" title="${n} з 5"><span aria-hidden="true">★</span><span class="sr-only">${n} з 5</span></label>`).join('')}
      </div></fieldset>
      <label class="field"><span>Текст відгуку</span>
        <textarea name="comment" rows="4" maxlength="1000" required placeholder="Що сподобалося, а що ні?">${esc(mine?.comment)}</textarea></label>
      <div id="review-msg"></div>
      <button class="btn">${mine ? 'Зберегти зміни' : 'Надіслати відгук'}</button>
    </form>`;
}

const loginUrl = () => '/login.html?next=' + encodeURIComponent(`/product.html?id=${id}#reviews`);

function renderReviews(list) {
  const avg = list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0;
  const avgText = avg.toLocaleString('uk-UA', { maximumFractionDigits: 1 });
  $('#rating-link').innerHTML = list.length
    ? `${stars(Math.round(avg))} ${avgText} · Відгуків: ${list.length}`
    : `${stars(0)} Відгуків: 0`;

  const user = getToken() ? getUser() : null;
  const mine = user && list.find(r => r.customer_id === user.id);

  $('#reviews-box').innerHTML = `
    <div class="review-summary">
      <strong>${list.length ? avgText : '—'}</strong>
      <div>${stars(Math.round(avg))}<div class="muted">Відгуків: ${list.length}</div></div>
    </div>
    ${list.length ? list.map(reviewHtml).join('') : '<p class="muted">Відгуків ще немає. Будьте першим!</p>'}
    ${user ? reviewFormHtml(mine) : `<p class="review-login"><a class="btn btn-ghost" href="${loginUrl()}">Увійдіть, щоб залишити відгук</a></p>`}`;

  $('#review-form')?.addEventListener('submit', sendReview);
}

async function sendReview(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('button');
  btn.disabled = true;
  try {
    await api(reviewsUrl, { method: 'POST', body: Object.fromEntries(new FormData(form)) });
    toast('Відгук збережено');
    await loadReviews();
  } catch (err) {
    $('#review-msg').innerHTML = getToken()
      ? `<div class="alert alert-err">${esc(err.message)}</div>`
      : `<div class="alert alert-err">Сесія завершилась. <a href="${loginUrl()}">Увійдіть ще раз</a></div>`;
    btn.disabled = false;
  }
}

init();