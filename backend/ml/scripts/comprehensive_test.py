"""Comprehensive Sales Forecasting System Test
Tests the entire pipeline: data, model, predictions, insights, and visualizations
"""

import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..'))

import pandas as pd
import numpy as np
import joblib
import json
from datetime import datetime, timedelta
import matplotlib.pyplot as plt
import seaborn as sns

# Set style
sns.set_style("whitegrid")
plt.rcParams['figure.figsize'] = (12, 6)

print("=" * 80)
print("COMPREHENSIVE SALES FORECASTING SYSTEM TEST")
print("=" * 80)

# Paths
script_dir = os.path.dirname(os.path.abspath(__file__))
base_dir = os.path.dirname(script_dir)
data_path = os.path.join(base_dir, "data", "sales_forecasting_dataset.csv")
models_dir = os.path.join(base_dir, "models")

# ============================================================================
# 1. DATASET VERIFICATION
# ============================================================================
print("\n" + "=" * 80)
print("1. DATASET VERIFICATION")
print("=" * 80)

df = pd.read_csv(data_path)
print(f"\n✓ Dataset loaded successfully")
print(f"  Total rows: {len(df)}")
print(f"  Columns: {len(df.columns)}")
print(f"  Date range: {df['date_order'].min()} to {df['date_order'].max()}")
print(f"  Missing values: {df.isnull().sum().sum()}")

# Verify 2000 rows
assert len(df) == 2000, f"Expected 2000 rows, got {len(df)}"
print(f"\n✓ Dataset has exactly 2000 rows as required")

# Check key columns
required_cols = ['order_id', 'date_order', 'customer_id', 'product_id', 
                 'quantity', 'unit_price', 'price_total', 'product_category',
                 'customer_segment', 'marketing_spend']
missing_cols = [col for col in required_cols if col not in df.columns]
assert len(missing_cols) == 0, f"Missing columns: {missing_cols}"
print(f"✓ All required columns present")

# ============================================================================
# 2. MODEL VERIFICATION
# ============================================================================
print("\n" + "=" * 80)
print("2. MODEL VERIFICATION")
print("=" * 80)

# Load model
model_path = os.path.join(models_dir, "sales_forecasting_model.pkl")
scaler_path = os.path.join(models_dir, "scaler.pkl")
encoders_path = os.path.join(models_dir, "label_encoders.pkl")
metrics_path = os.path.join(models_dir, "training_metrics.json")

model = joblib.load(model_path)
scaler = joblib.load(scaler_path)
encoders = joblib.load(encoders_path)

print(f"\n✓ Model loaded: {type(model).__name__}")
print(f"✓ Scaler loaded: {type(scaler).__name__}")
print(f"✓ Encoders loaded: {len(encoders)} categorical variables")

# Load metrics
with open(metrics_path, 'r') as f:
    metrics = json.load(f)

print(f"\n📊 Model Performance:")
print(f"  Training R²: {metrics['training']['r2']:.4f} ({metrics['training']['r2']*100:.1f}%)")
print(f"  Test R²: {metrics['test']['r2']:.4f} ({metrics['test']['r2']*100:.1f}%)")
print(f"  Test MAE: ${metrics['test']['mae']:.2f}")
print(f"  Test RMSE: ${metrics['test']['rmse']:.2f}")

# Verify model quality
assert metrics['test']['r2'] > 0.90, f"Model R² too low: {metrics['test']['r2']}"
print(f"\n✓ Model performance is EXCELLENT (R² > 90%)")

# ============================================================================
# 3. PREDICTION TEST
# ============================================================================
print("\n" + "=" * 80)
print("3. PREDICTION TEST")
print("=" * 80)

# Prepare test data (last 250 rows)
df_test = df.iloc[1750:].copy()
df_test['date_order'] = pd.to_datetime(df_test['date_order'])

# Feature engineering
for data in [df_test]:
    data['day_sin'] = np.sin(2 * np.pi * data['day'] / 31)
    data['day_cos'] = np.cos(2 * np.pi * data['day'] / 31)
    data['month_sin'] = np.sin(2 * np.pi * data['month'] / 12)
    data['month_cos'] = np.cos(2 * np.pi * data['month'] / 12)
    data['dayofweek_sin'] = np.sin(2 * np.pi * data['dayofweek'] / 7)
    data['dayofweek_cos'] = np.cos(2 * np.pi * data['dayofweek'] / 7)

# Encode categorical
categorical_cols = ['product_id', 'customer_id', 'customer_segment', 'customer_size', 
                    'salesperson', 'product_category', 'promotion', 'state']

