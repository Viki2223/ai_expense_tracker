"""
Script to train and save ML model (for future enhancement)
"""
import joblib
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split

def train_and_save_model():
    # This is a placeholder for training a more sophisticated model
    # For now, we'll create a simple model
    
    model = RandomForestRegressor(n_estimators=100, random_state=42)
    
    # Save the model
    joblib.dump(model, 'expense_model.pkl')
    print("Model saved as expense_model.pkl")

if __name__ == "__main__":
    train_and_save_model()
