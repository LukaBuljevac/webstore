-- Kreiranje baze podataka
CREATE DATABASE IF NOT EXISTS tech_shop;
USE tech_shop;

-- Tablica korisnika
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tablica proizvoda
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    stock INT DEFAULT 0,
    category VARCHAR(50),
    image_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tablica narudžbi (log aktivnosti)
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    total_price DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'completed', 'cancelled') DEFAULT 'pending',
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Umetanje test podataka
INSERT INTO users (username, email, password, role) VALUES
('admin', 'admin@techshop.com', '$2b$10$rKjVZ5H5cX8qVqH5cX8qVOYqH5cX8qVqH5cX8qVqH5cX8qVqH5cX8', 'admin'),
('john_doe', 'john@example.com', '$2b$10$rKjVZ5H5cX8qVqH5cX8qVOYqH5cX8qVqH5cX8qVqH5cX8qVqH5cX8', 'user');

INSERT INTO products (name, description, price, stock, category, image_url) VALUES
('Laptop Dell XPS 15', 'Profesionalni laptop s Intel i7 procesorom, 16GB RAM, 512GB SSD', 7999.99, 10, 'laptops', 'https://via.placeholder.com/300x200?text=Dell+XPS+15'),
('iPhone 15 Pro', 'Najnoviji Apple smartphone s A17 Pro čipom i 256GB memorije', 8999.99, 15, 'phones', 'https://via.placeholder.com/300x200?text=iPhone+15+Pro'),
('Samsung 4K Monitor', '27-inch 4K UHD monitor s 144Hz osvježavanjem', 2499.99, 8, 'monitors', 'https://via.placeholder.com/300x200?text=Samsung+Monitor'),
('Logitech MX Master 3', 'Bežični ergonomski miš za profesionalce', 699.99, 25, 'accessories', 'https://via.placeholder.com/300x200?text=MX+Master+3'),
('Sony WH-1000XM5', 'Premium noise-canceling slušalice', 2999.99, 12, 'audio', 'https://via.placeholder.com/300x200?text=Sony+Headphones'),
('MacBook Air M2', 'Ultra tanki laptop s Apple M2 čipom, 8GB RAM, 256GB SSD', 8499.99, 7, 'laptops', 'https://via.placeholder.com/300x200?text=MacBook+Air');