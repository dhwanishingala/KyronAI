#!/bin/bash
# Quick dev startup script

echo "🏥 Starting Kyron Medical (dev mode)..."
echo ""

# Check for .env
if [ ! -f "backend/.env" ] || grep -q "sk-ant-\.\.\." "backend/.env"; then
    echo "⚠️  Please set your ANTHROPIC_API_KEY in backend/.env first"
    echo "   Copy backend/.env.example → backend/.env and fill in the key"
    echo ""
fi

# Start backend in background
echo "→ Starting backend on :3001..."
cd backend && npm start &
BACKEND_PID=$!
cd ..

sleep 2

# Start frontend
echo "→ Starting frontend on :5173..."
cd frontend && npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "✅ Running!"
echo "   Frontend: http://localhost:5173"
echo "   Backend:  http://localhost:3001"
echo "   Health:   http://localhost:3001/api/health"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait and cleanup on Ctrl+C
trap "echo ''; echo 'Stopping...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT
wait
