#!/bin/bash

# Deployment script for SAHROS on AWS EC2
# Server IP: 52.76.165.218
# Client Port: 3005
# Server Port: 5005

echo "🚀 Starting deployment to AWS EC2..."

# Step 1: Upload project files
echo "📦 Uploading project files..."
scp -i zubaircrypto.pem -r client server README.md ubuntu@52.76.165.218:~/sahros/

# Step 2: SSH and setup
echo "🔧 Setting up environment on server..."
ssh -i zubaircrypto.pem ubuntu@52.76.165.218 'bash -s' << 'EOF'

cd ~/sahros

# Install Node.js if not installed
if ! command -v node &> /dev/null; then
    echo "📦 Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

# Install MongoDB if not installed
if ! command -v mongod &> /dev/null; then
    echo "📦 Installing MongoDB..."
    sudo apt-get install -y mongodb
fi

# Install PM2 globally
if ! command -v pm2 &> /dev/null; then
    echo "📦 Installing PM2..."
    sudo npm install -g pm2
fi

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
JWT_SECRET=sahros-jwt-secret-key-2024
GEMINI_API_KEY=your-gemini-api-key-here
CLIENT_URL=http://52.76.165.218:3005
ENVEOF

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
      env: {
        NODE_ENV: 'production',
        PORT: 3005,
        NEXT_PUBLIC_API_URL: 'http://52.76.165.218:5005'
      }
    }
  ]
};
PMEOF

# Stop existing PM2 processes (if any)
pm2 delete sahros-server sahros-client 2>/dev/null || true

# Start applications with PM2
echo "🚀 Starting applications with PM2..."
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 to start on boot
pm2 startup systemd -u ubuntu --hp /home/ubuntu

echo "✅ Deployment complete!"
echo "📍 Server running on: http://52.76.165.218:5005"
echo "📍 Client running on: http://52.76.165.218:3005"

EOF

echo "✅ Deployment finished!"
