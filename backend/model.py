import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from datetime import datetime, timedelta

def create_prediction_model(expenses_df):
    """
    Simple AI model to predict future expenses based on historical data
    """
    try:
        # Ensure we have the required columns
        if expenses_df.empty or 'amount' not in expenses_df.columns:
            return 0
        
        # Sort by timestamp
        expenses_df = expenses_df.sort_values('timestamp')
        
        # Create features
        expenses_df['day_of_week'] = expenses_df['timestamp'].dt.dayofweek
        expenses_df['day_of_month'] = expenses_df['timestamp'].dt.day
        expenses_df['month'] = expenses_df['timestamp'].dt.month
        
        # Group by day and sum amounts
        daily_expenses = expenses_df.groupby(expenses_df['timestamp'].dt.date)['amount'].sum().reset_index()
        daily_expenses['timestamp'] = pd.to_datetime(daily_expenses['timestamp'])
        
        if len(daily_expenses) < 3:
            # Not enough data for ML, return simple average
            return expenses_df['amount'].mean()
        
        # Create time-based features for prediction
        daily_expenses['days_since_start'] = (daily_expenses['timestamp'] - daily_expenses['timestamp'].min()).dt.days
        daily_expenses['day_of_week'] = daily_expenses['timestamp'].dt.dayofweek
        
        # Prepare features and target
        X = daily_expenses[['days_since_start', 'day_of_week']].values
        y = daily_expenses['amount'].values
        
        # Train simple linear regression
        model = LinearRegression()
        model.fit(X, y)
        
        # Predict next 30 days
        last_day = daily_expenses['days_since_start'].max()
        future_days = np.arange(last_day + 1, last_day + 31)
        
        predictions = []
        for day in future_days:
            # Assume varied day of week pattern
            for dow in range(7):
                if len(predictions) < 30:
                    pred = model.predict([[day + len(predictions)//7, dow]])[0]
                    predictions.append(max(0, pred))  # Ensure non-negative
        
        # Return average predicted daily expense * 30
        avg_daily_prediction = np.mean(predictions[:30])
        monthly_prediction = avg_daily_prediction * 30
        
        return monthly_prediction
        
    except Exception as e:
        print(f"Prediction error: {e}")
        # Fallback to simple average
        return expenses_df['amount'].mean() if not expenses_df.empty else 0
