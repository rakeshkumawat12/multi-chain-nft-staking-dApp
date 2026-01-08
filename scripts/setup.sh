#!/bin/bash

# Multi-Chain NFT Staking dApp - Setup Script
# This script helps you quickly set up the development environment

set -e

echo "🚀 Multi-Chain NFT Staking dApp - Setup Script"
echo "=============================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check Node.js version
echo -e "${BLUE}Checking Node.js version...${NC}"
NODE_VERSION=$(node -v | cut -d 'v' -f 2 | cut -d '.' -f 1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}Error: Node.js version 18 or higher is required${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js version OK${NC}"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}Creating .env file from template...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✓ .env file created${NC}"
    echo -e "${YELLOW}⚠️  Please edit .env file with your API keys and configuration${NC}"
    echo ""
else
    echo -e "${GREEN}✓ .env file exists${NC}"
    echo ""
fi

# Install dependencies
echo -e "${BLUE}Installing dependencies...${NC}"
echo ""

echo -e "${BLUE}1/4 Installing root dependencies...${NC}"
npm install
echo -e "${GREEN}✓ Root dependencies installed${NC}"
echo ""

echo -e "${BLUE}2/4 Installing contract dependencies...${NC}"
cd contracts && npm install && cd ..
echo -e "${GREEN}✓ Contract dependencies installed${NC}"
echo ""

echo -e "${BLUE}3/4 Installing backend dependencies...${NC}"
cd backend && npm install && cd ..
echo -e "${GREEN}✓ Backend dependencies installed${NC}"
echo ""

echo -e "${BLUE}4/4 Installing frontend dependencies...${NC}"
cd frontend && npm install && cd ..
echo -e "${GREEN}✓ Frontend dependencies installed${NC}"
echo ""

# Create necessary directories
echo -e "${BLUE}Creating necessary directories...${NC}"
mkdir -p contracts/deployments
mkdir -p backend/data
mkdir -p backend/logs
mkdir -p frontend/dist
echo -e "${GREEN}✓ Directories created${NC}"
echo ""

echo -e "${GREEN}=============================================="
echo -e "✨ Setup Complete!${NC}"
echo ""
echo -e "${BLUE}Next steps:${NC}"
echo ""
echo "1. Edit your .env file with required configuration:"
echo "   - Alchemy RPC URLs"
echo "   - Private key for deployment"
echo "   - Etherscan API key"
echo "   - Solana reward address"
echo ""
echo "2. Deploy smart contracts (if using EVM):"
echo "   ${YELLOW}cd contracts && npm run deploy:sepolia${NC}"
echo ""
echo "3. Start the development servers:"
echo "   ${YELLOW}npm run dev${NC}"
echo ""
echo "4. Or start services individually:"
echo "   ${YELLOW}npm run dev:backend${NC}  # Backend only"
echo "   ${YELLOW}npm run dev:frontend${NC} # Frontend only"
echo ""
echo "5. Run tests:"
echo "   ${YELLOW}npm test${NC}"
echo ""
echo -e "${GREEN}For more information, see README.md${NC}"
echo ""
