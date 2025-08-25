import React, { useState } from 'react';
import { authAPI } from '../api';

const Login = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!email || !password) {
      setMessage('Please enter both email and password');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      if (isLogin) {
        const response = await authAPI.login(email, password);
        onLogin(response.data);
        setMessage('Login successful!');
      } else {
        await authAPI.register(email, password);
        setMessage('Registration successful! Please login.');
        setIsLogin(true);
        setPassword('');
      }
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.message || 'An error occurred';
      setMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: '400px', margin: '100px auto' }}>
        <h1 style={{ textAlign: 'center', marginBottom: '8px', color: '#667eea', fontSize: '2.5rem' }}>
          💰 AI Expense Tracker
        </h1>
        <p style={{ textAlign: 'center', marginBottom: '32px', color: '#666', fontSize: '16px' }}>
          Smart expense tracking with AI-powered predictions
        </p>
        
        <h2 style={{ textAlign: 'center', marginBottom: '24px', color: '#333' }}>
          {isLogin ? '🔑 Login' : '📝 Register'}
        </h2>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <input
              type="email"
              className="form-control"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>
          <div className="form-group">
            <input
              type="password"
              className="form-control"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
              minLength="6"
            />
          </div>
          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginBottom: '16px' }} 
            disabled={loading}
          >
            {loading ? '⏳ Processing...' : (isLogin ? '🚀 Login' : '✨ Create Account')}
          </button>
        </form>

        <div style={{ textAlign: 'center' }}>
          <button 
            type="button" 
            className="btn btn-secondary"
            onClick={() => {
              setIsLogin(!isLogin);
              setMessage('');
              setPassword('');
            }}
            disabled={loading}
          >
            {isLogin ? '📝 Need an account? Register here' : '🔑 Already have account? Login here'}
          </button>
        </div>

        {message && (
          <div className={`alert ${message.includes('success') ? 'alert-success' : 'alert-error'}`}>
            {message}
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
