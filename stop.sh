#!/bin/bash

echo "🧹 Stopping AI Money Mentor services..."
lsof -ti:8000,3000 | xargs kill -9 2>/dev/null || true
echo "✅ Done."
