// Cart Manager - radi bez logina, koristi localStorage

class CartManager {
  constructor() {
    this.storageKey = 'techshop_cart';
  }

  // Dohvati košaricu
  getCart() {
    const cart = localStorage.getItem(this.storageKey);
    return cart ? JSON.parse(cart) : [];
  }

  // Spremi košaricu
  saveCart(cart) {
    localStorage.setItem(this.storageKey, JSON.stringify(cart));
    this.updateCartBadge();
  }

  // Dodaj proizvod u košaricu
  addToCart(product, quantity = 1) {
    const cart = this.getCart();
    const existingItem = cart.find(item => item.id === product.id);

    if (existingItem) {
      existingItem.quantity += quantity;
    } else {
      cart.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image_url: product.image_url,
        quantity: quantity
      });
    }

    this.saveCart(cart);
    return cart;
  }

  // Ukloni proizvod iz košarice
  removeFromCart(productId) {
    let cart = this.getCart();
    cart = cart.filter(item => item.id !== productId);
    this.saveCart(cart);
    return cart;
  }

  // Ažuriraj količinu
  updateQuantity(productId, quantity) {
    const cart = this.getCart();
    const item = cart.find(item => item.id === productId);
    
    if (item) {
      if (quantity <= 0) {
        return this.removeFromCart(productId);
      }
      item.quantity = quantity;
      this.saveCart(cart);
    }
    
    return cart;
  }

  // Ukupan broj proizvoda
  getTotalItems() {
    const cart = this.getCart();
    return cart.reduce((total, item) => total + item.quantity, 0);
  }

  // Ukupna cijena
  getTotalPrice() {
    const cart = this.getCart();
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  }

  // Očisti košaricu
  clearCart() {
    localStorage.removeItem(this.storageKey);
    this.updateCartBadge();
  }

  // Ažuriraj badge broj u navigaciji
  updateCartBadge() {
    const badge = document.getElementById('cartBadge');
    if (badge) {
      const totalItems = this.getTotalItems();
      badge.textContent = totalItems;
      badge.style.display = totalItems > 0 ? 'inline-block' : 'none';
    }
  }
}

// Globalna instanca
const cartManager = new CartManager();

// Inicijaliziraj badge pri učitavanju
document.addEventListener('DOMContentLoaded', () => {
  cartManager.updateCartBadge();
});

// Funkcije za prikaz košarice
function showCart() {
  const cart = cartManager.getCart();
  const modal = document.getElementById('cartModal');
  const modalBody = document.getElementById('cartModalBody');

  if (cart.length === 0) {
    modalBody.innerHTML = '<p style="text-align: center; padding: 2rem;">Košarica je prazna</p>';
  } else {
    modalBody.innerHTML = `
      <div class="cart-items">
        ${cart.map(item => `
          <div class="cart-item">
            <img src="${item.image_url}" alt="${item.name}" class="cart-item-image">
            <div class="cart-item-details">
              <h4>${item.name}</h4>
              <p class="cart-item-price">${item.price.toFixed(2)} €</p>
            </div>
            <div class="cart-item-quantity">
              <button onclick="changeQuantity(${item.id}, -1)">-</button>
              <input type="number" value="${item.quantity}" min="1" 
                     onchange="cartManager.updateQuantity(${item.id}, parseInt(this.value)); showCart();">
              <button onclick="changeQuantity(${item.id}, 1)">+</button>
            </div>
            <button class="btn btn-danger btn-sm" onclick="removeFromCart(${item.id})">
              Ukloni
            </button>
          </div>
        `).join('')}
      </div>
      
      <div class="cart-summary">
        <div class="cart-total">
          <span>Ukupno:</span>
          <span class="cart-total-price">${cartManager.getTotalPrice().toFixed(2)} €</span>
        </div>
        <button class="btn btn-success full-width" onclick="checkout()">
          Naruči (${cartManager.getTotalItems()} proizvoda)
        </button>
      </div>
    `;
  }

  modal.classList.add('active');
}

function closeCart() {
  document.getElementById('cartModal').classList.remove('active');
}

function changeQuantity(productId, change) {
  const cart = cartManager.getCart();
  const item = cart.find(item => item.id === productId);
  if (item) {
    const newQuantity = item.quantity + change;
    if (newQuantity > 0) {
      cartManager.updateQuantity(productId, newQuantity);
      showCart();
    }
  }
}

function removeFromCart(productId) {
  if (confirm('Želite li ukloniti ovaj proizvod iz košarice?')) {
    cartManager.removeFromCart(productId);
    showCart();
  }
}

// Checkout - prikaži oblik za narudžbu
function checkout() {
  const auth = checkAuth();
  const cart = cartManager.getCart();

  if (cart.length === 0) {
    alert('Košarica je prazna');
    return;
  }

  if (!auth) {
    if (confirm('Morate biti prijavljeni za naručivanje. Želite li se prijaviti?')) {
      closeCart();
      window.location.href = 'login.html';
    }
    return;
  }

  // Napravi narudžbe za sve proizvode
  processOrder();
}

async function processOrder() {
  const cart = cartManager.getCart();
  const auth = checkAuth();

  if (!auth) return;

  try {
    // Napravi narudžbe za svaki proizvod
    const promises = cart.map(item => 
      fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader()
        },
        body: JSON.stringify({
          product_id: item.id,
          quantity: item.quantity
        })
      })
    );

    await Promise.all(promises);
    
    alert('Narudžba uspješno kreirana!');
    cartManager.clearCart();
    closeCart();
    
    // Osvježi proizvode
    if (typeof loadProducts === 'function') {
      loadProducts();
    }
  } catch (error) {
    alert('Greška pri kreiranju narudžbe');
    console.error(error);
  }
}