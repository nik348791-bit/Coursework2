require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/js', express.static(path.join(__dirname, 'js')));

const fail = (res, code, error) => res.status(code).json({ error });
const publicUser = u => ({ id: u.id, first_name: u.first_name, last_name: u.last_name, email: u.email, phone: u.phone });
const makeToken = u => jwt.sign({ id: u.id }, JWT_SECRET, { expiresIn: '7d' });

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  try {
    req.user = jwt.verify(h.startsWith('Bearer ') ? h.slice(7) : '', JWT_SECRET);
    next();
  } catch {
    fail(res, 401, 'Увійдіть в акаунт, щоб продовжити');
  }
}

app.get('/api/categories', async (req, res) => {
  const r = await pool.query('SELECT id, name FROM Categories ORDER BY id');
  res.json(r.rows);
});

const SORTS = {
  price_asc: 'p.price ASC',
  price_desc: 'p.price DESC',
  name: 'p.name ASC',
  default: 'p.id ASC',
};

app.get('/api/products', async (req, res) => {
  const { category, q, sort } = req.query;
  const params = [];
  const where = [];
  if (category) { params.push(category); where.push(`p.category_id = $${params.length}`); }
  if (q && q.trim()) {
    params.push(`%${q.trim()}%`);
    where.push(`(p.name ILIKE $${params.length} OR p.brand ILIKE $${params.length} OR p.description ILIKE $${params.length})`);
  }
  const sql = `
    SELECT p.id, p.name, p.brand, p.description, p.price, p.stock_quantity,
           p.category_id, c.name AS category,
           COALESCE(rv.reviews_count, 0) AS reviews_count, rv.rating
    FROM Products p JOIN Categories c ON c.id = p.category_id
    LEFT JOIN (SELECT product_id, COUNT(*)::int AS reviews_count, AVG(rating)::float AS rating
               FROM Reviews GROUP BY product_id) rv ON rv.product_id = p.id
    ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
    ORDER BY ${SORTS[sort] || SORTS.default}`;
  res.json((await pool.query(sql, params)).rows);
});

app.get('/api/products/:id', async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return fail(res, 404, 'Товар не знайдено');
  const r = await pool.query(
    `SELECT p.*, c.name AS category FROM Products p
     JOIN Categories c ON c.id = p.category_id WHERE p.id = $1`, [req.params.id]);
  if (!r.rows.length) return fail(res, 404, 'Товар не знайдено');
  res.json(r.rows[0]);
});


app.get('/api/products/:id/reviews', async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return fail(res, 404, 'Товар не знайдено');
  const r = await pool.query(
    `SELECT r.customer_id, r.rating, r.comment, r.created_at,
            c.first_name || ' ' || LEFT(c.last_name, 1) || '.' AS author
     FROM Reviews r JOIN Customers c ON c.id = r.customer_id
     WHERE r.product_id = $1 ORDER BY r.created_at DESC`, [req.params.id]);
  res.json(r.rows);
});

// один відгук від покупця на товар: повторне надсилання оновлює попередній
app.post('/api/products/:id/reviews', auth, async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) return fail(res, 404, 'Товар не знайдено');
  const rating = Number(req.body?.rating);
  const comment = String(req.body?.comment ?? '').trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail(res, 400, 'Поставте оцінку від 1 до 5');
  if (!comment) return fail(res, 400, 'Напишіть текст відгуку');
  if (comment.length > 1000) return fail(res, 400, 'Відгук не може бути довшим за 1000 символів');
  const product = await pool.query('SELECT id FROM Products WHERE id = $1', [req.params.id]);
  if (!product.rows.length) return fail(res, 404, 'Товар не знайдено');
  try {
    await pool.query(
      `INSERT INTO Reviews (product_id, customer_id, rating, comment, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (product_id, customer_id)
       DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = EXCLUDED.created_at`,
      [req.params.id, req.user.id, rating, comment]);
  } catch (err) {
    if (err.code === '23503') return fail(res, 401, 'Акаунт не знайдено');
    throw err;
  }
  res.status(201).json({ ok: true });
});