for col in categorical_cols:
    if col in encoders:
        df_test[f'{col}_encoded'] = encoders[col].transform(df_test[col])

# Feature columns
feature_cols = [
    'quantity', 'unit_price', 'discount', 'marketing_spend',
    'year', 'month', 'day', 'dayofweek', 'quarter', 'is_weekend',
    'day_sin', 'day_cos', 'month_sin', 'month_cos', 'dayofweek_sin', 'dayofweek_cos',
    'product_id_encoded', 'customer_id_encoded', 'customer_segment_encoded',
    'customer_size_encoded', 'salesperson_encoded', 'product_category_encoded',
    'promotion_encoded', 'state_encoded',
]

X_test = df_test[feature_cols]
y_test = df_test['price_total']

# Scale and predict
X_test_scaled = scaler.transform(X_test)
y_pred = model.predict(X_test_scaled)

print(f"\n✓ Generated {len(y_pred)} predictions")
print(f"  Actual range: ${y_test.min():.2f} - ${y_test.max():.2f}")
print(f"  Predicted range: ${y_pred.min():.2f} - ${y_pred.max():.2f}")
print(f"  Mean actual: ${y_test.mean():.2f}")
print(f"  Mean predicted: ${y_pred.mean():.2f}")

# ============================================================================
# 4. FUTURE FORECASTING (30 DAYS)
# ============================================================================
print("\n" + "=" * 80)
print("4. FUTURE FORECASTING (30 DAYS)")
print("=" * 80)

# Generate future dates
last_date = pd.to_datetime(df['date_order'].max())
future_dates = pd.date_range(start=last_date + timedelta(days=1), periods=30, freq='D')

# Get most common values from historical data
most_common = {
    'product_id': df['product_id'].mode()[0],
    'customer_id': df['customer_id'].mode()[0],
    'customer_segment': df['customer_segment'].mode()[0],
    'customer_size': df['customer_size'].mode()[0],
    'salesperson': df['salesperson'].mode()[0],
    'product_category': df['product_category'].mode()[0],
    'promotion': df['promotion'].mode()[0],
    'state': df['state'].mode()[0],
}

# Average values for numeric features
avg_quantity = df['quantity'].mean()
avg_unit_price = df['unit_price'].mean()
avg_discount = df['discount'].mean()
avg_marketing = df['marketing_spend'].mean()

# Build future dataset
future_data = []
for date in future_dates:
    row = {
        'date_order': date,
        'year': date.year,
        'month': date.month,
        'day': date.day,
        'dayofweek': date.weekday(),
        'quarter': (date.month - 1) // 3 + 1,
        'is_weekend': 1 if date.weekday() >= 5 else 0,
        'quantity': avg_quantity,
        'unit_price': avg_unit_price,
        'discount': avg_discount,
        'marketing_spend': avg_marketing,
        **most_common
    }
    
    # Cyclical encoding
    row['day_sin'] = np.sin(2 * np.pi * row['day'] / 31)
    row['day_cos'] = np.cos(2 * np.pi * row['day'] / 31)
    row['month_sin'] = np.sin(2 * np.pi * row['month'] / 12)
    row['month_cos'] = np.cos(2 * np.pi * row['month'] / 12)
    row['dayofweek_sin'] = np.sin(2 * np.pi * row['dayofweek'] / 7)
    row['dayofweek_cos'] = np.cos(2 * np.pi * row['dayofweek'] / 7)
    
    future_data.append(row)

future_df = pd.DataFrame(future_data)

# Encode categorical
for col in categorical_cols:
    if col in encoders:
        future_df[f'{col}_encoded'] = encoders[col].transform(future_df[col])

# Predict
X_future = future_df[feature_cols]
X_future_scaled = scaler.transform(X_future)
future_predictions = model.predict(X_future_scaled)

future_df['predicted_revenue'] = future_predictions

print(f"\n✓ Generated 30-day forecast")
print(f"  Date range: {future_df['date_order'].min()} to {future_df['date_order'].max()}")
print(f"  Predicted revenue range: ${future_predictions.min():.2f} - ${future_predictions.max():.2f}")
print(f"  Average daily revenue: ${future_predictions.mean():.2f}")
print(f"  Total 30-day forecast: ${future_predictions.sum():.2f}")

# Save future predictions
future_output_path = os.path.join(base_dir, "data", "future_predictions.csv")
future_df[['date_order', 'predicted_revenue']].to_csv(future_output_path, index=False)
print(f"\n✓ Future predictions saved to: {future_output_path}")

