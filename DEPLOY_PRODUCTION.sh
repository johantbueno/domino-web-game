#!/bin/bash

# ============================================================
# FEDEDOMINO Production Deployment Script
# Deploys to VPS with reverse proxy (Nginx on 80/443)
# ============================================================

set -e

# Configuration
VPS_USER="root"
VPS_HOST="167.88.36.13"
VPS_PATH="/app/fededomino"
LOCAL_PATH=$(pwd)
DOMAIN="fededomino.fededodo.org"

echo "🚀 Deploying FEDEDOMINO to production..."
echo "   VPS: $VPS_HOST"
echo "   Domain: $DOMAIN"
echo "   Path: $VPS_PATH"
echo ""

# Step 1: Verify .env file exists
if [ ! -f .env ]; then
  echo "❌ ERROR: .env file not found in current directory"
  echo "   Create .env file with Firebase credentials before deploying"
  exit 1
fi

echo "✅ .env file found"

# Step 2: Connect to VPS and create directories
echo "📁 Creating directories on VPS..."
ssh -i ~/.ssh/vps_key $VPS_USER@$VPS_HOST "mkdir -p $VPS_PATH" 2>/dev/null || \
ssh $VPS_USER@$VPS_HOST "mkdir -p $VPS_PATH" || \
  echo "⚠️  Could not create remote directory (may already exist)"

# Step 3: Copy project files
echo "📤 Uploading project files..."

# Copy essential files
scp -i ~/.ssh/vps_key -r "$LOCAL_PATH/packages" $VPS_USER@$VPS_HOST:$VPS_PATH/ 2>/dev/null || \
scp -r "$LOCAL_PATH/packages" $VPS_USER@$VPS_HOST:$VPS_PATH/

scp -i ~/.ssh/vps_key "$LOCAL_PATH/Dockerfile.client" "$LOCAL_PATH/Dockerfile.server" "$LOCAL_PATH/docker-compose.yml" $VPS_USER@$VPS_HOST:$VPS_PATH/ 2>/dev/null || \
scp "$LOCAL_PATH/Dockerfile.client" "$LOCAL_PATH/Dockerfile.server" "$LOCAL_PATH/docker-compose.yml" $VPS_USER@$VPS_HOST:$VPS_PATH/

scp -i ~/.ssh/vps_key "$LOCAL_PATH/package.json" "$LOCAL_PATH/package-lock.json" $VPS_USER@$VPS_HOST:$VPS_PATH/ 2>/dev/null || \
scp "$LOCAL_PATH/package.json" "$LOCAL_PATH/package-lock.json" $VPS_USER@$VPS_HOST:$VPS_PATH/

# Copy .env file (contains Firebase credentials)
scp -i ~/.ssh/vps_key "$LOCAL_PATH/.env" $VPS_USER@$VPS_HOST:$VPS_PATH/.env 2>/dev/null || \
scp "$LOCAL_PATH/.env" $VPS_USER@$VPS_HOST:$VPS_PATH/.env

echo "✅ Files uploaded"

# Step 4: Build and run Docker containers
echo "🐳 Building and running Docker containers..."
ssh -i ~/.ssh/vps_key $VPS_USER@$VPS_HOST "cd $VPS_PATH && docker compose down || true && docker compose up -d --build" 2>/dev/null || \
ssh $VPS_USER@$VPS_HOST "cd $VPS_PATH && docker compose down || true && docker compose up -d --build"

# Step 5: Wait for containers to be ready
echo "⏳ Waiting for containers to start..."
sleep 10

# Step 6: Verify containers are running
echo "✅ Checking container status..."
ssh -i ~/.ssh/vps_key $VPS_USER@$VPS_HOST "cd $VPS_PATH && docker compose ps" 2>/dev/null || \
ssh $VPS_USER@$VPS_HOST "cd $VPS_PATH && docker compose ps"

echo ""
echo "============================================================"
echo "✅ Deployment Complete!"
echo "============================================================"
echo ""
echo "📋 Next Steps:"
echo "1. Access your application at: https://$DOMAIN"
echo ""
echo "2. If you haven't configured Nginx yet, run on the VPS:"
echo "   sudo scp /path/to/nginx.conf /etc/nginx/sites-available/$DOMAIN"
echo "   sudo ln -s /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/"
echo "   sudo nginx -t && sudo systemctl reload nginx"
echo ""
echo "3. Setup HTTPS with Let's Encrypt:"
echo "   sudo certbot certonly --nginx -d $DOMAIN"
echo ""
echo "4. Monitor logs:"
echo "   docker compose logs -f client"
echo "   docker compose logs -f server"
echo ""
echo "🌐 Application:"
echo "   Frontend: http://localhost:5173 (internal)"
echo "   Backend: http://localhost:4000 (internal)"
echo "   Public URL: https://$DOMAIN (via Nginx reverse proxy)"
echo ""
