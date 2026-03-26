#!/bin/bash
# Deploy script — run from /var/www/kyron-medical/
set -e

echo "=== Deploying Kyron Medical ==="

# Install backend dependencies
echo "→ Installing backend dependencies..."
cd backend && npm install --production && cd ..

# Build frontend
echo "→ Building frontend..."
cd frontend && npm install && npm run build && cd ..

# Copy Nginx config (edit domain first!)
if [ -f "deploy/nginx.conf" ]; then
    cp deploy/nginx.conf /etc/nginx/sites-available/kyron-medical
    ln -sf /etc/nginx/sites-available/kyron-medical /etc/nginx/sites-enabled/kyron-medical
    rm -f /etc/nginx/sites-enabled/default
    nginx -t && systemctl reload nginx
    echo "→ Nginx configured"
fi

# Start/restart backend with PM2
echo "→ Starting backend with PM2..."
cd backend
pm2 delete kyron-medical 2>/dev/null || true
pm2 start server.js --name kyron-medical --env production
pm2 save
pm2 startup | tail -1 | bash 2>/dev/null || true
cd ..

echo ""
echo "=== Deployment complete ==="
echo "Backend:  http://localhost:3001"
echo "Frontend: served via Nginx"
echo ""
echo "PM2 status:"
pm2 status kyron-medical
