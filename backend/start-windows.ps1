# Windows PowerShell Script to Start ZettaSynk Backend Server
# This script activates the virtual environment and starts the FastAPI server

# Check if Python is available
if (-Not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Error "Python not found. Please install Python 3.8 or higher."
    exit 1
}

# Change to backend directory
Set-Location -Path "$PSScriptRoot\backend"

# Check if virtual environment exists, if not create it
if (-Not (Test-Path -Path "venv")) {
    Write-Host "Creating virtual environment..."
    python -m venv venv
}

# Activate virtual environment
Write-Host "Activating virtual environment..."
.\venv\Scripts\Activate.ps1

# Install/update dependencies
Write-Host "Installing/updating dependencies..."
pip install -r requirements.txt

# Start the server
Write-Host "Starting ZettaSynk server..."
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
