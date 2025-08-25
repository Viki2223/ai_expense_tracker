import axios from 'axios';

const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? '/api' 
  : 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (email, password) => api.post('/register', { email, password }),
  login: (email, password) => api.post('/login', { email, password }),
};

export const expenseAPI = {
  // CREATE - Add new expense
  addExpense: (expenseData) => api.post('/expenses', expenseData),
  
  // READ - Get all expenses for user
  getExpenses: (userId) => api.get(`/expenses/${userId}`),
  
  // READ - Get single expense
  getExpense: (expenseId) => api.get(`/expense/${expenseId}`),
  
  // UPDATE - Update expense
  updateExpense: (expenseId, expenseData) => api.put(`/expense/${expenseId}`, expenseData),
  
  // DELETE - Delete expense
  deleteExpense: (expenseId, userId) => api.delete(`/expense/${expenseId}`, { 
    data: { user_id: userId } 
  }),
  
  // AI Prediction
  getPrediction: (userId) => api.get(`/predict/${userId}`),
};

export const healthAPI = {
  check: () => api.get('/health'),
};

export default api;
