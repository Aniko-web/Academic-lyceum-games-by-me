#!/usr/bin/env bash
# ==============================================================================
# AKADEMIK LITSEY O'YINLAR TO'PLAMI — Ishga Tushirish Skripti
# ==============================================================================

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo "🏛️ AKADEMIK LITSEY O‘YINLAR TO‘PLAMI PORTALI ISHGA TUSHIRILMOQDA..."
echo "📍 Manzil: $ROOT_DIR"

# 1. Mahalla Backend (FastAPI) ishga tushirish
echo "🐍 FastAPI Backend ishga tushmoqda (Port 8000)..."
if [ ! -d "$ROOT_DIR/Mahalla/backend/venv" ]; then
    echo "⚙️ Python virtual muhit yaratilmoqda..."
    python3 -m venv "$ROOT_DIR/Mahalla/backend/venv"
    "$ROOT_DIR/Mahalla/backend/venv/bin/pip" install -r "$ROOT_DIR/Mahalla/backend/requirements.txt"
fi

"$ROOT_DIR/Mahalla/backend/venv/bin/python" "$ROOT_DIR/Mahalla/backend/run.py" &
BACKEND_PID=$!
echo "✅ Backend ishga tushdi (PID: $BACKEND_PID) -> http://127.0.0.1:8000"

# 2. Litsey Portali & O'yinlar Frontend (React + Vite)
echo "⚡ Akademik Litsey Portali ishga tushmoqda (Port 5173)..."
cd "$ROOT_DIR/Mahalla"
npm run dev -- --host 127.0.0.1 --port 5173 &
FRONTEND_PID=$!
echo "✅ Frontend ishga tushdi (PID: $FRONTEND_PID) -> http://127.0.0.1:5173"

echo ""
echo "✨ AKADEMIK LITSEY PORTALI TAYYOR! Brauzeringizda quyidagi manzilni oching:"
echo "👉 http://127.0.0.1:5173"
echo ""
echo "To'xtatish uchun: Ctrl+C"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true; exit 0" SIGINT SIGTERM EXIT
wait
