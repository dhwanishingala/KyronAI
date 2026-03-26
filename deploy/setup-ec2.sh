#!/bin/bash
# EC2 Setup Script for Kyron Medical (Ubuntu 22.04)
# Run as: sudo bash setup-ec2.sh

set -e

echo "=== Kyron Medical EC2 Setup ==="
echo ""

# 1. Update system
apt-get update -y && apt-get upgrade -y

# 2. Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# 3. Install Nginx & Certbot
apt-get install -y nginx certbot python3-certbot-nginx

# 4. Install PM2 for process management
npm install -g pm2

# 5. Create app directory
mkdir -p /var/www/kyron-medical
chown -R ubuntu:ubuntu /var/www/kyron-medical

echo ""
echo "=== Base setup complete ==="
echo "Next steps:"
echo "1. Copy your code to /var/www/kyron-medical/"
echo "2. Run: cd /var/www/kyron-medical && bash deploy/deploy.sh"
echo "3. Configure domain in /etc/nginx/sites-available/kyron-medical"
echo "4. Run: certbot --nginx -d your-domain.com"
