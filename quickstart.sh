#!/bin/bash

# MathHub Quick Start Script
# This script sets up and starts the new MathHub application

set -e

echo "🚀 MathHub Quick Start"
echo "====================="
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Please run this script from the project root"
    exit 1
fi

# Install dependencies
echo "📦 Installing dependencies..."
echo ""

if [ ! -d "server/node_modules" ]; then
    echo "Installing server dependencies..."
    cd server && npm install && cd ..
fi

if [ ! -d "client/node_modules" ]; then
    echo "Installing client dependencies..."
    cd client && npm install && cd ..
fi

# Setup database
echo ""
echo "🗄️  Setting up database..."
cd server

if [ ! -f "prisma/dev.db" ]; then
    echo "Generating Prisma client..."
    npm run prisma:generate
    
    echo "Running migrations..."
    npm run prisma:migrate
else
    echo "Database already exists. Generating Prisma client..."
    npm run prisma:generate
fi

cd ..

# Start the application
echo ""
echo "✅ Setup complete!"
echo ""
echo "Starting development servers..."
echo "- Server: http://localhost:4000"
echo "- Client: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop"
echo ""

# Run dev servers
npm run dev
