const express = require('express');
const pool = require('../db');
const { auth, requireRole } = require('../middleware/auth');
const { canTransition } = require('../services/statuses');

const router = express.Router();
router.use(auth);

// Список с фильтром по статусу и пагинацией. Прораб видит только свои заказы.
router.get('/', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 10);
  const { status } = req.query;

  const where = [];
  const params = [];

  if (req.user.role === 'foreman') {
    params.push(req.user.id);
    where.push(`o.foreman_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    where.push(`s.name = $${params.length}`);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  params.push(limit, (page - 1) * limit);

  try {
    const { rows } = await pool.query(
      `SELECT o.id, o.number, o.title, o.object_address, s.name AS status, o.updated_at
       FROM orders o
       JOIN order_statuses s ON s.id = o.status_id
       ${whereSql}
       ORDER BY o.updated_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({ page, limit, items: rows });
  } catch {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Карточка заказа с историей статусов
router.get('/:id', async (req, res) => {
  try {
    const order = await pool.query(
      `SELECT o.*, s.name AS status
       FROM orders o JOIN order_statuses s ON s.id = o.status_id
       WHERE o.id = $1`,
      [req.params.id]
    );
    if (!order.rows[0]) return res.status(404).json({ error: 'Заказ не найден' });

    const history = await pool.query(
      `SELECT h.changed_at, s.name AS status, u.name AS changed_by
       FROM order_status_history h
       JOIN order_statuses s ON s.id = h.status_id
       JOIN users u ON u.id = h.changed_by
       WHERE h.order_id = $1
       ORDER BY h.changed_at`,
      [req.params.id]
    );
    res.json({ ...order.rows[0], history: history.rows });
  } catch {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Создание: менеджер или админ
router.post('/', requireRole('manager', 'admin'), async (req, res) => {
  const { number, title, object_address, foreman_id } = req.body;
  if (!number || !title || !object_address) {
    return res.status(400).json({ error: 'Заполните номер, название и адрес' });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO orders (number, title, object_address, status_id, manager_id, foreman_id)
       VALUES ($1, $2, $3, (SELECT id FROM order_statuses WHERE name = 'Новый'), $4, $5)
       RETURNING id`,
      [number, title, object_address, req.user.id, foreman_id || null]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
        if (e.code === '23503') return res.status(400).json({ error: 'Прораб с таким ID не найден' });
	res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Смена статуса с записью в историю (транзакция)
router.patch('/:id/status', requireRole('foreman', 'manager', 'admin'), async (req, res) => {
  const { status } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const current = await client.query(
      `SELECT o.foreman_id, s.name AS current_status
       FROM orders o JOIN order_statuses s ON s.id = o.status_id
       WHERE o.id = $1 FOR UPDATE`,
      [req.params.id]
    );
    const order = current.rows[0];
    if (!order) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Заказ не найден' });
    }
    if (req.user.role === 'foreman' && order.foreman_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Это не ваш заказ' });
    }
    if (!canTransition(order.current_status, status)) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: `Нельзя перевести из «${order.current_status}» в «${status}»`,
      });
    }

    const { rows } = await client.query('SELECT id FROM order_statuses WHERE name = $1', [status]);
    const statusId = rows[0].id;

    await client.query('UPDATE orders SET status_id = $1, updated_at = NOW() WHERE id = $2', [
      statusId,
      req.params.id,
    ]);
    await client.query(
      'INSERT INTO order_status_history (order_id, status_id, changed_by) VALUES ($1, $2, $3)',
      [req.params.id, statusId, req.user.id]
    );

    await client.query('COMMIT');
    res.json({ ok: true });
  } catch {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Ошибка сервера' });
  } finally {
    client.release();
  }
});

// Удаление: только админ
router.delete('/:id', requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM orders WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Заказ не найден' });
    res.status(204).end();
  } catch {
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

module.exports = router;
