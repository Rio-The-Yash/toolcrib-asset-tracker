#!/bin/bash

# Tool Crib Asset Tracker - Auto Setup Script
# Run this after cloning the repository

set -e  # Exit on error

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Tool Crib Asset Tracker - Setup${NC}"
echo -e "${BLUE}========================================${NC}\n"

# Get project root (current directory)
PROJECT_ROOT="$(pwd)"
echo -e "${GREEN}Project root: ${YELLOW}$PROJECT_ROOT${NC}\n"

# Check if we're in the right directory
if [ ! -f "setup.sh" ] || [ ! -d "backend" ] || [ ! -d "frontend" ]; then
    echo -e "${RED}Error: Please run this script from the project root directory${NC}"
    echo -e "${YELLOW}Usage: cd toolcrib-asset-tracker && ./setup.sh${NC}"
    exit 1
fi

# Step 1: Check for required tools
echo -e "${BLUE}Checking prerequisites...${NC}"

# Check Python
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}Error: Python 3 is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Python 3 found${NC}"

# Check Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}Error: Docker is not installed${NC}"
    echo -e "${YELLOW}Install Docker: https://docs.docker.com/engine/install/${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker found${NC}"

# Check Docker Compose
if ! docker compose version &> /dev/null; then
    echo -e "${RED}Error: Docker Compose is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker Compose found${NC}"

echo

# Step 2: Create backend .env if it doesn't exist
echo -e "${BLUE}Setting up configuration...${NC}"
if [ ! -f "backend/.env" ]; then
    echo -e "${YELLOW}Creating backend/.env from template...${NC}"
    cp backend/.env.example backend/.env
    echo -e "${GREEN}✓ Backend .env created${NC}"
else
    echo -e "${GREEN}✓ Backend .env already exists${NC}"
fi

# Step 3: Setup Python virtual environment
echo -e "\n${BLUE}Setting up Python environment...${NC}"
cd backend

if [ ! -d ".venv" ]; then
    echo -e "${YELLOW}Creating virtual environment...${NC}"
    python3 -m venv .venv
    echo -e "${GREEN}✓ Virtual environment created${NC}"
else
    echo -e "${GREEN}✓ Virtual environment already exists${NC}"
fi

# Activate and install dependencies
echo -e "${YELLOW}Installing Python dependencies...${NC}"
source .venv/bin/activate
pip install --upgrade pip --quiet
pip install -r requirements.txt --quiet
deactivate

echo -e "${GREEN}✓ Python dependencies installed${NC}"
cd "$PROJECT_ROOT"

# Step 4: Check if MongoDB is running
echo -e "\n${BLUE}Setting up MongoDB...${NC}"
if docker ps | grep -q mongodb; then
    echo -e "${YELLOW}MongoDB container is already running${NC}"
    read -p "Restart MongoDB? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        cd deploy
        docker compose down
        docker compose up -d
        cd "$PROJECT_ROOT"
        echo -e "${GREEN}MongoDB restarted${NC}"
        echo -e "${YELLOW}Waiting 10 seconds for initialization...${NC}"
        sleep 10
    fi
else
    echo -e "${YELLOW}Starting MongoDB...${NC}"
    cd deploy
    docker compose up -d
    cd "$PROJECT_ROOT"
    echo -e "${GREEN}✓ MongoDB started${NC}"
    echo -e "${YELLOW}Waiting 10 seconds for initialization...${NC}"
    sleep 10
fi

# Step 5: Create helper scripts
echo -e "\n${BLUE}Creating helper scripts...${NC}"

# Create start.sh
cat > start.sh << 'STARTEOF'
#!/bin/bash

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

PROJECT_ROOT="$(pwd)"
cd "$PROJECT_ROOT"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Starting Tool Crib Asset Tracker${NC}"
echo -e "${BLUE}========================================${NC}\n"

# Check if MongoDB is running
if ! docker ps | grep -q mongodb; then
    echo -e "${GREEN}Starting MongoDB...${NC}"
    cd deploy
    docker compose up -d
    cd "$PROJECT_ROOT"
    sleep 3
else
    echo -e "${GREEN}✓ MongoDB already running${NC}"
fi

# Start Flask backend
echo -e "${GREEN}Starting Flask backend...${NC}"
cd backend
source .venv/bin/activate
nohup python app.py > ../flask.log 2>&1 &
FLASK_PID=$!
echo $FLASK_PID > ../flask.pid
deactivate
cd "$PROJECT_ROOT"
sleep 2

# Start frontend server
echo -e "${GREEN}Starting frontend server...${NC}"
cd frontend
nohup python3 -m http.server 8080 > ../frontend.log 2>&1 &
FRONTEND_PID=$!
echo $FRONTEND_PID > ../frontend.pid
cd "$PROJECT_ROOT"
sleep 2

echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}✅ All services started!${NC}"
echo -e "${GREEN}========================================${NC}\n"

echo -e "${BLUE}Access the application:${NC}"
echo -e "  🌐 Frontend: ${YELLOW}http://localhost:8080${NC}"
echo -e "  🔌 Backend API: ${YELLOW}http://localhost:5000/api/health${NC}"
echo -e "  🗄️  MongoDB: ${YELLOW}localhost:27017${NC}\n"

