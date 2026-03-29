#!/bin/bash

# Kill any existing processes on ports 8000 and 3000
echo "🧹 Cleaning up existing processes..."
lsof -ti:8000,3000 | xargs kill -9 2>/dev/null || true

echo "🚀 Starting AI Money Mentor Ecosystem..."

# Start Backend in the background but show its logs in this terminal
echo "📡 Starting Backend on http://localhost:8000..."
cd backend && ./venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --reload &

# Wait a moment for backend to initialize
sleep 2

# Start Frontend in the foreground (this will keep the terminal active)
echo "💻 Starting Frontend on http://localhost:3000..."
cd ../frontend && npm run dev -- --host --port 3000
