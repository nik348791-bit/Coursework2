const ELECTRONICS_CATEGORIES = [
  { id: 1, name: 'Енергонезалежність', ico: '🔋' },
  { id: 2, name: 'Ноутбуки та комп’ютери', ico: '💻' },
  { id: 3, name: 'Смартфони, ТВ і електроніка', ico: '📱' },
  { id: 4, name: 'Товари для геймерів', ico: '🎮' },
  { id: 5, name: 'Побутова техніка', ico: '🧺' },
  { id: 6, name: 'Інструменти та обладнання', ico: '🛠️' },
];

function renderSiteHeader() {
  if (document.querySelector('.site-header')) return;

  const cartCount = getCart().reduce((sum, i) => sum + i.quantity, 0);
  const currentQ = new URLSearchParams(location.search).get('q') || '';

  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `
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
          <span class="logo-sub">На розпродаж</span>
        </div>
      </a>

      <div class="catalog-wrap">
        <button class="catalog-btn" id="catalog-toggle" type="button" aria-expanded="false" aria-controls="catalog-menu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
            <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
            <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
            <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
          </svg>
          <span>Каталог</span>
        </button>

        <nav class="catalog-menu" id="catalog-menu" aria-label="Каталог електроніки" hidden>
          ${ELECTRONICS_CATEGORIES.map(cat => `
            <a href="/?category=${cat.id}" class="cat-item" data-cat-id="${cat.id}">
              <span class="cat-emoji" aria-hidden="true">${cat.ico}</span>
              <span>${cat.name}</span>
            </a>
          `).join('')}
        </nav>
      </div>

      <form class="search" role="search" action="/">
        <span class="search-ico" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <circle cx="11" cy="11" r="7"></circle>
            <line x1="20" y1="20" x2="16.2" y2="16.2"></line>
          </svg>
        </span>
        <input type="search" name="q" value="${currentQ.replace(/"/g, '&quot;')}" placeholder="Я шукаю..." aria-label="Пошук товарів">
        <button type="button" class="mic-btn" aria-label="Голосовий пошук">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <rect x="9" y="2" width="6" height="11" rx="3"></rect>
            <path d="M5 10a7 7 0 0 0 14 0"></path>
            <line x1="12" y1="17" x2="12" y2="21"></line>
            <line x1="8" y1="21" x2="16" y2="21"></line>
          </svg>
        </button>
        <button type="submit" class="search-submit">Знайти</button>
      </form>

      <div class="actions">
        <a href="/account.html" class="header-ico-btn" aria-label="Акаунт і замовлення">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
            <rect x="4" y="3" width="16" height="18" rx="2.5"></rect>
            <line x1="8" y1="8" x2="8.01" y2="8"></line>
            <line x1="11" y1="8" x2="16" y2="8"></line>
            <line x1="8" y1="12" x2="8.01" y2="12"></line>
            <line x1="11" y1="12" x2="16" y2="12"></line>
            <line x1="8" y1="16" x2="8.01" y2="16"></line>
            <line x1="11" y1="16" x2="16" y2="16"></line>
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
  `;

  document.body.prepend(header);

  const toggleBtn = header.querySelector('#catalog-toggle');
  const menu = header.querySelector('#catalog-menu');

  const setOpen = open => {
    menu.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
  };

  toggleBtn.addEventListener('click', e => {
    e.stopPropagation();
    setOpen(menu.hidden);
  });

  document.addEventListener('click', e => {
    if (!menu.hidden && !e.target.closest('.catalog-wrap')) setOpen(false);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      toggleBtn.focus();
    }
  });

  // Якщо користувач вже на головній з каталогом — фільтруємо без перезавантаження
  menu.addEventListener('click', e => {
    const link = e.target.closest('[data-cat-id]');
    if (!link || typeof loadProducts !== 'function' || typeof state === 'undefined') return;
    e.preventDefault();
    state.category = link.dataset.catId;
    state.q = '';
    const searchInput = header.querySelector('.search input');
    if (searchInput) searchInput.value = '';
    history.replaceState(null, '', `/?category=${state.category}`);
    if (typeof renderCategories === 'function') renderCategories();
    if (typeof renderBanner === 'function') renderBanner();
    loadProducts();
    setOpen(false);
  });
}

document.addEventListener('DOMContentLoaded', renderSiteHeader);