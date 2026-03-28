#!/bin/bash
# Quick redeploy script — use this for code updates after initial setup
# Run from your LOCAL machine: bash deploy/update.sh ubuntu@<EC2-IP>
# Or SSH in and run: bash /var/www/kyron-medical/deploy/update.sh
set -e

APP_DIR="/var/www/kyron-medical"

echo "→ Pulling latest code..."
cd "$APP_DIR"
git pull origin main

echo "→ Installing backend dependencies..."
cd "$APP_DIR/backend"
npm install --omit=dev

echo "→ Rebuilding frontend..."
cd "$APP_DIR/frontend"
npm install
npm run build

echo "→ Restarting backend..."
cd "$APP_DIR"
pm2 reload kyron-medical --update-env

echo ""
echo "Update complete. Status:"
pm2 status kyron-medical