echo -e "${BLUE}Useful commands:${NC}"
echo -e "  Check status: ${YELLOW}./status.sh${NC}"
echo -e "  View logs: ${YELLOW}tail -f flask.log${NC}"
echo -e "  Stop services: ${YELLOW}./stop.sh${NC}\n"

echo -e "${GREEN}Services are running in the background${NC}"
echo -e "${YELLOW}Press Ctrl+C to close this message (services will keep running)${NC}\n"
STARTEOF

chmod +x start.sh

# Create stop.sh
cat > stop.sh << 'STOPEOF'
#!/bin/bash

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

PROJECT_ROOT="$(pwd)"
cd "$PROJECT_ROOT"

echo -e "${YELLOW}Stopping Tool Crib Asset Tracker...${NC}\n"

# Stop Flask
if [ -f flask.pid ]; then
    FLASK_PID=$(cat flask.pid)
    if ps -p $FLASK_PID > /dev/null 2>&1; then
        echo -e "${GREEN}Stopping Flask backend (PID: $FLASK_PID)...${NC}"
        kill $FLASK_PID 2>/dev/null || true
        rm flask.pid
    else
        rm -f flask.pid
    fi
fi

# Stop Frontend
if [ -f frontend.pid ]; then
    FRONTEND_PID=$(cat frontend.pid)
    if ps -p $FRONTEND_PID > /dev/null 2>&1; then
        echo -e "${GREEN}Stopping frontend server (PID: $FRONTEND_PID)...${NC}"
        kill $FRONTEND_PID 2>/dev/null || true
        rm frontend.pid
    else
        rm -f frontend.pid
    fi
fi

# Optionally stop MongoDB
read -p "Stop MongoDB container? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${GREEN}Stopping MongoDB...${NC}"
    cd deploy
    docker compose down
    cd "$PROJECT_ROOT"
fi

echo -e "\n${GREEN}✅ Services stopped${NC}\n"
STOPEOF

chmod +x stop.sh

# Create status.sh
cat > status.sh << 'STATUSEOF'
#!/bin/bash

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

PROJECT_ROOT="$(pwd)"
cd "$PROJECT_ROOT"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Tool Crib Asset Tracker - Status${NC}"
echo -e "${BLUE}========================================${NC}\n"

# Check MongoDB
echo -e "${BLUE}MongoDB:${NC}"
if docker ps | grep -q mongodb; then
    echo -e "  Status: ${GREEN}Running ✓${NC}"
    echo -e "  Port: ${YELLOW}27017${NC}"
else
    echo -e "  Status: ${RED}Stopped ✗${NC}"
fi
echo

# Check Flask
echo -e "${BLUE}Flask Backend:${NC}"
if [ -f flask.pid ] && ps -p $(cat flask.pid) > /dev/null 2>&1; then
    echo -e "  Status: ${GREEN}Running ✓${NC}"
    echo -e "  PID: ${YELLOW}$(cat flask.pid)${NC}"
    echo -e "  URL: ${YELLOW}http://localhost:5000${NC}"
else
    echo -e "  Status: ${RED}Not running ✗${NC}"
fi
echo

# Check Frontend
echo -e "${BLUE}Frontend Server:${NC}"
if [ -f frontend.pid ] && ps -p $(cat frontend.pid) > /dev/null 2>&1; then
    echo -e "  Status: ${GREEN}Running ✓${NC}"
    echo -e "  PID: ${YELLOW}$(cat frontend.pid)${NC}"
    echo -e "  URL: ${YELLOW}http://localhost:8080${NC}"
else
    echo -e "  Status: ${RED}Not running ✗${NC}"
fi
echo

# Test API
echo -e "${BLUE}API Health:${NC}"
if curl -s http://localhost:5000/api/health > /dev/null 2>&1; then
    echo -e "  ${GREEN}Responding ✓${NC}"
else
    echo -e "  ${RED}Not responding ✗${NC}"
fi
echo
STATUSEOF

chmod +x status.sh

echo -e "${GREEN}✓ Helper scripts created${NC}"

# Step 6: Final instructions
echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}✅ Setup Complete!${NC}"
echo -e "${GREEN}========================================${NC}\n"

echo -e "${BLUE}Quick Start:${NC}"
echo -e "  1. Start the application:"
echo -e "     ${YELLOW}./start.sh${NC}\n"
echo -e "  2. Open your browser:"
echo -e "     ${YELLOW}http://localhost:8080${NC}\n"
echo -e "  3. Check status anytime:"
echo -e "     ${YELLOW}./status.sh${NC}\n"
echo -e "  4. Stop services:"
echo -e "     ${YELLOW}./stop.sh${NC}\n"

echo -e "${BLUE}MongoDB Connection:${NC}"
echo -e "  ${YELLOW}mongodb://assetadmin:changeme@localhost:27017/toolcrib?authSource=toolcrib${NC}\n"

echo -e "${GREEN}Happy tracking! 🔧${NC}\n"