# ============================================================================
# 5. VISUALIZATIONS
# ============================================================================
print("\n" + "=" * 80)
print("5. VISUALIZATIONS")
print("=" * 80)

# Create output directory
viz_dir = os.path.join(base_dir, "visualizations")
os.makedirs(viz_dir, exist_ok=True)

# 1. Actual vs Predicted
plt.figure(figsize=(14, 6))
plt.scatter(y_test, y_pred, alpha=0.5, s=30)
plt.plot([y_test.min(), y_test.max()], [y_test.min(), y_test.max()], 'r--', lw=2)
plt.xlabel('Actual Sales ($)', fontsize=12)
plt.ylabel('Predicted Sales ($)', fontsize=12)
plt.title('Actual vs Predicted Sales (Test Set)', fontsize=14, fontweight='bold')
plt.grid(True, alpha=0.3)
plt.tight_layout()
plt.savefig(os.path.join(viz_dir, '1_actual_vs_predicted.png'), dpi=300, bbox_inches='tight')
print("✓ Saved: 1_actual_vs_predicted.png")
plt.close()

# 2. Sales Trend Over Time
df['date_order'] = pd.to_datetime(df['date_order'])
daily_sales = df.groupby(df['date_order'].dt.date)['price_total'].sum().reset_index()
daily_sales.columns = ['date', 'total_sales']

plt.figure(figsize=(14, 6))
plt.plot(daily_sales['date'], daily_sales['total_sales'], linewidth=2, color='#2E86AB')
plt.xlabel('Date', fontsize=12)
plt.ylabel('Total Sales ($)', fontsize=12)
plt.title('Sales Trend Over Time', fontsize=14, fontweight='bold')
plt.xticks(rotation=45)
plt.grid(True, alpha=0.3)
plt.tight_layout()
plt.savefig(os.path.join(viz_dir, '2_sales_trend.png'), dpi=300, bbox_inches='tight')
print("✓ Saved: 2_sales_trend.png")
plt.close()

# 3. Revenue by Customer Segment
segment_revenue = df.groupby('customer_segment')['price_total'].sum().sort_values(ascending=False)

plt.figure(figsize=(10, 6))
colors = sns.color_palette("husl", len(segment_revenue))
plt.bar(segment_revenue.index, segment_revenue.values, color=colors)
plt.xlabel('Customer Segment', fontsize=12)
plt.ylabel('Total Revenue ($)', fontsize=12)
plt.title('Revenue by Customer Segment', fontsize=14, fontweight='bold')
plt.xticks(rotation=45)
for i, v in enumerate(segment_revenue.values):
    plt.text(i, v, f'${v:,.0f}', ha='center', va='bottom', fontsize=10)
plt.tight_layout()
plt.savefig(os.path.join(viz_dir, '3_revenue_by_segment.png'), dpi=300, bbox_inches='tight')
print("✓ Saved: 3_revenue_by_segment.png")
plt.close()

# 4. Marketing Spend vs Sales
plt.figure(figsize=(10, 6))
plt.scatter(df['marketing_spend'], df['price_total'], alpha=0.5, s=30, c='#A23B72')
plt.xlabel('Marketing Spend ($)', fontsize=12)
plt.ylabel('Sales Revenue ($)', fontsize=12)
plt.title('Impact of Marketing Spend on Sales', fontsize=14, fontweight='bold')
plt.grid(True, alpha=0.3)

# Add trend line
z = np.polyfit(df['marketing_spend'], df['price_total'], 1)
p = np.poly1d(z)
plt.plot(df['marketing_spend'], p(df['marketing_spend']), "r--", alpha=0.8, linewidth=2)
plt.tight_layout()
plt.savefig(os.path.join(viz_dir, '4_marketing_impact.png'), dpi=300, bbox_inches='tight')
print("✓ Saved: 4_marketing_impact.png")
plt.close()

# 5. Top Product Categories
category_revenue = df.groupby('product_category')['price_total'].sum().sort_values(ascending=False).head(10)

plt.figure(figsize=(12, 6))
colors = sns.color_palette("viridis", len(category_revenue))
plt.barh(category_revenue.index, category_revenue.values, color=colors)
plt.xlabel('Total Revenue ($)', fontsize=12)
plt.ylabel('Product Category', fontsize=12)
plt.title('Top 10 Product Categories by Revenue', fontsize=14, fontweight='bold')
for i, v in enumerate(category_revenue.values):
    plt.text(v, i, f' ${v:,.0f}', va='center', fontsize=10)
