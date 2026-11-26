#!/usr/bin/env bash
set -euo pipefail
cd "$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-8090}"
echo "Star Skip is running at http://localhost:$PORT"
exec python3 -m http.server "$PORT" --bind 0.0.0.0
