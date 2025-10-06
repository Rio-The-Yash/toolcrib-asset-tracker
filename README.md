# 🔧 Tool Crib Asset Tracker

A full-stack asset tracking system for tool cribs and equipment management using USB camera barcode scanning.

## Tech Stack

- **Backend**: Python Flask, OpenCV, pyzbar
- **Frontend**: HTML5, CSS3, JavaScript (vanilla)
- **Database**: MongoDB in Docker
- **Camera**: USB webcam for barcode/QR scanning

## Features

- 📷 Real-time camera barcode scanning
- ✅ Check-out/Check-in workflow
- 👥 User management with quotas
- 📦 Item inventory with status tracking
- 📊 Transaction history
- 🔍 Search and filter

## Project Structure


toolcrib/
├── backend/ # Flask API
│ ├── app.py
│ ├── .env.example
│ └── requirements.txt
├── frontend/ # HTML/CSS/JS
│ ├── index.html
│ ├── css/
│ └── js/
└── deploy/ # Docker setup
├── docker-compose.yml
└── init-scripts/

## Quick Start

### 1. Clone the repository

git clone https://github.com/YOUR-USERNAME/toolcrib.git
cd toolcrib

### 2. Start MongoDB
cd deploy
docker compose up -d


### 3. Setup Backend
cd ../backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env # Edit with your credentials
python app.py


### 4. Start Frontend
cd ../frontend
python3 -m http.server 8080


### 5. Open in browser
http://localhost:8080


## Environment Variables

Create `backend/.env` file:
MONGO_URI=mongodb://assetadmin:changeme@localhost:27017/toolcrib?authSource=toolcrib
FLASK_ENV=development
FLASK_DEBUG=True


## Raspberry Pi Deployment

1. Change MongoDB image to `mongo:4.4.18` in `deploy/docker-compose.yml`
2. Install system dependencies: `sudo apt install libzbar0`
3. Follow Quick Start steps on Pi

## License

MIT
EOFgit clone https://github.com/YOUR-USERNAME/toolcrib.git
cd toolcrib


### 2. Start MongoDB
cd deploy
docker compose up -d


### 3. Setup Backend
cd ../backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env # Edit with your credentials
python app.py


### 4. Start Frontend
cd ../frontend
python3 -m http.server 8080


### 5. Open in browser
http://localhost:8080


## Environment Variables

Create `backend/.env` file:
MONGO_URI=mongodb://assetadmin:changeme@localhost:27017/toolcrib?authSource=toolcrib
FLASK_ENV=development
FLASK_DEBUG=True


## Raspberry Pi Deployment

1. Change MongoDB image to `mongo:4.4.18` in `deploy/docker-compose.yml`
2. Install system dependencies: `sudo apt install libzbar0`
3. Follow Quick Start steps on Pi

## License

MIT
