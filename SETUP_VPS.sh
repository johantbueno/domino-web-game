#!/bin/bash

# VPS Setup Script for FEDEDOMINO
# Run on: root@167.88.36.13

set -e

echo "🔧 Setting up FEDEDOMINO VPS..."

# Update system
apt-get update && apt-get upgrade -y

# Install Docker and Docker Compose
apt-get install -y docker.io docker-compose curl wget

# Start Docker service
systemctl start docker
systemctl enable docker

# Install Nginx
apt-get install -y nginx

# Install Certbot for Let's Encrypt
apt-get install -y certbot python3-certbot-nginx

# Create app directory
mkdir -p /app/fededomino
cd /app/fededomino

echo "✅ VPS setup complete!"
echo ""
echo "📝 Next steps:"
echo "1. Copy project files: scp -r packages/ root@167.88.36.13:/app/fededomino/"
echo "2. Copy Dockerfile.* and docker-compose.yml"
echo "3. Create .env file with Firebase credentials"
echo "4. Run: docker-compose up -d"
echo "5. Configure SSL: certbot certonly --nginx -d fededomino.fededodo.org"
echo "6. Copy nginx.conf to /etc/nginx/sites-available/fededomino"
echo "7. Enable site: ln -s /etc/nginx/sites-available/fededomino /etc/nginx/sites-enabled/"
echo "8. Reload Nginx: systemctl reload nginx"
