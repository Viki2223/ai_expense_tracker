from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_cors import CORS
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import traceback

app = Flask(__name__)
CORS(app, origins=["http://localhost:3000"])

# Configuration
app.config['SECRET_KEY'] = 'your-secret-key-here'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///expenses.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
bcrypt = Bcrypt(app)

# Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Expense(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    category = db.Column(db.String(50), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    description = db.Column(db.String(200))
    date = db.Column(db.String(20))
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'category': self.category,
            'amount': self.amount,
            'description': self.description,
            'date': self.date,
            'timestamp': self.timestamp.isoformat()
        }

# AI Prediction Function (keeping existing)
def generate_ai_prediction(expenses):
    """Generate AI-based expense prediction with detailed analytics"""
    try:
        if len(expenses) == 0:
            return {
                'prediction': 0,
                'confidence': 'none',
                'message': 'No expenses recorded yet. Add some expenses to see AI predictions!',
                'analytics': {
                    'daily_average': 0,
                    'weekly_trend': [],
                    'category_breakdown': {},
                    'spending_pattern': 'no_data'
                }
            }
        
        # Convert to amounts list and create timeline
        amounts = [float(expense.amount) for expense in expenses]
        categories = [expense.category for expense in expenses]
        timestamps = [expense.timestamp for expense in expenses]
        
        # Calculate analytics for charts
        analytics = calculate_expense_analytics(expenses)
        
        if len(amounts) == 1:
            prediction = amounts[0] * 30
            return {
                'prediction': round(prediction, 2),
                'confidence': 'low',
                'message': f'Initial prediction based on 1 expense. Add more data for better accuracy!',
                'analytics': analytics
            }
        
        if len(amounts) < 5:
            avg = sum(amounts) / len(amounts)
            prediction = avg * 30
            return {
                'prediction': round(prediction, 2),
                'confidence': 'low',
                'message': f'Basic prediction from {len(amounts)} expenses. More data will improve accuracy!',
                'analytics': analytics
            }
        
        # Advanced prediction for 5+ expenses
        try:
            df = pd.DataFrame([{
                'amount': expense.amount,
                'timestamp': expense.timestamp,
                'category': expense.category
            } for expense in expenses])
            
            df['timestamp'] = pd.to_datetime(df['timestamp'])
            df = df.sort_values('timestamp')
            
            # Calculate trends
            recent_expenses = amounts[-7:] if len(amounts) >= 7 else amounts
            older_expenses = amounts[:-7] if len(amounts) >= 14 else amounts[:len(amounts)//2] if len(amounts) > 2 else amounts
            
            recent_avg = sum(recent_expenses) / len(recent_expenses)
            older_avg = sum(older_expenses) / len(older_expenses) if older_expenses else recent_avg
            
            # Trend factor
            trend_factor = recent_avg / older_avg if older_avg > 0 else 1.0
            
            # Base prediction on recent trend
            base_prediction = recent_avg * 30
            
            # Apply trend adjustment
            if trend_factor > 1.1:
                prediction = base_prediction * min(trend_factor, 1.5)
                trend_msg = "📈 Spending trend increasing"
            elif trend_factor < 0.9:
                prediction = base_prediction * max(trend_factor, 0.7)
                trend_msg = "📉 Spending trend decreasing"
            else:
                prediction = base_prediction
                trend_msg = "📊 Spending trend stable"
            
            # Category analysis
            category_counts = {}
            for expense in expenses:
                category_counts[expense.category] = category_counts.get(expense.category, 0) + 1
            
            top_category = max(category_counts.items(), key=lambda x: x[1])[0] if category_counts else 'General'
            
            # Confidence calculation
            variance = np.var(amounts) if len(amounts) > 1 else 0
            mean_amount = np.mean(amounts)
            cv = (np.sqrt(variance) / mean_amount) if mean_amount > 0 else 0
            
            if len(amounts) >= 20 and cv < 0.5:
                confidence = 'high'
            elif len(amounts) >= 10 and cv < 0.8:
                confidence = 'medium'
            else:
                confidence = 'low'
            
            message = f"{trend_msg}. Top category: {top_category}. Based on {len(amounts)} expenses."
            
            return {
                'prediction': round(max(prediction, 0), 2),
                'confidence': confidence,
                'message': message,
                'analytics': analytics
            }
            
        except Exception as e:
            print(f"Advanced prediction failed: {e}")
            simple_avg = sum(amounts) / len(amounts)
            return {
                'prediction': round(simple_avg * 30, 2),
                'confidence': 'medium',
                'message': f'AI prediction based on average of {len(amounts)} expenses.',
                'analytics': analytics
            }
            
    except Exception as e:
        print(f"Prediction error: {e}")
        traceback.print_exc()
        return {
            'prediction': 0,
            'confidence': 'error',
            'message': f'Error generating prediction: {str(e)}',
            'analytics': {
                'daily_average': 0,
                'weekly_trend': [],
                'category_breakdown': {},
                'spending_pattern': 'error'
            }
        }

def calculate_expense_analytics(expenses):
    """Calculate detailed analytics for visualization"""
    try:
        if not expenses:
            return {
                'daily_average': 0,
                'weekly_trend': [],
                'category_breakdown': {},
                'spending_pattern': 'no_data',
                'monthly_comparison': []
            }
        
        # Daily average
        total_amount = sum(expense.amount for expense in expenses)
        days_span = (max(expense.timestamp for expense in expenses) - 
                    min(expense.timestamp for expense in expenses)).days or 1
        daily_average = total_amount / max(days_span, 1)
        
        # Weekly trend (last 4 weeks)
        weekly_trend = []
        now = datetime.now()
        for i in range(4):
            week_start = now - timedelta(weeks=i+1)
            week_end = now - timedelta(weeks=i)
            week_expenses = [e for e in expenses if week_start <= e.timestamp <= week_end]
            week_total = sum(e.amount for e in week_expenses)
            weekly_trend.append({
                'week': f'Week {4-i}',
                'amount': round(week_total, 2),
                'count': len(week_expenses)
            })
        
        # Category breakdown
        category_breakdown = {}
        for expense in expenses:
            category = expense.category
            if category in category_breakdown:
                category_breakdown[category] += expense.amount
            else:
                category_breakdown[category] = expense.amount
        
        # Round category amounts
        for category in category_breakdown:
            category_breakdown[category] = round(category_breakdown[category], 2)
        
        # Monthly comparison (last 3 months)
        monthly_comparison = []
        for i in range(3):
            month_start = now.replace(day=1) - timedelta(days=i*30)
            month_end = (month_start + timedelta(days=32)).replace(day=1) - timedelta(days=1)
            month_expenses = [e for e in expenses if month_start <= e.timestamp <= month_end]
            month_total = sum(e.amount for e in month_expenses)
            monthly_comparison.append({
                'month': month_start.strftime('%B'),
                'amount': round(month_total, 2),
                'count': len(month_expenses)
            })
        
        # Determine spending pattern
        if len(expenses) >= 7:
            recent_week = [e for e in expenses if e.timestamp >= now - timedelta(days=7)]
            previous_week = [e for e in expenses if 
                           now - timedelta(days=14) <= e.timestamp < now - timedelta(days=7)]
            
            recent_total = sum(e.amount for e in recent_week)
            previous_total = sum(e.amount for e in previous_week)
            
            if recent_total > previous_total * 1.2:
                spending_pattern = 'increasing'
            elif recent_total < previous_total * 0.8:
                spending_pattern = 'decreasing'
            else:
                spending_pattern = 'stable'
        else:
            spending_pattern = 'insufficient_data'
        
        return {
            'daily_average': round(daily_average, 2),
            'weekly_trend': weekly_trend,
            'category_breakdown': category_breakdown,
            'spending_pattern': spending_pattern,
            'monthly_comparison': monthly_comparison
        }
        
    except Exception as e:
        print(f"Analytics calculation error: {e}")
        return {
            'daily_average': 0,
            'weekly_trend': [],
            'category_breakdown': {},
            'spending_pattern': 'error',
            'monthly_comparison': []
        }

# Routes
@app.route('/api/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')
        
        if not email or not password:
            return jsonify({'error': 'Email and password required'}), 400
        
        if User.query.filter_by(email=email).first():
            return jsonify({'error': 'Email already exists'}), 409
        
        password_hash = bcrypt.generate_password_hash(password).decode('utf-8')
        user = User(email=email, password_hash=password_hash)
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({'message': 'User registered successfully'}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        email = data.get('email')
        password = data.get('password')
        
        user = User.query.filter_by(email=email).first()
        
        if user and bcrypt.check_password_hash(user.password_hash, password):
            return jsonify({'user_id': user.id, 'email': user.email}), 200
        else:
            return jsonify({'error': 'Invalid credentials'}), 401
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# CREATE - Add new expense
@app.route('/api/expenses', methods=['POST'])
def add_expense():
    try:
        data = request.get_json()
        
        required_fields = ['user_id', 'category', 'amount']
        if not all(field in data for field in required_fields):
            return jsonify({'error': 'Missing required fields: user_id, category, amount'}), 400
        
        expense = Expense(
            user_id=int(data['user_id']),
            category=data['category'],
            amount=float(data['amount']),
            description=data.get('description', ''),
            date=data.get('date', datetime.now().strftime('%Y-%m-%d'))
        )
        
        db.session.add(expense)
        db.session.commit()
        
        return jsonify({'message': 'Expense added successfully', 'id': expense.id}), 201
    except Exception as e:
        db.session.rollback()
        print(f"Error adding expense: {e}")
        return jsonify({'error': str(e)}), 500

# READ - Get all expenses for a user
@app.route('/api/expenses/<int:user_id>', methods=['GET'])
def get_expenses(user_id):
    try:
        expenses = Expense.query.filter_by(user_id=user_id).order_by(Expense.timestamp.desc()).all()
        return jsonify([expense.to_dict() for expense in expenses]), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# READ - Get single expense by ID
@app.route('/api/expense/<int:expense_id>', methods=['GET'])
def get_expense(expense_id):
    try:
        expense = Expense.query.get(expense_id)
        if not expense:
            return jsonify({'error': 'Expense not found'}), 404
        
        return jsonify(expense.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# UPDATE - Update existing expense
@app.route('/api/expense/<int:expense_id>', methods=['PUT'])
def update_expense(expense_id):
    try:
        data = request.get_json()
        expense = Expense.query.get(expense_id)
        
        if not expense:
            return jsonify({'error': 'Expense not found'}), 404
        
        # Check if user owns this expense
        if expense.user_id != data.get('user_id'):
            return jsonify({'error': 'Unauthorized to update this expense'}), 403
        
        # Update fields
        expense.category = data.get('category', expense.category)
        expense.amount = float(data.get('amount', expense.amount))
        expense.description = data.get('description', expense.description)
        expense.date = data.get('date', expense.date)
        
        db.session.commit()
        
        return jsonify({
            'message': 'Expense updated successfully', 
            'expense': expense.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"Error updating expense: {e}")
        return jsonify({'error': str(e)}), 500

# DELETE - Delete expense
@app.route('/api/expense/<int:expense_id>', methods=['DELETE'])
def delete_expense(expense_id):
    try:
        data = request.get_json() or {}
        expense = Expense.query.get(expense_id)
        
        if not expense:
            return jsonify({'error': 'Expense not found'}), 404
        
        # Check if user owns this expense
        user_id = data.get('user_id')
        if user_id and expense.user_id != user_id:
            return jsonify({'error': 'Unauthorized to delete this expense'}), 403
        
        db.session.delete(expense)
        db.session.commit()
        
        return jsonify({'message': 'Expense deleted successfully'}), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"Error deleting expense: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/predict/<int:user_id>', methods=['GET'])
def predict_expenses(user_id):
    try:
        print(f"Getting prediction for user {user_id}")
        
        expenses = Expense.query.filter_by(user_id=user_id).order_by(Expense.timestamp.asc()).all()
        print(f"Found {len(expenses)} expenses")
        
        prediction_result = generate_ai_prediction(expenses)
        print(f"Prediction result: {prediction_result}")
        
        return jsonify(prediction_result), 200
        
    except Exception as e:
        print(f"Prediction endpoint error: {e}")
        traceback.print_exc()
        return jsonify({
            'prediction': 0,
            'confidence': 'error',
            'message': f'Failed to generate prediction: {str(e)}',
            'analytics': {
                'daily_average': 0,
                'weekly_trend': [],
                'category_breakdown': {},
                'spending_pattern': 'error'
            }
        }), 200

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.utcnow().isoformat(),
        'database': 'connected'
    }), 200

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        print("Database initialized successfully!")
        print("Server starting on http://localhost:5000")
    
    app.run(debug=True, host='0.0.0.0', port=5000)
