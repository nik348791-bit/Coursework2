function getCart() {
  try {
    return JSON.parse(localStorage.getItem('cart')) || [];
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartCount();
}

function addToCart(product, qty = 1) {
  if (!product) return;
  const cart = getCart();
  const item = cart.find(i => i.id === product.id);
  const addQty = Math.max(1, Number(qty) || 1);

  if (item) {
    const maxStock = item.stock ?? product.stock_quantity ?? Infinity;
    item.quantity = Math.min(maxStock, item.quantity + addQty);
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      quantity: addQty,
      stock: product.stock_quantity,
      category_id: product.category_id,
    });
  }
  saveCart(cart);
}

function updateCartCount() {
  const el = document.getElementById('cart-count');
  if (el) el.textContent = getCart().reduce((sum, i) => sum + i.quantity, 0);
}

document.addEventListener('DOMContentLoaded', updateCartCount);