"""Synthetic Sales Dataset Generator
Generates 2000 rows of realistic sales data matching Odoo schema
"""

import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import random

# Set seed for reproducibility
np.random.seed(42)
random.seed(42)

# Configuration
NUM_ROWS = 2000
START_DATE = datetime(2025, 1, 1)
END_DATE = datetime(2026, 4, 30)

# Define product catalog with realistic categories and price ranges
PRODUCTS = [
    # Electronics
    {"id": 1, "name": "iPhone 15 Pro", "category": "Electronics", "base_price": 999, "cost": 800},
    {"id": 2, "name": "Samsung Galaxy S24", "category": "Electronics", "base_price": 899, "cost": 720},
    {"id": 3, "name": "MacBook Pro 16\"", "category": "Electronics", "base_price": 2499, "cost": 2000},
    {"id": 4, "name": "Dell XPS 15", "category": "Electronics", "base_price": 1499, "cost": 1200},
    {"id": 5, "name": "AirPods Pro", "category": "Electronics", "base_price": 249, "cost": 150},
    {"id": 6, "name": "Sony WH-1000XM5", "category": "Electronics", "base_price": 349, "cost": 250},
    
    # Clothing & Apparel
    {"id": 7, "name": "Nike Air Max 90", "category": "Clothing", "base_price": 120, "cost": 60},
    {"id": 8, "name": "Levi's 501 Jeans", "category": "Clothing", "base_price": 89, "cost": 45},
    {"id": 9, "name": "Adidas Ultraboost", "category": "Clothing", "base_price": 140, "cost": 70},
    {"id": 10, "name": "The North Face Jacket", "category": "Clothing", "base_price": 250, "cost": 130},
    {"id": 11, "name": "Under Armour T-Shirt", "category": "Clothing", "base_price": 35, "cost": 15},
    {"id": 12, "name": "Ray-Ban Aviator", "category": "Clothing", "base_price": 154, "cost": 80},
    
    # Home & Garden
    {"id": 13, "name": "Dyson V15 Detect", "category": "Home", "base_price": 699, "cost": 450},
    {"id": 14, "name": "KitchenAid Mixer", "category": "Home", "base_price": 449, "cost": 300},
    {"id": 15, "name": "Instant Pot Duo", "category": "Home", "base_price": 129, "cost": 70},
    {"id": 16, "name": "iRobot Roomba i7", "category": "Home", "base_price": 599, "cost": 400},
    {"id": 17, "name": "Nest Thermostat", "category": "Home", "base_price": 249, "cost": 160},
    {"id": 18, "name": "Phillips Hue Kit", "category": "Home", "base_price": 199, "cost": 120},
    
    # Food & Beverages
    {"id": 19, "name": "Organic Coffee Beans (5lb)", "category": "Food", "base_price": 45, "cost": 25},
    {"id": 20, "name": "Premium Green Tea (100ct)", "category": "Food", "base_price": 28, "cost": 12},
    {"id": 21, "name": "Artisan Chocolate Box", "category": "Food", "base_price": 35, "cost": 18},
    {"id": 22, "name": "Organic Honey (1L)", "category": "Food", "base_price": 22, "cost": 10},
    {"id": 23, "name": "Protein Powder (2lb)", "category": "Food", "base_price": 49, "cost": 28},
    {"id": 24, "name": "Energy Drink Pack (12ct)", "category": "Food", "base_price": 38, "cost": 18},
]

# Define customers with different segments
CUSTOMERS = [
    {"id": 1, "name": "Acme Corporation", "segment": "Enterprise", "size": "Large"},
    {"id": 2, "name": "TechStart Inc", "segment": "SMB", "size": "Medium"},
    {"id": 3, "name": "Global Retail Ltd", "segment": "Enterprise", "size": "Large"},
    {"id": 4, "name": "Smith & Partners", "segment": "SMB", "size": "Medium"},
    {"id": 5, "name": "Innovation Labs", "segment": "Startup", "size": "Small"},
    {"id": 6, "name": "Digital Solutions LLC", "segment": "Enterprise", "size": "Large"},
    {"id": 7, "name": "Creative Agency", "segment": "SMB", "size": "Medium"},
    {"id": 8, "name": "Local Coffee Shop", "segment": "Small Business", "size": "Small"},
    {"id": 9, "name": "Healthcare Plus", "segment": "Enterprise", "size": "Large"},
    {"id": 10, "name": "Education First", "segment": "Non-Profit", "size": "Medium"},
    {"id": 11, "name": "Manufacturing Co", "segment": "Enterprise", "size": "Large"},
    {"id": 12, "name": "Startup Hub", "segment": "Startup", "size": "Small"},
]

# Salespeople
SALESPERSONS = ["Alice Johnson", "Bob Smith", "Carol Davis", "David Wilson", "Eva Martinez"]

# Campaigns/Promotions
PROMOTIONS = [
    {"name": None, "multiplier": 1.0},
    {"name": "Summer Sale 2025", "multiplier": 0.9, "spend": 5000},
    {"name": "Holiday Special", "multiplier": 0.85, "spend": 8000},
    {"name": "Flash Sale", "multiplier": 0.75, "spend": 3000},
    {"name": "Bundle Deal", "multiplier": 1.2, "spend": 4000},
    {"name": "Clearance", "multiplier": 0.6, "spend": 2500},
]

