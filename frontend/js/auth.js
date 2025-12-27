// API base URL
const API_URL = 'http://localhost:3000/api';

// Provjeri je li korisnik prijavljen
function checkAuth() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    
    if (token && user) {
        updateNavigation(user);
        return { token, user };
    }
    
    return null;
}

// Ažuriraj navigaciju ovisno o statusu prijave
function updateNavigation(user) {
    const loginLink = document.getElementById('loginLink');
    const registerLink = document.getElementById('registerLink');
    const userInfo = document.getElementById('userInfo');
    const ordersLink = document.getElementById('ordersLink');
    const adminLink = document.getElementById('adminLink');
    const username = document.getElementById('username');

    if (loginLink) loginLink.style.display = 'none';
    if (registerLink) registerLink.style.display = 'none';
    if (userInfo) {
        userInfo.style.display = 'block';
        if (username) username.textContent = user.username;
    }
    if (ordersLink) ordersLink.style.display = 'block';
    
    if (user.role === 'admin' && adminLink) {
        adminLink.style.display = 'block';
    }
}

// Odjava
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

// Dohvati token za API pozive
function getAuthHeader() {
    const token = localStorage.getItem('token');
    return token ? { 'Authorization': `Bearer ${token}` } : {};
}

// Mobile menu toggle
document.addEventListener('DOMContentLoaded', function() {
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', function() {
            navMenu.classList.toggle('active');
        });
    }
    
    // Provjeri autentifikaciju pri učitavanju stranice
    checkAuth();
});