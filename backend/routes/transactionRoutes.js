// backend/routes/transactionRoutes.js
const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const auth = require('../middleware/authMiddleware');

// PUBLIC: GET /api/transactions/categories
router.get('/categories', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, type FROM categories ORDER BY type, name'
    );
    res.json(rows);
  } catch (err) {
    console.error('Error loading categories:', err);
    res.status(500).json({ message: 'Error loading categories' });
  }
});

// PROTECTED: GET /api/transactions
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(
      `
      SELECT 
        t.id,
        t.amount,
        t.type,
        t.description,
        t.txn_date,
        t.is_recurring,
        c.name AS category_name
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = ?
      ORDER BY t.txn_date DESC, t.id DESC
      `,
      [userId]
    );

    res.json(rows);
  } catch (err) {
    console.error('Error loading transactions:', err);
    res.status(500).json({ message: 'Error loading transactions' });
  }
});

// PROTECTED: POST /api/transactions
router.post('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { category_id, amount, type, description, txn_date, is_recurring } = req.body;

    if (!category_id || !amount || !txn_date || !type) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    await pool.query(
      `
      INSERT INTO transactions 
        (user_id, category_id, amount, type, description, txn_date, is_recurring)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        userId,
        category_id,
        amount,
        type,
        description || null,
        txn_date,
        is_recurring ? 1 : 0,
      ]
    );

    res.status(201).json({ message: 'Transaction created' });
  } catch (err) {
    console.error('Error creating transaction:', err);
    res.status(500).json({ message: 'Error creating transaction' });
  }
});

// PROTECTED: DELETE /api/transactions/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    await pool.query('DELETE FROM transactions WHERE id = ? AND user_id = ?', [
      id,
      userId,
    ]);

    res.json({ message: 'Transaction deleted' });
  } catch (err) {
    console.error('Error deleting transaction:', err);
    res.status(500).json({ message: 'Error deleting transaction' });
  }
});

module.exports = router;