app.post('/api/register', async (req, res) => {
  const { first_name, last_name, email, password, phone } = req.body;
  if (!first_name?.trim() || !last_name?.trim() || !email?.trim() || !password)
    return fail(res, 400, 'Заповніть ім’я, прізвище, email і пароль');
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, 'Вкажіть коректний email');
  if (password.length < 6) return fail(res, 400, 'Пароль має містити щонайменше 6 символів');
  try {
    const hash = await bcrypt.hash(password, 10);
    const r = await pool.query(
      `INSERT INTO Customers (first_name, last_name, email, password, phone)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [first_name.trim(), last_name.trim(), email.trim().toLowerCase(), hash, phone?.trim() || null]);
    res.status(201).json({ token: makeToken(r.rows[0]), user: publicUser(r.rows[0]) });
  } catch (err) {
    if (err.code === '23505') return fail(res, 409, 'Акаунт з таким email уже існує');
    throw err;
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const r = await pool.query('SELECT * FROM Customers WHERE email = $1', [(email || '').trim().toLowerCase()]);
  const u = r.rows[0];
  if (!u || !(await bcrypt.compare(password || '', u.password)))
    return fail(res, 401, 'Невірний email або пароль');
  res.json({ token: makeToken(u), user: publicUser(u) });
});

app.get('/api/me', auth, async (req, res) => {
  const r = await pool.query('SELECT * FROM Customers WHERE id = $1', [req.user.id]);
  if (!r.rows.length) return fail(res, 401, 'Акаунт не знайдено');
  res.json(publicUser(r.rows[0]));
});

app.put('/api/me', auth, async (req, res) => {
  const { first_name, last_name, phone } = req.body;
  if (!first_name?.trim() || !last_name?.trim()) return fail(res, 400, 'Вкажіть ім’я та прізвище');
  const r = await pool.query(
    'UPDATE Customers SET first_name=$1, last_name=$2, phone=$3 WHERE id=$4 RETURNING *',
    [first_name.trim(), last_name.trim(), phone?.trim() || null, req.user.id]);
  res.json(publicUser(r.rows[0]));
});


app.post('/api/orders', auth, async (req, res) => {
  const { address, items } = req.body;
  if (!address?.trim()) return fail(res, 400, 'Вкажіть адресу доставки');
  if (!Array.isArray(items) || !items.length) return fail(res, 400, 'Кошик порожній');

  const merged = new Map();
  for (const i of items) {
    const id = Number(i.id), qty = Number(i.quantity);
    if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1) return fail(res, 400, 'Некоректний кошик');
    merged.set(id, (merged.get(id) || 0) + qty);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const order = (await client.query(
      'INSERT INTO Orders (customer_id, status, delivery_address, created_at) VALUES ($1, $2, $3, NOW()) RETURNING id',
      [req.user.id, 'new', address.trim()])).rows[0];
    let total = 0;
    for (const [id, qty] of merged) {
      const p = (await client.query(
        'SELECT name, price, stock_quantity FROM Products WHERE id = $1 FOR UPDATE', [id])).rows[0];
      if (!p) throw Object.assign(new Error('Одного з товарів більше немає в каталозі'), { client: true });
      if (p.stock_quantity < qty)
        throw Object.assign(new Error(`«${p.name}»: в наявності лише ${p.stock_quantity} шт.`), { client: true });
      await client.query('UPDATE Products SET stock_quantity = stock_quantity - $1 WHERE id = $2', [qty, id]);
      await client.query(
        'INSERT INTO OrderItems (order_id, product_id, quantity, unit_price) VALUES ($1,$2,$3,$4)',
        [order.id, id, qty, p.price]);
      total += Number(p.price) * qty;
    }
    await client.query('COMMIT');
    res.status(201).json({ id: order.id, total });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.client) return fail(res, 409, err.message);
    throw err;
  } finally {
    client.release();
  }
});

app.get('/api/orders', auth, async (req, res) => {
  const r = await pool.query(
    `SELECT o.id, o.status, o.delivery_address, o.created_at,
            SUM(oi.quantity * oi.unit_price) AS total,
            json_agg(json_build_object('product_id', p.id, 'name', p.name,
                     'quantity', oi.quantity, 'unit_price', oi.unit_price) ORDER BY p.name) AS items
     FROM Orders o
     JOIN OrderItems oi ON oi.order_id = o.id
     JOIN Products p ON p.id = oi.product_id
     WHERE o.customer_id = $1
     GROUP BY o.id ORDER BY o.created_at DESC`, [req.user.id]);
  res.json(r.rows);
});

app.use('/api', (req, res) => fail(res, 404, 'Не знайдено'));
app.use((err, req, res, next) => {
  console.error(err);
  fail(res, 500, 'Помилка сервера. Спробуйте ще раз пізніше');
});


function checkFiles() {
  const required = [
    'index.html', 'product.html', 'cart.html', 'login.html', 'account.html', 'css/style.css',
    'js/app.js', 'js/catalog.js', 'js/product.js', 'js/cart.js', 'js/auth.js', 'js/account.js',
  ];
  const exists = f => fs.existsSync(path.join(__dirname, 'public', f));
  const missing = required.filter(f => !exists(f));
  for (const f of missing) {
    const outside = f.startsWith('js/') && fs.existsSync(path.join(__dirname, f));
    console.warn(`⚠ Немає public/${f}` + (outside ? ` (файл є в ./${f} — перемістіть папку js у public)` : ''));
  }
  for (const f of ['public/js/app.js', 'js/app.js']) {
    const file = path.join(__dirname, f);
    if (fs.existsSync(file) && !fs.readFileSync(file, 'utf8').includes('renderLayout'))
      console.warn(`⚠ ${f} порожній або це не той файл — вставте в нього код із нового app.js і збережіть (Ctrl+S)`);
  }
  if (fs.existsSync(path.join(__dirname, 'public/js/common.js')))
    console.warn('⚠ public/js/common.js — старий файл, його можна видалити');
  if (!missing.length) console.log('Усі файли сайту на місці');
}


async function updateDatabase() {
  const sql = fs.readFileSync(path.join(__dirname, 'update.sql'), 'utf8').replace(/^\uFEFF/, '');
  await pool.query(sql);
  console.log('Базу даних перевірено: характеристики та відгуки готові');
}

const PORT = process.env.PORT || 3000;
updateDatabase()
  .then(() => app.listen(PORT, () => {
    console.log(`Сервер запущено: http://localhost:${PORT}`);
    checkFiles();
  }))
  .catch(err => {
    console.error('⚠ Сервер не запущено, бо не вдалося оновити базу даних:', err.message || err.code);
    console.error('  Перевірте, що update.sql лежить поруч із server.js, а контейнер PostgreSQL запущений.');
    process.exit(1);
  });