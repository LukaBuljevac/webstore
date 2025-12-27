let allProducts = [];
let currentProduct = null;

// Učitaj proizvode
async function loadProducts() {
    const loadingIndicator = document.getElementById('loadingIndicator');
    const productsGrid = document.getElementById('productsGrid');
    
    loadingIndicator.style.display = 'block';
    productsGrid.innerHTML = '';

    try {
        const response = await fetch(`${API_URL}/products`);
        const products = await response.json();
        
        allProducts = products;
        displayProducts(products);
        
    } catch (error) {
        showMessage('Greška pri učitavanju proizvoda', 'error');
    } finally {
        loadingIndicator.style.display = 'none';
    }
}

// Prikaz proizvoda
function displayProducts(products) {
    const productsGrid = document.getElementById('productsGrid');
    
    if (products.length === 0) {
        productsGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 2rem;">Nema pronađenih proizvoda</p>';
        return;
    }

    productsGrid.innerHTML = products.map(product => `
        <div class="product-card">
            <img src="${product.image_url}" alt="${product.name}" class="product-image">
            <div class="product-info">
                <div class="product-category">${product.category}</div>
                <h3 class="product-name">${product.name}</h3>
                <p class="product-description">${product.description}</p>
                <div class="product-footer">
                    <div>
                        <div class="product-price">${product.price.toFixed(2)} €</div>
                        <div class="product-stock">Na stanju: ${product.stock}</div>
                    </div>
                </div>
                <button class="btn btn-primary" style="width: 100%; margin-top: 1rem;" 
                        onclick="openOrderModal(${product.id})"
                        ${product.stock === 0 ? 'disabled' : ''}>
                    ${product.stock === 0 ? 'Rasprodano' : 'Naruči'}
                </button>
            </div>
        </div>
    `).join('');
}

// Učitaj kategorije
async function loadCategories() {
    try {
        const response = await fetch(`${API_URL}/categories`);
        const categories = await response.json();
        
        const categoryFilter = document.getElementById('categoryFilter');
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category.charAt(0).toUpperCase() + category.slice(1);
            categoryFilter.appendChild(option);
        });
    } catch (error) {
        console.error('Greška pri učitavanju kategorija:', error);
    }
}

// Filtriraj proizvode
function filterProducts() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const category = document.getElementById('categoryFilter').value;
    
    let filtered = allProducts;
    
    if (searchTerm) {
        filtered = filtered.filter(p => 
            p.name.toLowerCase().includes(searchTerm) || 
            p.description.toLowerCase().includes(searchTerm)
        );
    }
    
    if (category) {
        filtered = filtered.filter(p => p.category === category);
    }
    
    displayProducts(filtered);
}

// Otvori modal za narudžbu
async function openOrderModal(productId) {
    const auth = checkAuth();
    
    if (!auth) {
        showMessage('Morate biti prijavljeni da biste naručili proizvod', 'error');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return;
    }

    try {
        const response = await fetch(`${API_URL}/products/${productId}`);
        currentProduct = await response.json();
        
        const modal = document.getElementById('orderModal');
        const modalBody = document.getElementById('orderModalBody');
        
        modalBody.innerHTML = `
            <div style="text-align: center; margin-bottom: 1.5rem;">
                <img src="${currentProduct.image_url}" alt="${currentProduct.name}" 
                     style="max-width: 100%; height: 200px; object-fit: cover; border-radius: 8px;">
            </div>
            <h3 style="margin-bottom: 1rem;">${currentProduct.name}</h3>
            <p style="color: #6b7280; margin-bottom: 1rem;">${currentProduct.description}</p>
            <p style="font-size: 1.5rem; font-weight: bold; color: var(--primary-color); margin-bottom: 1rem;">
                ${currentProduct.price.toFixed(2)} €
            </p>
            <p style="margin-bottom: 1.5rem;">Dostupno: ${currentProduct.stock} kom</p>
            
            <form id="orderForm" onsubmit="submitOrder(event)">
                <div class="form-group">
                    <label for="quantity">Količina</label>
                    <input type="number" id="quantity" name="quantity" min="1" max="${currentProduct.stock}" value="1" required>
                </div>
                
                <div style="background-color: var(--light); padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
                    <p style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <span>Cijena:</span>
                        <span id="itemPrice">${currentProduct.price.toFixed(2)} €</span>
                    </p>
                    <p style="display: flex; justify-content: space-between; font-weight: bold; font-size: 1.2rem;">
                        <span>Ukupno:</span>
                        <span id="totalPrice">${currentProduct.price.toFixed(2)} €</span>
                    </p>
                </div>
                
                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" onclick="closeOrderModal()">Odustani</button>
                    <button type="button" class="btn btn-success" onclick="addToCartFromModal()">🛒 U košaricu</button>
                    <button type="submit" class="btn btn-primary">Naruči odmah</button>
                </div>
            </form>
        `;
        
        modal.classList.add('active');
        
        // Ažuriraj cijenu pri promjeni količine
        document.getElementById('quantity').addEventListener('input', function() {
            const quantity = parseInt(this.value) || 1;
            const total = currentProduct.price * quantity;
            document.getElementById('totalPrice').textContent = total.toFixed(2) + ' €';
        });
        
    } catch (error) {
        showMessage('Greška pri učitavanju proizvoda', 'error');
    }
}

