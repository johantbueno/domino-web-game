#!/bin/bash

# FEDEDOMINO Deployment Script
# Deploy to VPS: 167.88.36.13

set -e

VPS_USER="root"
VPS_HOST="167.88.36.13"
VPS_PATH="/app/fededomino"
LOCAL_PATH=$(pwd)

echo "🚀 Starting FEDEDOMINO deployment to $VPS_HOST..."

# Step 1: Connect to VPS and create directories
echo "📁 Creating directories on VPS..."
ssh -i ~/.ssh/id_rsa $VPS_USER@$VPS_HOST "mkdir -p $VPS_PATH"

# Step 2: Copy project files
echo "📤 Uploading project files..."
scp -i ~/.ssh/id_rsa -r $LOCAL_PATH/packages $VPS_USER@$VPS_HOST:$VPS_PATH/
scp -i ~/.ssh/id_rsa -r $LOCAL_PATH/Dockerfile.* $VPS_USER@$VPS_HOST:$VPS_PATH/
scp -i ~/.ssh/id_rsa -r $LOCAL_PATH/docker-compose.yml $VPS_USER@$VPS_HOST:$VPS_PATH/
scp -i ~/.ssh/id_rsa $LOCAL_PATH/package.json $VPS_USER@$VPS_HOST:$VPS_PATH/
scp -i ~/.ssh/id_rsa $LOCAL_PATH/package-lock.json $VPS_USER@$VPS_HOST:$VPS_PATH/

# Step 3: Deploy using Docker Compose
echo "🐳 Building and running Docker containers..."
ssh -i ~/.ssh/id_rsa $VPS_USER@$VPS_HOST "cd $VPS_PATH && \
  export FIREBASE_PROJECT_ID=$FIREBASE_PROJECT_ID && \
  export FIREBASE_SERVICE_ACCOUNT='$FIREBASE_SERVICE_ACCOUNT' && \
  docker-compose down || true && \
  docker-compose up -d --build"

echo "✅ Deployment complete!"
echo "🌐 Access at: https://fededomino.fededodo.org"
echo "📊 Backend: https://fededomino.fededodo.org/api"
