#!/bin/bash

# ZettaSynk Backend Quick Start Script

echo "🚀 Starting ZettaSynk Enterprise Intelligence Platform Backend"
echo "=================================================="

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env from .env.example..."
    cp .env.example .env
    echo "⚠️  Please edit .env with your actual credentials before continuing"
    exit 1
fi

# Create virtual environment
if [ ! -d "venv" ]; then
    echo "🐍 Creating Python virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "✅ Activating virtual environment..."
source venv/bin/activate

# Install dependencies
echo "📦 Installing dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

# Create logs directory
mkdir -p logs

# Start Docker services
echo "🐳 Starting Docker services (PostgreSQL, Redis, ChromaDB)..."
docker-compose up -d postgres redis chromadb

# Wait for services
echo "⏳ Waiting for services to be ready..."
sleep 10

# Initialize database
echo "🗄️  Initializing database..."
#alembic upgrade head
#python scripts/init_db.py

# Start FastAPI server
echo "🎉 Starting FastAPI server..."
echo "📍 API will be available at: http://localhost:8000"
echo "📚 API Docs: http://localhost:8000/docs"
echo "🔧 MCP Tools: http://localhost:8000/mcp/tools"
echo ""

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