// Zatvori modal za narudžbu
function closeOrderModal() {
    document.getElementById('orderModal').classList.remove('active');
    currentProduct = null;
}

// Pošalji narudžbu
async function submitOrder(event) {
    event.preventDefault();
    
    const quantity = parseInt(document.getElementById('quantity').value);
    const auth = checkAuth();
    
    if (!auth) {
        showMessage('Morate biti prijavljeni', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...getAuthHeader()
            },
            body: JSON.stringify({
                product_id: currentProduct.id,
                quantity: quantity
            })
        });

        const data = await response.json();

        if (response.ok) {
            showMessage('Narudžba uspješno kreirana!', 'success');
            closeOrderModal();
            loadProducts(); // Osvježi proizvode da se ažurira stanje
        } else {
            showMessage(data.error, 'error');
        }
    } catch (error) {
        showMessage('Greška pri kreiranju narudžbe', 'error');
    }
}

// Dodaj u košaricu iz modala
function addToCartFromModal() {
    const quantity = parseInt(document.getElementById('quantity').value);
    cartManager.addToCart(currentProduct, quantity);
    showMessage(`${currentProduct.name} (${quantity}x) dodan u košaricu!`, 'success');
    closeOrderModal();
}

// Prikaži poruku
function showMessage(message, type) {
    const messageContainer = document.getElementById('messageContainer');
    const messageClass = type === 'error' ? 'message-error' : 'message-success';
    
    messageContainer.innerHTML = `<div class="message ${messageClass}">${message}</div>`;
    
    setTimeout(() => {
        messageContainer.innerHTML = '';
    }, 5000);
}

// Prikaži moje narudžbe
async function showMyOrders() {
    const auth = checkAuth();
    
    if (!auth) {
        showMessage('Morate biti prijavljeni', 'error');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/orders/user`, {
            headers: getAuthHeader()
        });

        const orders = await response.json();
        
        const modal = document.getElementById('ordersModal');
        const modalBody = document.getElementById('ordersModalBody');
        
        if (orders.length === 0) {
            modalBody.innerHTML = '<p style="text-align: center; padding: 2rem;">Nemate narudžbi</p>';
        } else {
            modalBody.innerHTML = `
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Proizvod</th>
                                <th>Količina</th>
                                <th>Ukupno</th>
                                <th>Status</th>
                                <th>Datum</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${orders.map(order => `
                                <tr>
                                    <td>${order.product_name}</td>
                                    <td>${order.quantity}</td>
                                    <td>${order.total_price.toFixed(2)} €</td>
                                    <td>
                                        <span style="padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.875rem; 
                                              background-color: ${getStatusColor(order.status)}; color: white;">
                                            ${getStatusText(order.status)}
                                        </span>
                                    </td>
                                    <td>${new Date(order.order_date).toLocaleDateString('hr-HR')}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }
        
        modal.classList.add('active');
        
    } catch (error) {
        showMessage('Greška pri učitavanju narudžbi', 'error');
    }
}

// Zatvori modal s narudžbama
function closeOrdersModal() {
    document.getElementById('ordersModal').classList.remove('active');
}

// Helper funkcije za status
function getStatusColor(status) {
    const colors = {
        'pending': '#f59e0b',
        'completed': '#10b981',
        'cancelled': '#ef4444'
    };
    return colors[status] || '#6b7280';
}

function getStatusText(status) {
    const texts = {
        'pending': 'U obradi',
        'completed': 'Završeno',
        'cancelled': 'Otkazano'
    };
    return texts[status] || status;
}

// Inicijalizacija
document.addEventListener('DOMContentLoaded', function() {
    loadProducts();
    loadCategories();
    
    // Enter key za pretragu
    document.getElementById('searchInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            filterProducts();
        }
    });
});

// Dodaj u košaricu iz grida
function addToCartFromGrid(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (product) {
        cartManager.addToCart(product, 1);
        showMessage(`${product.name} dodan u košaricu!`, 'success');
    }
}