def generate_order_dates(n, start_date, end_date):
    """Generate realistic order dates with seasonality"""
    date_range_days = (end_date - start_date).days
    
    # Generate random dates within range (multiple orders per day is OK)
    dates = []
    for _ in range(n):
        days_offset = np.random.randint(0, date_range_days)
        date = start_date + timedelta(days=days_offset)
        
        # 70% chance it's a weekday (Mon-Fri), 30% weekend
        # Adjust if we randomly landed on weekend but want weekday
        if random.random() < 0.7 and date.weekday() >= 5:
            # Move to next Monday
            days_to_add = 7 - date.weekday()
            date += timedelta(days=days_to_add)
        
        dates.append(date)
    
    return sorted(dates)

def calculate_discount(product, customer, promotion):
    """Calculate realistic discount based on customer segment and promotion"""
    base_discount = 0.0
    
    # Customer segment affects discount
    segment_factors = {
        "Enterprise": 0.15,    # 15% avg discount
        "SMB": 0.10,           # 10%
        "Startup": 0.05,       # 5%
        "Small Business": 0.08,
        "Non-Profit": 0.20,    # 20%
    }
    
    base_discount += segment_factors.get(customer["segment"], 0.05)
    
    # Promotion discount overrides
    if promotion["name"]:
        base_discount = max(base_discount, 1 - promotion["multiplier"])
    
    # Add random variation
    base_discount += np.random.normal(0, 0.03)
    base_discount = np.clip(base_discount, 0, 0.6)
    
    return round(base_discount, 2)

def calculate_marketing_spend(date, promotion):
    """Calculate marketing spend for a given period"""
    if promotion["name"]:
        # Distribute promotion spend across campaign period
        return promotion["spend"] / 30  # Simplified
    return 0.0

def generate_dataset(n=2000):
    """Generate synthetic sales dataset"""
    
    orders = []
    order_counter = 1000
    
    dates = generate_order_dates(n, START_DATE, END_DATE)
    
    for i in range(n):
        date = dates[i]
        
        # Select random customer
        customer = random.choice(CUSTOMERS)
        
        # Select random product (weighted by popularity)
        product = random.choices(PRODUCTS, weights=[3 if p["category"] == "Electronics" else 2 if p["category"] == "Clothing" else 1 for p in PRODUCTS])[0]
        
        # Select promotion
        promotion = random.choices(PROMOTIONS, weights=[0.4, 0.15, 0.1, 0.1, 0.15, 0.1])[0]
        
        # Quantity (realistic distribution)
        if customer["size"] == "Large":
            quantity = np.random.randint(1, 11)
        elif customer["size"] == "Medium":
            quantity = np.random.randint(1, 6)
        else:
            quantity = np.random.randint(1, 4)
        
        # Price with variation (±10%)
        unit_price = product["base_price"] * np.random.uniform(0.9, 1.1)
        unit_price = round(unit_price, 2)
        
        # Discount
        discount = calculate_discount(product, customer, promotion)
        
        # Calculate totals
        subtotal = unit_price * quantity * (1 - discount)
        tax_rate = 0.08  # 8% tax
        tax_amount = round(subtotal * tax_rate, 2)
        total = round(subtotal + tax_amount, 2)
        
        # Salesperson assignment (correlated with customer size)
        salesperson = random.choice(SALESPERSONS)
        
        # Order state
        state = random.choices(
            ["sale", "done", "cancel"],
            weights=[0.7, 0.25, 0.05]
        )[0]
        
        # Marketing spend for this order (if any)
        marketing_spend = calculate_marketing_spend(date, promotion) if promotion["name"] else 0
        
        orders.append({
            "order_id": order_counter + i,
            "date_order": date.strftime("%Y-%m-%d %H:%M:%S"),
            "customer_id": customer["id"],
            "customer_name": customer["name"],
            "customer_segment": customer["segment"],
            "customer_size": customer["size"],
            "salesperson": salesperson,
            "product_id": product["id"],
            "product_name": product["name"],
            "product_category": product["category"],
            "quantity": quantity,
            "unit_price": unit_price,
            "discount": discount,
            "price_subtotal": round(subtotal, 2),
            "price_tax": tax_amount,
            "price_total": total,
            "state": state,
            "promotion": promotion["name"] if promotion["name"] else "None",
            "marketing_spend": round(marketing_spend, 2),
            "year": date.year,
            "month": date.month,
            "day": date.day,
            "dayofweek": date.weekday(),
            "quarter": (date.month - 1) // 3 + 1,
            "is_weekend": 1 if date.weekday() >= 5 else 0,
        })
    
    return pd.DataFrame(orders)

# Generate dataset
print("Generating synthetic sales dataset...")
df = generate_dataset(NUM_ROWS)

# Verify row count
assert len(df) == NUM_ROWS, f"Expected {NUM_ROWS} rows, got {len(df)}"

# Split: first 1750 for training, last 250 for testing
df_train = df.iloc[:1750].copy()
df_test = df.iloc[1750:].copy()

# Save to CSV
output_path = "C:\\Users\\HP\\Documents\\Zettasynk\\zettasynk1.1\\backend\\ml\\data\\sales_forecasting_dataset.csv"
df.to_csv(output_path, index=False)

print(f"Dataset generated successfully!")
print(f"Total rows: {len(df)}")
print(f"Training set: {len(df_train)} rows")
print(f"Test set: {len(df_test)} rows")
print(f"Saved to: {output_path}")

# Display sample info
print("\nDataset Preview:")
print(df.head())
print("\nColumn Info:")
print(df.dtypes)
print("\nCategory Distribution:")
print(df['product_category'].value_counts())
print("\nCustomer Segment Distribution:")
print(df['customer_segment'].value_counts())
print("\nState Distribution:")
print(df['state'].value_counts())
