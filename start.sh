#!/bin/bash

# Port definitions
BE_PORT=8000
FE_PORT=3000

echo "🧹 Pre-flight cleanup..."
lsof -ti:$BE_PORT,$FE_PORT | xargs kill -9 2>/dev/null || true

# Function to kill child processes on exit
cleanup() {
    echo -e "\n🛑 Stopping servers..."
    kill $(jobs -p) 2>/dev/null
    lsof -ti:$BE_PORT,$FE_PORT | xargs kill -9 2>/dev/null || true
    echo "✅ System offline."
    exit
}

# Trap Ctrl+C (SIGINT) and other exit signals
trap cleanup SIGINT SIGTERM EXIT

echo "🚀 Launching AI Money Mentor Ecosystem..."

# Start Backend
echo "📡 Starting Backend on http://localhost:$BE_PORT (Logs appearing below)"
(cd backend && ./venv/bin/uvicorn main:app --host 0.0.0.0 --port $BE_PORT --reload) &

# Wait for backend to start
sleep 2

# Start Frontend
echo "💻 Starting Frontend on http://localhost:$FE_PORT (Logs appearing below)"
(cd frontend && npm run dev -- --host --port $FE_PORT) &

# Keep the script alive so the trap can catch Ctrl+C
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ BOTH SERVERS ARE LIVE!"
echo "👉 Frontend: http://localhost:$FE_PORT"
echo "👉 Backend API: http://localhost:$BE_PORT/docs"
echo "👉 PRESS CTRL+C TO STOP ALL SERVERS"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Wait for all background jobs
wait
