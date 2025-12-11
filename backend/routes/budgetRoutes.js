// backend/routes/budgetRoutes.js
const express = require('express');
const pool = require('../config/database');
const auth = require('../middleware/authMiddleware');

const router = express.Router();

// Set or update budget
router.post('/', auth, async (req, res) => {
  try {
    const { category_id, month, year, limit_amount } = req.body;
    if (!category_id || !month || !year || !limit_amount) {
      return res.status(400).json({ message: 'Missing fields' });
    }

    // Upsert style
    const [rows] = await pool.query(
      `SELECT id FROM budgets WHERE user_id=? AND category_id=? AND month=? AND year=?`,
      [req.user.userId, category_id, month, year]
    );

    if (rows.length > 0) {
      await pool.query(
        `UPDATE budgets SET limit_amount=? WHERE id=?`,
        [limit_amount, rows[0].id]
      );
    } else {
      await pool.query(
        `INSERT INTO budgets (user_id, category_id, month, year, limit_amount)
         VALUES (?,?,?,?,?)`,
        [req.user.userId, category_id, month, year, limit_amount]
      );
    }

    res.json({ message: 'Budget saved' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Simple summary endpoint
router.get('/summary', auth, async (req, res) => {
  try {
    const { month, year } = req.query;
    const [spent] = await pool.query(
      `SELECT c.id as category_id, c.name, c.type,
              SUM(t.amount) as spent
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       WHERE t.user_id=? AND MONTH(t.txn_date)=? AND YEAR(t.txn_date)=?
       GROUP BY c.id, c.name, c.type`,
      [req.user.userId, month, year]
    );

    const [budgets] = await pool.query(
      `SELECT b.category_id, b.limit_amount
       FROM budgets b
       WHERE b.user_id=? AND b.month=? AND b.year=?`,
      [req.user.userId, month, year]
    );

    res.json({ spent, budgets });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
