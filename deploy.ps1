# SAHROS Deployment Script for Windows
# Server IP: 52.76.165.218
# Client Port: 3005
# Server Port: 5005

Write-Host "🚀 Starting deployment to AWS EC2..." -ForegroundColor Green

# Step 1: Create a temporary directory without node_modules
Write-Host "📦 Preparing files for upload..." -ForegroundColor Cyan

$tempDir = "C:\Users\Arslan Malik\Desktop\shehrozMVP_deploy_temp"
if (Test-Path $tempDir) {
    Remove-Item -Path $tempDir -Recurse -Force
}

New-Item -ItemType Directory -Path $tempDir | Out-Null
New-Item -ItemType Directory -Path "$tempDir\client" | Out-Null
New-Item -ItemType Directory -Path "$tempDir\server" | Out-Null

# Copy client files (excluding node_modules)
Write-Host "Copying client files..." -ForegroundColor Yellow
Copy-Item -Path "C:\Users\Arslan Malik\Desktop\shehrozMVP\client\*" -Destination "$tempDir\client" -Recurse -Exclude node_modules,.next
Copy-Item -Path "C:\Users\Arslan Malik\Desktop\shehrozMVP\README.md" -Destination "$tempDir\"

# Copy server files (excluding node_modules)
Write-Host "Copying server files..." -ForegroundColor Yellow
Copy-Item -Path "C:\Users\Arslan Malik\Desktop\shehrozMVP\server\*" -Destination "$tempDir\server" -Recurse -Exclude node_modules,dist

# Upload to server using SCP
Write-Host "📤 Uploading to server..." -ForegroundColor Cyan
scp -i "C:\Users\Arslan Malik\Desktop\shehrozMVP\zubaircrypto.pem" -r "$tempDir\*" ubuntu@52.76.165.218:~/sahros/

# Clean up temp directory
Remove-Item -Path $tempDir -Recurse -Force

Write-Host "✅ Files uploaded successfully!" -ForegroundColor Green

# Step 2: SSH and run setup commands
Write-Host "🔧 Setting up environment on server..." -ForegroundColor Cyan

$setupScript = @'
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
JWT_SECRET=sahros-jwt-secret-key-2024
GEMINI_API_KEY=AIzaSyBrA3vB4h3QF5v54HqHdC2Y7QjY_example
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

echo "✅ Deployment complete!"
echo "📍 Server running on: http://52.76.165.218:5005"
echo "📍 Client running on: http://52.76.165.218:3005"
pm2 list
'@

ssh -i "C:\Users\Arslan Malik\Desktop\shehrozMVP\zubaircrypto.pem" ubuntu@52.76.165.218 $setupScript

Write-Host "`n✅ Deployment finished!" -ForegroundColor Green
Write-Host "📍 Server: http://52.76.165.218:5005" -ForegroundColor Yellow
Write-Host "📍 Client: http://52.76.165.218:3005" -ForegroundColor Yellow
