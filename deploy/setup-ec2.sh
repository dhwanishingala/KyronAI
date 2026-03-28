#!/bin/bash
# EC2 First-time Setup Script for Kyron Medical (Ubuntu 22.04)
# Run ONCE on a fresh instance as: sudo bash setup-ec2.sh
set -e

echo "======================================"
echo "  Kyron Medical — EC2 Setup"
echo "======================================"
echo ""

# 1. Update system
echo "→ Updating system packages..."
apt-get update -y && apt-get upgrade -y

# 2. Install Node.js 20
echo "→ Installing Node.js 20..."
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# 3. Install Nginx & Certbot
echo "→ Installing Nginx and Certbot..."
apt-get install -y nginx certbot python3-certbot-nginx

# 4. Install PM2 globally
echo "→ Installing PM2..."
npm install -g pm2

# 5. Install Git (for pulling code updates)
apt-get install -y git

# 6. Create app directory, owned by ubuntu
mkdir -p /var/www/kyron-medical
chown -R ubuntu:ubuntu /var/www/kyron-medical

# 7. Open firewall ports (UFW)
if command -v ufw &>/dev/null; then
  echo "→ Configuring firewall..."
  ufw allow 22/tcp   # SSH
  ufw allow 80/tcp   # HTTP (redirects to HTTPS)
  ufw allow 443/tcp  # HTTPS
  ufw --force enable
fi

# 8. Configure PM2 to start on reboot
env PATH=$PATH:/usr/bin pm2 startup systemd -u ubuntu --hp /home/ubuntu
systemctl enable pm2-ubuntu 2>/dev/null || true

echo ""
echo "======================================"
echo "  Setup complete!"
echo "======================================"
echo ""
echo "NEXT STEPS:"
echo ""
echo "1. Push your code to the server:"
echo "   From your local machine:"
echo "   rsync -avz --exclude node_modules --exclude .git --exclude 'backend/data' \\"
echo "     ./ ubuntu@<EC2-IP>:/var/www/kyron-medical/"
echo ""
echo "2. SSH into the server:"
echo "   ssh ubuntu@<EC2-IP>"
echo ""
echo "3. Create the .env file:"
echo "   cp /var/www/kyron-medical/backend/.env.example /var/www/kyron-medical/backend/.env"
echo "   nano /var/www/kyron-medical/backend/.env"
echo ""
echo "4. Run the deploy script (with your domain):"
echo "   sudo DOMAIN=yourdomain.com bash /var/www/kyron-medical/deploy/deploy.sh"
echo ""
echo "5. Issue the SSL certificate:"
echo "   sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com"
echo ""
echo "Note: Make sure your domain's DNS A record points to this EC2 IP before step 5."
