const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'your-secret-key-change-this'; // U produkciji koristi environment variable

app.use(cors());
app.use(express.json());

// Middleware za provjeru tokena
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'Token nije pronađen' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Nevažeći token' });
    req.user = user;
    next();
  });
};

// Middleware za provjeru admin prava
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Nemate admin privilegije' });
  }
  next();
};

// === AUTH RUTE ===

// Registracija
// Registracija
app.post('/api/register', async (req, res) => {
  console.log('=== REGISTRACIJA POKUŠAJ ===');
  console.log('1. Request body:', req.body);
  
  try {
    const { username, email, password } = req.body;

    console.log('2. Extracted data:', { username, email, password: '***' });

    if (!username || !email || !password) {
      console.log('3. ❌ Nedostaju podaci');
      return res.status(400).json({ error: 'Svi podaci su obavezni' });
    }

    console.log('4. Hashiranje lozinke...');
    const hashedPassword = await bcrypt.hash(password, 10);
    console.log('5. ✅ Hash kreiran:', hashedPassword.substring(0, 20) + '...');

    console.log('6. Pokušaj INSERT u bazu...');
    const [result] = await db.query(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [username, email, hashedPassword]
    );
    console.log('7. ✅ Korisnik spremljen! ID:', result.insertId);

    res.status(201).json({ message: 'Korisnik uspješno registriran', userId: result.insertId });
  } catch (error) {
    console.error('=== ❌ GREŠKA ===');
    console.error('Error code:', error.code);
    console.error('Error errno:', error.errno);
    console.error('Error message:', error.message);
    console.error('Error sqlMessage:', error.sqlMessage);
    console.error('Full error:', error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ error: 'Korisničko ime ili email već postoji' });
    } else {
      res.status(500).json({ error: 'Greška pri registraciji: ' + error.message });
    }
  }
});

// Prijava
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    const [users] = await db.query('SELECT * FROM users WHERE username = ?', [username]);

    if (users.length === 0) {
      return res.status(401).json({ error: 'Pogrešno korisničko ime ili lozinka' });
    }

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(401).json({ error: 'Pogrešno korisničko ime ili lozinka' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Greška pri prijavi' });
  }
});

// === PRODUCTS RUTE (CRUD) ===

// Dohvati sve proizvode
app.get('/api/products', async (req, res) => {
  try {
    const { category, search } = req.query;
    let query = 'SELECT * FROM products WHERE 1=1';
    const params = [];

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (search) {
      query += ' AND (name LIKE ? OR description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY created_at DESC';

    const [products] = await db.query(query, params);
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: 'Greška pri dohvaćanju proizvoda' });
  }
});

// Dohvati jedan proizvod
app.get('/api/products/:id', async (req, res) => {
  try {
    const [products] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    
    if (products.length === 0) {
      return res.status(404).json({ error: 'Proizvod nije pronađen' });
    }

    res.json(products[0]);
  } catch (error) {
    res.status(500).json({ error: 'Greška pri dohvaćanju proizvoda' });
  }
});

// Kreiraj novi proizvod (samo admin)
app.post('/api/products', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, description, price, stock, category, image_url } = req.body;

    const [result] = await db.query(
      'INSERT INTO products (name, description, price, stock, category, image_url) VALUES (?, ?, ?, ?, ?, ?)',
      [name, description, price, stock, category, image_url]
    );

    res.status(201).json({ message: 'Proizvod uspješno dodan', productId: result.insertId });
  } catch (error) {
    res.status(500).json({ error: 'Greška pri dodavanju proizvoda' });
  }
});

// Ažuriraj proizvod (samo admin)
app.put('/api/products/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, description, price, stock, category, image_url } = req.body;

    const [result] = await db.query(
      'UPDATE products SET name = ?, description = ?, price = ?, stock = ?, category = ?, image_url = ? WHERE id = ?',
      [name, description, price, stock, category, image_url, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Proizvod nije pronađen' });
    }

    res.json({ message: 'Proizvod uspješno ažuriran' });
  } catch (error) {
    res.status(500).json({ error: 'Greška pri ažuriranju proizvoda' });
  }
});

// Obriši proizvod (samo admin)
app.delete('/api/products/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Proizvod nije pronađen' });
    }

    res.json({ message: 'Proizvod uspješno obrisan' });
  } catch (error) {
    res.status(500).json({ error: 'Greška pri brisanju proizvoda' });
  }
});

// === ORDERS RUTE ===

// Kreiraj narudžbu
app.post('/api/orders', authenticateToken, async (req, res) => {
  try {
    const { product_id, quantity } = req.body;
    const user_id = req.user.id;

    // Provjeri stanje zaliha
    const [products] = await db.query('SELECT * FROM products WHERE id = ?', [product_id]);
    
    if (products.length === 0) {
      return res.status(404).json({ error: 'Proizvod nije pronađen' });
    }

    const product = products[0];

    if (product.stock < quantity) {
      return res.status(400).json({ error: 'Nedovoljno proizvoda na stanju' });
    }

    const total_price = product.price * quantity;

    // Kreiraj narudžbu
    const [result] = await db.query(
      'INSERT INTO orders (user_id, product_id, quantity, total_price) VALUES (?, ?, ?, ?)',
      [user_id, product_id, quantity, total_price]
    );

    // Ažuriraj stanje zaliha
    await db.query('UPDATE products SET stock = stock - ? WHERE id = ?', [quantity, product_id]);

    res.status(201).json({ message: 'Narudžba uspješno kreirana', orderId: result.insertId });
  } catch (error) {
    res.status(500).json({ error: 'Greška pri kreiranju narudžbe' });
  }
});

// Dohvati narudžbe korisnika
app.get('/api/orders/user', authenticateToken, async (req, res) => {
  try {
    const [orders] = await db.query(
      `SELECT o.*, p.name as product_name, p.image_url 
       FROM orders o 
       JOIN products p ON o.product_id = p.id 
       WHERE o.user_id = ? 
       ORDER BY o.order_date DESC`,
      [req.user.id]
    );

    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Greška pri dohvaćanju narudžbi' });
  }
});

// Dohvati sve narudžbe (samo admin)
app.get('/api/orders', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const [orders] = await db.query(
      `SELECT o.*, u.username, p.name as product_name 
       FROM orders o 
       JOIN users u ON o.user_id = u.id 
       JOIN products p ON o.product_id = p.id 
       ORDER BY o.order_date DESC`
    );

    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Greška pri dohvaćanju narudžbi' });
  }
});

// Ažuriraj status narudžbe (samo admin)
app.patch('/api/orders/:id/status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;

    const [result] = await db.query(
      'UPDATE orders SET status = ? WHERE id = ?',
      [status, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Narudžba nije pronađena' });
    }

    res.json({ message: 'Status narudžbe ažuriran' });
  } catch (error) {
    res.status(500).json({ error: 'Greška pri ažuriranju statusa' });
  }
});

// Dohvati kategorije
app.get('/api/categories', async (req, res) => {
  try {
    const [categories] = await db.query('SELECT DISTINCT category FROM products');
    res.json(categories.map(c => c.category));
  } catch (error) {
    res.status(500).json({ error: 'Greška pri dohvaćanju kategorija' });
  }
});

app.get("/", (req, res) => {
  res.send("Backend radi!");
});


app.listen(PORT, () => {
  console.log(`Server pokrenut na http://localhost:${PORT}`);
});