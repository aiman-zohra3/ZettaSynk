"""Sales Forecasting Model Training
Trains a Random Forest model on synthetic sales data
"""

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
import joblib
import json
from datetime import datetime
import os

# Get base directory (backend/ml/scripts -> backend/ml)
script_dir = os.path.dirname(os.path.abspath(__file__))
base_dir = os.path.dirname(script_dir)  # backend/ml

# Paths
DATA_PATH = os.path.join(base_dir, "data", "sales_forecasting_dataset.csv")
MODEL_DIR = os.path.join(base_dir, "models")
os.makedirs(MODEL_DIR, exist_ok=True)

print("=" * 80)
print("SALES FORECASTING MODEL TRAINING")
print("=" * 80)

# Load dataset
print("\n1. Loading dataset...")
df = pd.read_csv(DATA_PATH)
print(f"   Total rows: {len(df)}")
print(f"   Columns: {list(df.columns)}")

# Split: first 1750 train, last 250 test (as specified)
print("\n2. Splitting dataset (chronological)...")
df_train = df.iloc[:1750].copy()
df_test = df.iloc[1750:].copy()
print(f"   Training set: {len(df_train)} rows")
print(f"   Test set: {len(df_test)} rows")

# Feature Engineering
print("\n3. Feature engineering...")

# Convert date_order to datetime
df_train['date_order'] = pd.to_datetime(df_train['date_order'])
df_test['date_order'] = pd.to_datetime(df_test['date_order'])

# Extract temporal features (some already exist, let's ensure we have them)
for data in [df_train, df_test]:
    data['day_sin'] = np.sin(2 * np.pi * data['day'] / 31)
    data['day_cos'] = np.cos(2 * np.pi * data['day'] / 31)
    data['month_sin'] = np.sin(2 * np.pi * data['month'] / 12)
    data['month_cos'] = np.cos(2 * np.pi * data['month'] / 12)
    data['dayofweek_sin'] = np.sin(2 * np.pi * data['dayofweek'] / 7)
    data['dayofweek_cos'] = np.cos(2 * np.pi * data['dayofweek'] / 7)

# Define categorical columns to encode
categorical_cols = ['product_id', 'customer_id', 'customer_segment', 'customer_size', 
                    'salesperson', 'product_category', 'promotion', 'state']

# Label encode categorical variables
print(f"   Encoding categorical columns: {categorical_cols}")
label_encoders = {}
for col in categorical_cols:
    le = LabelEncoder()
    # Fit on combined data to ensure same encoding
    combined = pd.concat([df_train[col], df_test[col]], axis=0)
    le.fit(combined)
    df_train[f'{col}_encoded'] = le.transform(df_train[col])
    df_test[f'{col}_encoded'] = le.transform(df_test[col])
    label_encoders[col] = le
    print(f"     {col}: {len(le.classes_)} unique values")

# Define feature columns
feature_cols = [
    # Numeric features
    'quantity', 'unit_price', 'discount', 'marketing_spend',
    'year', 'month', 'day', 'dayofweek', 'quarter', 'is_weekend',
    # Cyclical encoding
    'day_sin', 'day_cos', 'month_sin', 'month_cos', 'dayofweek_sin', 'dayofweek_cos',
    # Encoded categorical
    'product_id_encoded', 'customer_id_encoded', 'customer_segment_encoded',
    'customer_size_encoded', 'salesperson_encoded', 'product_category_encoded',
    'promotion_encoded', 'state_encoded',
]

X_train = df_train[feature_cols]
y_train = df_train['price_total']  # Target: total revenue per line

X_test = df_test[feature_cols]
y_test = df_test['price_total']

print(f"\n   Training features shape: {X_train.shape}")
print(f"   Test features shape: {X_test.shape}")

# Feature scaling (optional for tree-based models, but helpful for consistency)
print("\n4. Scaling features...")
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

# Model Training
print("\n5. Training Random Forest model...")
model = RandomForestRegressor(
    n_estimators=200,
    max_depth=20,
    min_samples_split=5,
    min_samples_leaf=2,
    random_state=42,
    n_jobs=-1
)

model.fit(X_train_scaled, y_train)
print("   Model trained successfully!")

# Predictions
print("\n6. Evaluating model...")
y_pred_train = model.predict(X_train_scaled)
y_pred_test = model.predict(X_test_scaled)

# Calculate metrics
def calculate_metrics(y_true, y_pred, set_name="Train"):
    mae = mean_absolute_error(y_true, y_pred)
    rmse = np.sqrt(mean_squared_error(y_true, y_pred))
    r2 = r2_score(y_true, y_pred)
    print(f"\n   {set_name} Set Metrics:")
    print(f"     MAE:  ${mae:.2f}")
    print(f"     RMSE: ${rmse:.2f}")
    print(f"     R²:   {r2:.4f} ({r2*100:.1f}% variance explained)")
    return {"mae": round(mae, 2), "rmse": round(rmse, 2), "r2": round(r2, 4)}

train_metrics = calculate_metrics(y_train, y_pred_train, "Training")
test_metrics = calculate_metrics(y_test, y_pred_test, "Test")

# Feature Importance
print("\n7. Top 10 Feature Importances:")
importances = model.feature_importances_
feature_importance = pd.DataFrame({
    'feature': feature_cols,
    'importance': importances
}).sort_values('importance', ascending=False)
print(feature_importance.head(10).to_string(index=False))

# Save model and preprocessing objects
print(f"\n8. Saving model and artifacts...")

model_path = os.path.join(MODEL_DIR, "sales_forecasting_model.pkl")
joblib.dump(model, model_path)
print(f"   Model saved: {model_path}")

scaler_path = os.path.join(MODEL_DIR, "scaler.pkl")
joblib.dump(scaler, scaler_path)
print(f"   Scaler saved: {scaler_path}")

encoders_path = os.path.join(MODEL_DIR, "label_encoders.pkl")
joblib.dump(label_encoders, encoders_path)
print(f"   Encoders saved: {encoders_path}")

# Save feature columns
feature_cols_path = os.path.join(MODEL_DIR, "feature_columns.json")
with open(feature_cols_path, 'w') as f:
    json.dump(feature_cols, f)
print(f"   Feature columns saved: {feature_cols_path}")

# Save metrics
metrics_path = os.path.join(MODEL_DIR, "training_metrics.json")
metrics = {
    "training": train_metrics,
    "test": test_metrics,
    "trained_at": datetime.now().isoformat(),
    "dataset_rows": len(df),
    "train_rows": len(df_train),
    "test_rows": len(df_test),
    "top_features": feature_importance.head(10).to_dict('records')
}
with open(metrics_path, 'w') as f:
    json.dump(metrics, f, indent=2)
print(f"   Metrics saved: {metrics_path}")

print("\n" + "=" * 80)
print("TRAINING COMPLETE!")
print("=" * 80)
print(f"\nModel Performance Summary:")
print(f"  Test R² Score: {test_metrics['r2']*100:.1f}%")
print(f"  Test MAE: ${test_metrics['mae']:.2f}")
print(f"  Test RMSE: ${test_metrics['rmse']:.2f}")
print(f"\nModel artifacts saved in: {MODEL_DIR}")
print("\nNext: Update forecasting_service.py to load this model.")
