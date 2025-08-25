import React, { useState, useEffect } from 'react';
import { expenseAPI } from '../api';

const ExpenseForm = ({ userId, onExpenseAdded, editingExpense, onCancelEdit }) => {
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const categories = [
    'Food', 'Transportation', 'Entertainment', 
    'Shopping', 'Bills', 'Healthcare', 'Other'
  ];

  // Populate form when editing
  useEffect(() => {
    if (editingExpense) {
      setCategory(editingExpense.category);
      setAmount(editingExpense.amount.toString());
      setDescription(editingExpense.description || '');
    } else {
      resetForm();
    }
  }, [editingExpense]);

  const resetForm = () => {
    setCategory('');
    setAmount('');
    setDescription('');
    setMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!category || !amount) {
      setMessage('Please fill in category and amount');
      return;
    }

    if (parseFloat(amount) <= 0) {
      setMessage('Amount must be greater than 0');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const expenseData = {
        user_id: userId,
        category,
        amount: parseFloat(amount),
        description: description.trim(),
        date: new Date().toISOString().split('T')[0]
      };

      if (editingExpense) {
        // Update existing expense
        await expenseAPI.updateExpense(editingExpense.id, expenseData);
        setMessage('✅ Expense updated successfully!');
      } else {
        // Create new expense
        await expenseAPI.addExpense(expenseData);
        setMessage('✅ Expense added successfully!');
      }

      // Reset form and refresh parent
      resetForm();
      onExpenseAdded();
      
      // Clear success message after 3 seconds
      setTimeout(() => setMessage(''), 3000);
      
    } catch (error) {
      console.error('Error saving expense:', error);
      setMessage(`❌ Error ${editingExpense ? 'updating' : 'adding'} expense. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    resetForm();
    onCancelEdit();
  };

  return (
    <div className="card" style={{
      border: editingExpense ? '2px solid #4299e1' : 'none',
      boxShadow: editingExpense 
        ? '0 4px 20px rgba(66, 153, 225, 0.2)' 
        : '0 4px 20px rgba(0,0,0,0.1)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3 style={{ color: '#333', margin: 0 }}>
          {editingExpense ? '✏️ Edit Expense' : '➕ Add New Expense'}
        </h3>
        {editingExpense && (
          <span style={{ 
            background: '#4299e1', 
            color: 'white', 
            padding: '4px 12px', 
            borderRadius: '16px', 
            fontSize: '0.8rem',
            fontWeight: 'bold'
          }}>
            EDIT MODE
          </span>
        )}
      </div>
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <select
            className="form-control"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
            disabled={loading}
            style={{
              borderColor: editingExpense ? '#4299e1' : '#e2e8f0'
            }}
          >
            <option value="">Select Category</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{getCategoryIcon(cat)} {cat}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <input
            type="number"
            step="0.01"
            min="0.01"
            className="form-control"
            placeholder="Amount in Rupees (e.g., 250.50)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            disabled={loading}
            style={{
              borderColor: editingExpense ? '#4299e1' : '#e2e8f0'
            }}
          />
        </div>
        
        <div className="form-group">
          <input
            type="text"
            className="form-control"
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={loading}
            maxLength={200}
            style={{
              borderColor: editingExpense ? '#4299e1' : '#e2e8f0'
            }}
          />
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            type="submit" 
            className={`btn ${editingExpense ? 'btn-primary' : 'btn-success'}`}
            style={{ flex: 1 }} 
            disabled={loading}
          >
            {loading ? '⏳ Processing...' : (
              editingExpense ? '✏️ Update Expense' : '💰 Add Expense'
            )}
          </button>
          
          {editingExpense && (
            <button
              type="button"
              onClick={handleCancel}
              className="btn btn-secondary"
              disabled={loading}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {message && (
        <div className={`alert ${message.includes('✅') ? 'alert-success' : 'alert-error'}`}>
          {message}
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

export default ExpenseForm;
