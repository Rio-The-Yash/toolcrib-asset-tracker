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