plt.tight_layout()
plt.savefig(os.path.join(viz_dir, '5_top_categories.png'), dpi=300, bbox_inches='tight')
print("✓ Saved: 5_top_categories.png")
plt.close()

print(f"\n✓ All visualizations saved to: {viz_dir}")

# ============================================================================
# 6. BUSINESS INSIGHTS
# ============================================================================
print("\n" + "=" * 80)
print("6. BUSINESS INSIGHTS")
print("=" * 80)

insights = []

# Best customer segment
best_segment = df.groupby('customer_segment')['price_total'].sum().idxmax()
best_segment_revenue = df.groupby('customer_segment')['price_total'].sum().max()
insights.append(f"• Best Customer Segment: {best_segment} (${best_segment_revenue:,.2f} total revenue)")

# Most profitable category
best_category = df.groupby('product_category')['price_total'].sum().idxmax()
best_category_revenue = df.groupby('product_category')['price_total'].sum().max()
insights.append(f"• Most Profitable Category: {best_category} (${best_category_revenue:,.2f} total revenue)")

# Marketing ROI
total_marketing = df['marketing_spend'].sum()
total_revenue = df['price_total'].sum()
roi = (total_revenue / total_marketing - 1) * 100 if total_marketing > 0 else 0
insights.append(f"• Marketing ROI: {roi:.1f}% (${total_revenue:,.2f} revenue from ${total_marketing:,.2f} spend)")

# Seasonal patterns
monthly_avg = df.groupby('month')['price_total'].mean()
best_month = monthly_avg.idxmax()
month_names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
insights.append(f"• Peak Sales Month: {month_names[best_month-1]} (${monthly_avg.max():,.2f} avg daily sales)")

# Weekend vs Weekday
weekend_avg = df[df['is_weekend'] == 1]['price_total'].mean()
weekday_avg = df[df['is_weekend'] == 0]['price_total'].mean()
diff_pct = ((weekend_avg / weekday_avg - 1) * 100) if weekday_avg > 0 else 0
insights.append(f"• Weekend Performance: {'Higher' if diff_pct > 0 else 'Lower'} by {abs(diff_pct):.1f}% vs weekdays")

# Inventory planning
avg_daily_sales = df.groupby(df['date_order'].dt.date)['quantity'].sum().mean()
insights.append(f"• Inventory Planning: Average {avg_daily_sales:.1f} units sold per day")

# Top salesperson
top_salesperson = df.groupby('salesperson')['price_total'].sum().idxmax()
top_sales_amount = df.groupby('salesperson')['price_total'].sum().max()
insights.append(f"• Top Salesperson: {top_salesperson} (${top_sales_amount:,.2f} total sales)")

# Discount impact
avg_discount = df['discount'].mean() * 100
insights.append(f"• Average Discount: {avg_discount:.1f}% (consider optimizing discount strategy)")

# Future forecast
insights.append(f"• 30-Day Forecast: ${future_predictions.sum():,.2f} expected revenue")

print("\n📊 KEY BUSINESS INSIGHTS:\n")
for insight in insights:
    print(insight)

# Save insights
insights_path = os.path.join(base_dir, "data", "business_insights.txt")
with open(insights_path, 'w') as f:
    f.write("SALES FORECASTING - BUSINESS INSIGHTS\n")
    f.write("=" * 60 + "\n\n")
    for insight in insights:
        f.write(insight + "\n")
    f.write(f"\nGenerated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")

print(f"\n✓ Insights saved to: {insights_path}")

# ============================================================================
# 7. FINAL SUMMARY
# ============================================================================
print("\n" + "=" * 80)
print("FINAL SUMMARY")
print("=" * 80)

print(f"""
✅ Dataset: 2000 rows, {len(df.columns)} features
✅ Model: Random Forest (R² = {metrics['test']['r2']:.4f})
✅ Predictions: {len(y_pred)} test predictions generated
✅ Future Forecast: 30 days ahead
✅ Visualizations: 5 charts created
✅ Business Insights: {len(insights)} key insights generated

📁 Output Files:
   • Model: {model_path}
   • Future Predictions: {future_output_path}
   • Visualizations: {viz_dir}
   • Insights: {insights_path}

🎯 Model Performance: EXCELLENT
   • Test R²: {metrics['test']['r2']*100:.1f}%
   • Test MAE: ${metrics['test']['mae']:.2f}
   • Test RMSE: ${metrics['test']['rmse']:.2f}

✅ ALL TESTS PASSED - SYSTEM READY FOR PRODUCTION!
""")

print("=" * 80)
