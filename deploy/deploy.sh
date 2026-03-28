#!/bin/bash
# Full deploy script — run from project root or with sudo
# Usage: sudo DOMAIN=yourdomain.com bash deploy/deploy.sh
set -e

APP_DIR="/var/www/kyron-medical"
DOMAIN="${DOMAIN:-your-domain.com}"
# FRONTEND_URL="https://${DOMAIN}"
NODE_ENV="production"

echo "======================================"
echo "  Kyron Medical — Deploying"
echo "  Domain: $DOMAIN"
echo "======================================"
echo ""

# Verify .env exists
if [ ! -f "$APP_DIR/backend/.env" ]; then
  echo "ERROR: $APP_DIR/backend/.env not found."
  echo "Copy and fill in the template:"
  echo "  cp $APP_DIR/backend/.env.example $APP_DIR/backend/.env"
  echo "  nano $APP_DIR/backend/.env"
  exit 1
fi

# Verify OPENAI_API_KEY is set
if ! grep -q "^OPENAI_API_KEY=sk-" "$APP_DIR/backend/.env" 2>/dev/null; then
  echo "WARNING: OPENAI_API_KEY looks unset or invalid in .env"
fi

# 1. Install backend dependencies
echo "→ Installing backend dependencies..."
cd "$APP_DIR/backend"
npm install --omit=dev

# 2. Build frontend
echo "→ Building frontend..."
cd "$APP_DIR/frontend"
npm install
npm run build

# 3. Write Nginx config (substitute actual domain)
echo "→ Writing Nginx config for $DOMAIN..."
sed "s/your-domain.com/$DOMAIN/g" "$APP_DIR/deploy/nginx.conf" \
  > /etc/nginx/sites-available/kyron-medical

ln -sf /etc/nginx/sites-available/kyron-medical /etc/nginx/sites-enabled/kyron-medical
rm -f /etc/nginx/sites-enabled/default

nginx -t
systemctl reload nginx
echo "→ Nginx configured and reloaded"

# 4. Write PM2 ecosystem file with env vars from .env
echo "→ Writing PM2 ecosystem config..."
# Load .env into shell variables (export only known safe vars)
set -a
source "$APP_DIR/backend/.env"
set +a

cat > "$APP_DIR/ecosystem.config.js" << EOF
module.exports = {
  apps: [{
    name: 'kyron-medical',
    script: '$APP_DIR/backend/server.js',
    cwd: '$APP_DIR/backend',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '512M',
    env: {
      NODE_ENV: 'production',
      PORT: '3001',
      FRONTEND_URL: 'https://$DOMAIN',
      OPENAI_API_KEY: '${OPENAI_API_KEY}',
      SMTP_HOST: '${SMTP_HOST:-}',
      SMTP_PORT: '${SMTP_PORT:-587}',
      SMTP_USER: '${SMTP_USER:-}',
      SMTP_PASS: '${SMTP_PASS:-}',
      FROM_EMAIL: '${FROM_EMAIL:-}',
      FROM_NAME: '${FROM_NAME:-Kyron Medical}',
      TWILIO_ACCOUNT_SID: '${TWILIO_ACCOUNT_SID:-}',
      TWILIO_AUTH_TOKEN: '${TWILIO_AUTH_TOKEN:-}',
      TWILIO_PHONE_NUMBER: '${TWILIO_PHONE_NUMBER:-}',
      VAPI_API_KEY: '${VAPI_API_KEY:-}',
      VAPI_PHONE_NUMBER_ID: '${VAPI_PHONE_NUMBER_ID:-}',
      VAPI_ASSISTANT_ID: '${VAPI_ASSISTANT_ID:-}',
    }
  }]
};
EOF

# 5. Start/restart with PM2
echo "→ Starting backend with PM2..."
cd "$APP_DIR"
pm2 delete kyron-medical 2>/dev/null || true
pm2 start ecosystem.config.js
pm2 save

echo ""
echo "======================================"
echo "  Deployment complete!"
echo "======================================"
echo ""
echo "  Site:    https://$DOMAIN  (after SSL cert is issued)"
echo "  Health:  https://$DOMAIN/api/health"
echo ""
pm2 status kyron-medical
echo ""
echo "If SSL cert not yet issued, run:"
echo "  sudo certbot --nginx -d $DOMAIN -d www.$DOMAIN"
