import React, { useState, useEffect } from 'react';
import { expenseAPI } from '../api';
import ExpenseForm from './ExpenseForm';
import Prediction from './Prediction';

const Dashboard = ({ user, onLogout }) => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    thisMonth: 0,
    count: 0
  });

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const response = await expenseAPI.getExpenses(user.user_id);
      const expenseData = response.data;
      setExpenses(expenseData);
      
      // Calculate stats
      const total = expenseData.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
      const thisMonth = expenseData.filter(expense => {
        const expenseDate = new Date(expense.timestamp);
        const now = new Date();
        return expenseDate.getMonth() === now.getMonth() && expenseDate.getFullYear() === now.getFullYear();
      }).reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
      
      setStats({
        total: total,
        thisMonth: thisMonth,
        count: expenseData.length
      });
    } catch (error) {
      console.error('Error loading expenses:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, [user.user_id]);

  const handleExpenseAdded = () => {
    loadExpenses();
    setEditingExpense(null);
  };

  const handleEditExpense = (expense) => {
    setEditingExpense(expense);
  };

  const handleCancelEdit = () => {
    setEditingExpense(null);
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      await expenseAPI.deleteExpense(expenseId, user.user_id);
      setDeleteConfirm(null);
      loadExpenses();
    } catch (error) {
      console.error('Error deleting expense:', error);
      alert('Failed to delete expense. Please try again.');
    }
  };

  const formatRupees = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  return (
    <div className="container">
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '32px',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <h1 style={{ color: 'white', fontSize: '2rem', marginBottom: '4px' }}>
            Welcome back! 👋
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '1.1rem' }}>
            {user.email}
          </p>
        </div>
        <button className="btn btn-secondary" onClick={onLogout}>
          🚪 Logout
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid" style={{ marginBottom: '32px' }}>
        <div className="card" style={{ background: 'linear-gradient(135deg, #667eea, #764ba2)', color: 'white' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '8px', opacity: 0.9 }}>💰 Total Expenses</h3>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '4px' }}>
            {formatRupees(stats.total)}
          </h2>
          <p style={{ opacity: 0.8 }}>{stats.count} transactions</p>
        </div>

        <div className="card" style={{ background: 'linear-gradient(135deg, #48bb78, #38a169)', color: 'white' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '8px', opacity: 0.9 }}>📅 This Month</h3>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '4px' }}>
            {formatRupees(stats.thisMonth)}
          </h2>
          <p style={{ opacity: 0.8 }}>Current month spending</p>
        </div>

        <Prediction userId={user.user_id} onRefresh={loadExpenses} />
      </div>

      {/* Main Content */}
      <div className="grid">
        <ExpenseForm 
          userId={user.user_id} 
          onExpenseAdded={handleExpenseAdded}
          editingExpense={editingExpense}
          onCancelEdit={handleCancelEdit}
        />
        
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ color: '#333', margin: 0 }}>📊 Your Expenses</h3>
            {editingExpense && (
              <button 
                className="btn btn-secondary" 
                onClick={handleCancelEdit}
                style={{ padding: '6px 12px', fontSize: '0.9rem' }}
              >
                Cancel Edit
              </button>
            )}
          </div>
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
              <p>📊 Loading expenses...</p>
            </div>
          ) : expenses.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
              <p style={{ fontSize: '48px', marginBottom: '16px' }}>🎯</p>
              <p>No expenses recorded yet!</p>
              <p>Add your first expense to get started with AI predictions.</p>
            </div>
          ) : (
            <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
              {expenses.map((expense, index) => (
                <div 
                  key={expense.id || index} 
                  className="expense-item"
                  style={{
                    backgroundColor: editingExpense?.id === expense.id ? '#e6f3ff' : 'transparent',
                    border: editingExpense?.id === expense.id ? '2px solid #4299e1' : 'none',
                    borderRadius: editingExpense?.id === expense.id ? '8px' : '0'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <strong style={{ color: '#333', fontSize: '1.1rem' }}>
                        {getCategoryIcon(expense.category)} {expense.category}
                      </strong>
                      {editingExpense?.id === expense.id && (
                        <span style={{ 
                          background: '#4299e1', 
                          color: 'white', 
                          padding: '2px 8px', 
                          borderRadius: '12px', 
                          fontSize: '0.75rem' 
                        }}>
                          EDITING
                        </span>
                      )}
                    </div>
                    {expense.description && (
                      <div style={{ color: '#666', fontSize: '0.9rem', marginBottom: '4px' }}>
                        {expense.description}
                      </div>
                    )}
                    <div style={{ color: '#888', fontSize: '0.8rem' }}>
                      {new Date(expense.timestamp).toLocaleDateString('en-IN', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ color: '#e53e3e', fontSize: '1.3rem' }}>
                        {formatRupees(parseFloat(expense.amount))}
                      </strong>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleEditExpense(expense)}
                        style={{
                          background: '#4299e1',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '6px 8px',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          transition: 'background 0.2s ease'
                        }}
                        onMouseOver={(e) => e.target.style.background = '#3182ce'}
                        onMouseOut={(e) => e.target.style.background = '#4299e1'}
                        title="Edit expense"
                      >
                        ✏️ Edit
                      </button>
                      
                      <button
                        onClick={() => setDeleteConfirm(expense)}
                        style={{
                          background: '#e53e3e',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '6px 8px',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          transition: 'background 0.2s ease'
                        }}
                        onMouseOver={(e) => e.target.style.background = '#c53030'}
                        onMouseOut={(e) => e.target.style.background = '#e53e3e'}
                        title="Delete expense"
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            maxWidth: '400px',
            width: '90%',
            textAlign: 'center'
          }}>
            <h3 style={{ color: '#e53e3e', marginBottom: '16px' }}>🗑️ Delete Expense</h3>
            <p style={{ marginBottom: '8px', color: '#333' }}>
              Are you sure you want to delete this expense?
            </p>
            <div style={{ 
              background: '#f7f7f7', 
              padding: '12px', 
              borderRadius: '8px', 
              margin: '16px 0' 
            }}>
              <strong>{getCategoryIcon(deleteConfirm.category)} {deleteConfirm.category}</strong>
              <br />
              <span style={{ color: '#e53e3e', fontSize: '1.2rem', fontWeight: 'bold' }}>
                {formatRupees(deleteConfirm.amount)}
              </span>
              {deleteConfirm.description && (
                <>
                  <br />
                  <small style={{ color: '#666' }}>{deleteConfirm.description}</small>
                </>
              )}
            </div>
            <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '20px' }}>
              This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteExpense(deleteConfirm.id)}
                style={{
                  background: '#e53e3e',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '12px 24px',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper function for category icons
const getCategoryIcon = (category) => {
  const icons = {
    'Food': '🍽️',
    'Transportation': '🚗',
    'Entertainment': '🎬',
    'Shopping': '🛒',
    'Bills': '📄',
    'Healthcare': '🏥',
    'Other': '📝'
  };
  return icons[category] || '💰';
};

export default Dashboard;
