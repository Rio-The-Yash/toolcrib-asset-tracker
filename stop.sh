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
