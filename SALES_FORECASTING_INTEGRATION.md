# Sales Forecasting Integration

## Overview
This document describes the sales forecasting module integration with the Zettasynk platform.

## Features
- Sales forecasting by category
- Historical data analysis
- Multiple forecasting methods (ARIMA, Moving Average, Trend)
- Confidence intervals
- Dashboard with key metrics

## API Endpoints

### GET /api/v1/forecasting/categories
Returns category performance data.

### POST /api/v1/forecasting/forecast
Generates a sales forecast based on:
- `category_id` (optional)
- `product_id` (optional)  
- `periods` (default: 12)
- `method` (default: "arima")

### GET /api/v1/forecasting/dashboard
Returns forecasting dashboard data.

### GET /api/v1/forecasting/accuracy
Returns forecast accuracy metrics.

## Frontend Routes
- `/forecasting` - Main forecasting page with category performance and forecast generation

## Components
- `ForecastingDashboard` - Summary dashboard cards
- `CategoryPerformance` - Category table with sales and growth rates
- `ForecastChart` - Interactive forecast visualization
