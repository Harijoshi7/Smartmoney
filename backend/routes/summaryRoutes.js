// backend/routes/summaryRoutes.js
const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const auth = require('../middleware/authMiddleware');

// PROTECTED: GET /api/summary/monthly
router.get('/monthly', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    const month = req.query.month ? Number(req.query.month) : now.getMonth() + 1;
    const year = req.query.year ? Number(req.query.year) : now.getFullYear();

    const [rows] = await pool.query(
      `
      SELECT 
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS total_income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS total_expense
      FROM transactions
      WHERE user_id = ?
        AND MONTH(txn_date) = ?
        AND YEAR(txn_date) = ?
      `,
      [userId, month, year]
    );

    const income = rows[0].total_income || 0;
    const expense = rows[0].total_expense || 0;
    const balance = income - expense;

    res.json({ income, expense, balance, month, year });
  } catch (err) {
    console.error('Monthly summary error:', err);
    res.status(500).json({ message: 'Error fetching monthly summary' });
  }
});

// PROTECTED: GET /api/summary/by-category
router.get('/by-category', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    const month = req.query.month ? Number(req.query.month) : now.getMonth() + 1;
    const year = req.query.year ? Number(req.query.year) : now.getFullYear();

    const [rows] = await pool.query(
      `
      SELECT 
        c.id,
        c.name,
        c.type,
        SUM(t.amount) AS total_amount
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = ?
        AND MONTH(t.txn_date) = ?
        AND YEAR(t.txn_date) = ?
      GROUP BY c.id, c.name, c.type
      ORDER BY c.type, c.name
      `,
      [userId, month, year]
    );

    res.json({ month, year, categories: rows });
  } catch (err) {
    console.error('Category summary error:', err);
    res.status(500).json({ message: 'Error fetching category summary' });
  }
});

module.exports = router;
