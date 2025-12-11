// frontend/src/App.jsx
import { useState, useEffect } from 'react';
import api from './api/apiClient';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [authError, setAuthError] = useState('');

  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [txnForm, setTxnForm] = useState({
    category_id: '',
    amount: '',
    type: 'expense',
    description: '',
    txn_date: '',
    is_recurring: false,
  });
  const [txnError, setTxnError] = useState('');

  const [summary, setSummary] = useState(null);

  // Load saved user once
  useEffect(() => {
    const savedUser = localStorage.getItem('smartmoney_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  // When user changes, load data
  useEffect(() => {
    if (user) {
      loadCategories();
      loadTransactions();
      loadSummary();
    }
  }, [user]);

  const handleAuthChange = (e) => {
    setAuthForm({ ...authForm, [e.target.name]: e.target.value });
  };

  const handleTxnChange = (e) => {
    const { name, value, type, checked } = e.target;
    setTxnForm({
      ...txnForm,
      [name]: type === 'checkbox' ? checked : value,
    });
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');

    if (!authForm.email || !authForm.password || (mode === 'register' && !authForm.name)) {
      setAuthError('Please fill in all required fields.');
      return;
    }

    try {
      if (mode === 'register') {
        await api.post('/auth/register', {
          name: authForm.name,
          email: authForm.email,
          password: authForm.password,
        });
      }

      const res = await api.post('/auth/login', {
        email: authForm.email,
        password: authForm.password,
      });

      localStorage.setItem('smartmoney_user', JSON.stringify(res.data.user));
      localStorage.setItem('smartmoney_token', res.data.token);
      setUser(res.data.user);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.message ||
        'Server error';
      setAuthError(msg);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('smartmoney_user');
    localStorage.removeItem('smartmoney_token');
    setUser(null);
    setTransactions([]);
    setSummary(null);
  };

  const loadCategories = async () => {
    try {
      const res = await api.get('/transactions/categories');
      setCategories(res.data);
    } catch (err) {
      console.error('Error loading categories', err);
    }
  };

  const loadTransactions = async () => {
    try {
      const res = await api.get('/transactions');
      setTransactions(res.data);
    } catch (err) {
      console.error('Error loading transactions', err);
    }
  };

  const loadSummary = async () => {
    try {
      const res = await api.get('/summary/monthly');
      setSummary(res.data);
    } catch (err) {
      console.error('Error loading summary', err);
    }
  };

  const handleTxnSubmit = async (e) => {
    e.preventDefault();
    setTxnError('');

    if (!txnForm.category_id || !txnForm.amount || !txnForm.txn_date) {
      setTxnError('Please fill category, amount, and date.');
      return;
    }

    try {
      await api.post('/transactions', txnForm);
      setTxnForm({
        category_id: '',
        amount: '',
        type: 'expense',
        description: '',
        txn_date: '',
        is_recurring: false,
      });
      await loadTransactions();
      await loadSummary();
    } catch (err) {
      console.error('Error adding transaction', err);
      const msg =
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.message ||
        'Could not save transaction.';
      setTxnError(msg);
    }
  };

  const handleDeleteTxn = async (id) => {
    try {
      await api.delete(`/transactions/${id}`);
      await loadTransactions();
      await loadSummary();
    } catch (err) {
      console.error('Error deleting transaction', err);
    }
  };

  // ---------- LOGIN / REGISTER VIEW ----------
  if (!user) {
    return (
      <div className="app-root auth-root">
        <div className="auth-card">
          <h1 className="app-title">SmartMoney</h1>
          <p className="app-subtitle">Simple personal finance tracker</p>

          <div className="auth-tabs">
            <button
              type="button"
              className={mode === 'login' ? 'tab-button active' : 'tab-button'}
              onClick={() => setMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'tab-button active' : 'tab-button'}
              onClick={() => setMode('register')}
            >
              Register
            </button>
          </div>

          <form className="form" onSubmit={handleAuthSubmit}>
            {mode === 'register' && (
              <div className="form-group">
                <label>Name</label>
                <input
                  name="name"
                  value={authForm.name}
                  onChange={handleAuthChange}
                  placeholder="Your name"
                />
              </div>
            )}
            <div className="form-group">
              <label>Email</label>
              <input
                name="email"
                type="email"
                value={authForm.email}
                onChange={handleAuthChange}
                placeholder="you@example.com"
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                name="password"
                type="password"
                value={authForm.password}
                onChange={handleAuthChange}
                placeholder="••••••••"
              />
            </div>
            {authError && <p className="error-text">{authError}</p>}
            <button type="submit" className="primary-button">
              {mode === 'login' ? 'Login' : 'Register & Login'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ---------- DASHBOARD VIEW ----------
  const incomeValue = Number(summary?.income) || 0;
const expenseValue = Number(summary?.expense) || 0;
const balanceValue = Number(summary?.balance) || 0;


  return (
    <div className="app-root">
      <div className="dashboard-container">
        <header className="dashboard-header">
          <div>
            <h1 className="app-title">SmartMoney</h1>
            <p className="app-subtitle">Track your income &amp; expenses in one place</p>
          </div>
          <div className="user-info">
            <span className="user-name">Hi, {user.name}</span>
            <button className="secondary-button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <main className="dashboard-main">
          {/* Monthly Summary */}
          <section className="card card-full">
            <h2 className="card-title">This Month&apos;s Summary</h2>
            {!summary ? (
              <p className="hint-text">Loading summary...</p>
            ) : (
              <div className="summary-grid">
                <div className="summary-item income">
                  <span className="summary-label">Income</span>
                  <span className="summary-value">${incomeValue.toFixed(2)}</span>
                </div>
                <div className="summary-item expense">
                  <span className="summary-label">Expense</span>
                  <span className="summary-value">${expenseValue.toFixed(2)}</span>
                </div>
                <div className="summary-item balance">
                  <span className="summary-label">Balance</span>
                  <span className="summary-value">${balanceValue.toFixed(2)}</span>
                </div>
              </div>
            )}
          </section>

          {/* Left: Add transaction */}
          <section className="card">
            <h2 className="card-title">Add Transaction</h2>

            {categories.length === 0 && (
              <p className="hint-text">
                No categories found. Make sure your <code>categories</code> table has data.
              </p>
            )}

            <form className="form" onSubmit={handleTxnSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Category</label>
                  <select
                    name="category_id"
                    value={txnForm.category_id}
                    onChange={handleTxnChange}
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.type})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Amount</label>
                  <input
                    name="amount"
                    type="number"
                    step="0.01"
                    value={txnForm.amount}
                    onChange={handleTxnChange}
                    placeholder="0.00"
                  />
                </div>

                <div className="form-group">
                  <label>Type</label>
                  <select name="type" value={txnForm.type} onChange={handleTxnChange}>
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Date</label>
                  <input
                    type="date"
                    name="txn_date"
                    value={txnForm.txn_date}
                    onChange={handleTxnChange}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Description</label>
                <input
                  name="description"
                  value={txnForm.description}
                  onChange={handleTxnChange}
                  placeholder="Optional note"
                />
              </div>

              <div className="form-group checkbox-row">
                <label>
                  <input
                    type="checkbox"
                    name="is_recurring"
                    checked={txnForm.is_recurring}
                    onChange={handleTxnChange}
                  />{' '}
                  Recurring transaction
                </label>
              </div>

              {txnError && <p className="error-text">{txnError}</p>}

              <button type="submit" className="primary-button align-right">
                Save
              </button>
            </form>
          </section>

          {/* Right: Transactions table */}
          <section className="card">
            <h2 className="card-title">Your Transactions</h2>
            {transactions.length === 0 ? (
              <p className="hint-text">No transactions yet. Add one on the left.</p>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Category</th>
                      <th>Type</th>
                      <th>Amount</th>
                      <th>Description</th>
                      <th>Recurring</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((t) => (
                      <tr key={t.id}>
                        <td>{t.txn_date}</td>
                        <td>{t.category_name}</td>
                        <td className={t.type === 'income' ? 'pill income' : 'pill expense'}>
                          {t.type}
                        </td>
                        <td>{t.amount}</td>
                        <td>{t.description}</td>
                        <td>{t.is_recurring ? 'Yes' : 'No'}</td>
                        <td>
                          <button
                            className="danger-button"
                            type="button"
                            onClick={() => handleDeleteTxn(t.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;
