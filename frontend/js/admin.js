let currentProductId = null;

// Provjeri admin pristup
function checkAdminAccess() {
    const auth = checkAuth();
    
    if (!auth || auth.user.role !== 'admin') {
        alert('Nemate pristup ovoj stranici');
        window.location.href = 'index.html';
        return false;
    }
    
    return true;
}

// Učitaj proizvode u admin tablicu
async function loadAdminProducts() {
    const loadingIndicator = document.getElementById('productsLoading');
    const tableBody = document.getElementById('productsTableBody');
    
    loadingIndicator.style.display = 'block';

    try {
        const response = await fetch(`${API_URL}/products`);
        const products = await response.json();
        
        tableBody.innerHTML = products.map(product => `
            <tr>
                <td>${product.id}</td>
                <td>${product.name}</td>
                <td>${product.category}</td>
                <td>${product.price.toFixed(2)} €</td>
                <td>${product.stock}</td>
                <td class="table-actions">
                    <button class="btn btn-primary" onclick="editProduct(${product.id})">Uredi</button>
                    <button class="btn btn-danger" onclick="deleteProduct(${product.id})">Obriši</button>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        showAdminMessage('Greška pri učitavanju proizvoda', 'error');
    } finally {
        loadingIndicator.style.display = 'none';
    }
}

// Učitaj narudžbe
async function loadOrders() {
    const loadingIndicator = document.getElementById('ordersLoading');
    const tableBody = document.getElementById('ordersTableBody');
    
    loadingIndicator.style.display = 'block';

    try {
        const response = await fetch(`${API_URL}/orders`, {
            headers: getAuthHeader()
        });
        
        const orders = await response.json();
        
        tableBody.innerHTML = orders.map(order => `
            <tr>
                <td>${order.id}</td>
                <td>${order.username}</td>
                <td>${order.product_name}</td>
                <td>${order.quantity}</td>
                <td>${order.total_price.toFixed(2)} €</td>
                <td>
                    <select onchange="updateOrderStatus(${order.id}, this.value)" 
                            style="padding: 0.5rem; border-radius: 4px; border: 1px solid var(--border);">
                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>U obradi</option>
                        <option value="completed" ${order.status === 'completed' ? 'selected' : ''}>Završeno</option>
                        <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Otkazano</option>
                    </select>
                </td>
                <td>${new Date(order.order_date).toLocaleDateString('hr-HR')}</td>
                <td>
                    <span style="padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.875rem; 
                          background-color: ${getStatusColor(order.status)}; color: white;">
                        ${getStatusText(order.status)}
                    </span>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        showAdminMessage('Greška pri učitavanju narudžbi', 'error');
    } finally {
        loadingIndicator.style.display = 'none';
    }
}

// Otvori modal za proizvod (novi ili uređivanje)
function openProductModal(product = null) {
    const modal = document.getElementById('productModal');
    const modalTitle = document.getElementById('productModalTitle');
    
    if (product) {
        modalTitle.textContent = 'Uredi proizvod';
        document.getElementById('productId').value = product.id;
        document.getElementById('productName').value = product.name;
        document.getElementById('productDescription').value = product.description;
        document.getElementById('productPrice').value = product.price;
        document.getElementById('productStock').value = product.stock;
        document.getElementById('productCategory').value = product.category;
        document.getElementById('productImage').value = product.image_url;
        currentProductId = product.id;
    } else {
        modalTitle.textContent = 'Dodaj proizvod';
        document.getElementById('productForm').reset();
        document.getElementById('productId').value = '';
        currentProductId = null;
    }
    
    modal.classList.add('active');
}

// Zatvori modal za proizvod
function closeProductModal() {
    document.getElementById('productModal').classList.remove('active');
    document.getElementById('productForm').reset();
    currentProductId = null;
}

// Spremi proizvod (novi ili ažurirani)
async function saveProduct(event) {
    event.preventDefault();
    
    const productData = {
        name: document.getElementById('productName').value,
        description: document.getElementById('productDescription').value,
        price: parseFloat(document.getElementById('productPrice').value),
        stock: parseInt(document.getElementById('productStock').value),
        category: document.getElementById('productCategory').value,
        image_url: document.getElementById('productImage').value
    };

    try {
        const url = currentProductId 
            ? `${API_URL}/products/${currentProductId}`
            : `${API_URL}/products`;
        
        const method = currentProductId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                ...getAuthHeader()
            },
            body: JSON.stringify(productData)
        });

        const data = await response.json();

        if (response.ok) {
            showAdminMessage(
                currentProductId ? 'Proizvod uspješno ažuriran' : 'Proizvod uspješno dodan',
                'success'
            );
            closeProductModal();
            loadAdminProducts();
        } else {
            showAdminMessage(data.error, 'error');
        }
    } catch (error) {
        showAdminMessage('Greška pri spremanju proizvoda', 'error');
    }
}

// Uredi proizvod
async function editProduct(id) {
    try {
        const response = await fetch(`${API_URL}/products/${id}`);
        const product = await response.json();
        openProductModal(product);
    } catch (error) {
        showAdminMessage('Greška pri učitavanju proizvoda', 'error');
    }
}

// Obriši proizvod
async function deleteProduct(id) {
    if (!confirm('Jeste li sigurni da želite obrisati ovaj proizvod?')) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/products/${id}`, {
            method: 'DELETE',
            headers: getAuthHeader()
        });

        const data = await response.json();

        if (response.ok) {
            showAdminMessage('Proizvod uspješno obrisan', 'success');
            loadAdminProducts();
        } else {
            showAdminMessage(data.error, 'error');
        }
    } catch (error) {
        showAdminMessage('Greška pri brisanju proizvoda', 'error');
    }
}

// Ažuriraj status narudžbe
async function updateOrderStatus(orderId, newStatus) {
    try {
        const response = await fetch(`${API_URL}/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                ...getAuthHeader()
            },
            body: JSON.stringify({ status: newStatus })
        });

        const data = await response.json();

        if (response.ok) {
            showAdminMessage('Status narudžbe ažuriran', 'success');
            loadOrders();
        } else {
            showAdminMessage(data.error, 'error');
        }
    } catch (error) {
        showAdminMessage('Greška pri ažuriranju statusa', 'error');
    }
}

// Prikaži poruku
function showAdminMessage(message, type) {
    const messageContainer = document.getElementById('messageContainer');
    const messageClass = type === 'error' ? 'message-error' : 'message-success';
    
    messageContainer.innerHTML = `<div class="message ${messageClass}">${message}</div>`;
    
    setTimeout(() => {
        messageContainer.innerHTML = '';
    }, 5000);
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
    if (checkAdminAccess()) {
        loadAdminProducts();
        loadOrders();
    }
});