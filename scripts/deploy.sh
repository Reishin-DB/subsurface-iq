#!/usr/bin/env bash
# Subsurface IQ deploy. Builds the UI, stages a clean _deploy/ tree,
# imports it to the workspace, then deploys the app.
#
# Usage:  ./scripts/deploy.sh
# Requires: databricks CLI authenticated against profile fe-vm-oil-pump-monitor.
set -euo pipefail

PROFILE="fe-vm-oil-pump-monitor"
APP_NAME="subsurface-iq"
WS_USER="reishin.toolsi@databricks.com"
WS_PATH="/Workspace/Users/${WS_USER}/${APP_NAME}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "[1/5] Build UI"
( cd ui && npm install && npm run build )

echo "[2/5] Stage clean _deploy/"
rm -rf _deploy
mkdir -p _deploy
cp -R app/* _deploy/
cp app.yaml _deploy/
# Remove caches
find _deploy -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null || true
find _deploy -name "*.pyc" -delete 2>/dev/null || true
find _deploy -name "node_modules" -type d -prune -exec rm -rf {} + 2>/dev/null || true

echo "[3/5] Import to workspace at ${WS_PATH}"
databricks workspace import-dir _deploy "${WS_PATH}" --overwrite --profile="$PROFILE"

echo "[4/5] Deploy app ${APP_NAME}"
databricks apps deploy "$APP_NAME" \
  --source-code-path "${WS_PATH}" \
  --profile="$PROFILE"

echo "[5/5] Status"
databricks apps get "$APP_NAME" --profile="$PROFILE" || true

echo "Done. App URL: https://${APP_NAME}-7474647106303257.aws.databricksapps.com"
