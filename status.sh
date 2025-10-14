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
