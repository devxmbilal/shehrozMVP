#!/bin/bash

cd ~/sahros

# Install server dependencies
echo "📦 Installing server dependencies..."
cd ~/sahros/server
npm install

# Build server
echo "🔨 Building server..."
npm run build

# Install client dependencies
echo "📦 Installing client dependencies..."
cd ~/sahros/client
npm install

# Build client
echo "🔨 Building client..."
npm run build

# Create .env file for server
echo "📝 Creating environment file..."
cd ~/sahros/server
cat > .env << 'ENVEOF'
PORT=5005
MONGODB_URI=mongodb://localhost:27017/sahros
JWT_SECRET=sahros-jwt-secret-key-2024-production
GEMINI_API_KEY=AIzaSyBrA3vB4h3QF5v54HqHdC2Y7QjY_example
CLIENT_URL=http://52.76.165.218:3005
CORS_ORIGIN=http://52.76.165.218:3005
ENVEOF

# Create Next.js environment file
echo "📝 Creating client environment file..."
cd ~/sahros/client
cat > .env.production << 'CLIENTENV'
NEXT_PUBLIC_API_URL=http://52.76.165.218:5005
CLIENTENV

# Create ecosystem.config.js for PM2
echo "📝 Creating PM2 configuration..."
cd ~/sahros
cat > ecosystem.config.js << 'PMEOF'
module.exports = {
  apps: [
    {
      name: 'sahros-server',
      cwd: './server',
      script: 'dist/index.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 5005
      }
    },
    {
      name: 'sahros-client',
      cwd: './client',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3005',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3005
      }
    }
  ]
};
PMEOF

# Stop existing PM2 processes (if any)
echo "🛑 Stopping existing processes..."
pm2 delete sahros-server sahros-client 2>/dev/null || true

# Start applications with PM2
echo "🚀 Starting applications with PM2..."
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

echo ""
echo "✅ Deployment complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📍 Server API: http://52.76.165.218:5005"
echo "📍 Client App: http://52.76.165.218:3005"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
pm2 list
