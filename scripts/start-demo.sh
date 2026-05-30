#!/usr/bin/env bash
# NITUME MIMI — Start demo backend (migrate + seed + runserver)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND="$ROOT/backend"
SKIP_SEED=false
START_METRO=false

for arg in "$@"; do
  case "$arg" in
    --skip-seed) SKIP_SEED=true ;;
    --metro) START_METRO=true ;;
  esac
done

if [[ -x "$BACKEND/.venv/bin/python" ]]; then
  PY="$BACKEND/.venv/bin/python"
else
  PY="python3"
fi

echo "==> NITUME MIMI — Ready for Demo"
cd "$BACKEND"
"$PY" manage.py migrate
if [[ "$SKIP_SEED" != true ]]; then
  "$PY" manage.py seed_demo
fi

echo "==> Starting Django on 0.0.0.0:8000"
"$PY" manage.py runserver 0.0.0.0:8000 &
DJANGO_PID=$!

if [[ "$START_METRO" == true ]]; then
  cd "$ROOT"
  npx react-native start &
fi

echo ""
echo "Backend: http://localhost:8000/api/v1/"
echo "Android emulator: http://10.0.2.2:8000"
echo "See DEMO_FLOW.md for end-to-end flows."
wait "$DJANGO_PID" 2>/dev/null || true
