<div align="center">

# 🔧 Tool Crib Asset Tracker

### USB Camera-Based Barcode Scanning System for Equipment Management

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.0+-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-6.0-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![OpenCV](https://img.shields.io/badge/OpenCV-4.0+-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white)](https://opencv.org/)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

<p align="center">
  <a href="#-features">Features</a> •
  <a href="#-demo">Demo</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-deployment">Deployment</a> •
  <a href="#-contributing">Contributing</a>
</p>

</div>

---

## 📋 Overview

**Tool Crib Asset Tracker** is a full-stack web application designed for tool cribs, workshops, and equipment rooms. It uses real-time USB camera barcode scanning to manage inventory check-out/check-in workflows, track users, monitor item status, and generate audit reports.

Built for **Ubuntu development** and **Raspberry Pi deployment**, this system provides an intuitive HTML5 interface accessible via any browser on the local network, making it perfect for kiosk-style installations with touchscreens.

---

## ✨ Features

### 📷 Camera Scanning
- **Real-time barcode/QR detection** using OpenCV + pyzbar
- Works with any USB webcam (UVC-compatible)
- Browser-based camera preview with instant feedback
- Supports Code-39, Code-128, QR codes, EAN, UPC

### 📦 Inventory Management
- Add/edit/search items with barcodes
- Track item status: `available`, `out`, `maintenance`
- Category organization and location tracking
- Serial number support

### 👥 User Management
- Employee ID-based user registry
- Configurable checkout quotas per user
- Role-based access (technician, engineer, supervisor)
- Active/inactive user status

### ✅ Workflow
- **Check-out**: Scan item → Select user → Set due date → Confirm
- **Check-in**: Scan item → Add condition notes → Return
- Automatic status updates and transaction logging
- Overdue item alerts

### 📊 Reports & Audit
- Transaction history with timestamps
- Overdue items report
- User checkout history
- CSV export for external analysis
- Full audit trail

### 🚀 Production-Ready
- MongoDB with authentication and indexes
- Docker Compose for consistent deployments
- Environment-based configuration
- Persistent data storage
- Scalable architecture

---

## 🎬 Demo

> *Add screenshots or GIF demos here after testing*

```
[Screenshot: Camera Scan Interface]
[Screenshot: Check-out Flow]
[Screenshot: Items Inventory]
```

---

## 🛠 Tech Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Backend** | Python 3.10+, Flask | REST API, business logic |
| **Database** | MongoDB 6.0 (Docker) | Document storage, transactions |
| **Computer Vision** | OpenCV, pyzbar | Barcode/QR detection |
| **Frontend** | HTML5, CSS3, Vanilla JS | Browser-based GUI |
| **Deployment** | Docker Compose | Container orchestration |
| **Dev Platform** | Ubuntu 22.04+ | Development environment |
| **Target Platform** | Raspberry Pi 4/5 | Production deployment |

---

## 🚀 Quick Start

### Prerequisites

- **Ubuntu 22.04+** (or any Linux with Docker support)
- **Python 3.10+**
- **Docker** and **Docker Compose** ([installation guide](https://docs.docker.com/engine/install/ubuntu/))
- **USB webcam** (for barcode scanning)
- **Git**

### Installation

#### 1️⃣ Clone the Repository

```bash
git clone https://github.com/Rio-The-Yash/toolcrib-asset-tracker.git
cd toolcrib-asset-tracker
```

#### 2️⃣ Start MongoDB

```bash
cd deploy
docker compose up -d

# Verify MongoDB is running
docker ps
docker logs -f mongodb
```

MongoDB will initialize with:
- 3 sample users (technicians/engineers)
- 5 sample items (multimeter, drill, oscilloscope, etc.)
- Pre-configured indexes for fast queries

#### 3️⃣ Setup Backend

```bash
cd ../backend

# Create virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install Flask flask-cors pymongo python-dotenv opencv-python pyzbar

# Create environment file
cp .env.example .env
# Edit .env if you changed MongoDB credentials

# Start Flask API
python app.py
```

Backend will run on `http://localhost:5000`

#### 4️⃣ Start Frontend

Open a new terminal:

```bash
cd frontend
python3 -m http.server 8080
```

Frontend will be available at `http://localhost:8080`

#### 5️⃣ Test the Application

1. Open browser: `http://localhost:8080`
2. Allow camera permissions when prompted
3. Try scanning a barcode (print a test barcode or use a product)
4. Navigate through tabs: Scan → Check Out → Check In → Items → Users

---

## 📁 Project Structure

```
toolcrib-asset-tracker/
├── backend/                  # Flask API server
│   ├── app.py               # Main application
│   ├── .env.example         # Environment template
│   ├── .env                 # Actual config (gitignored)
│   ├── requirements.txt     # Python dependencies
│   └── .venv/               # Virtual environment (gitignored)
│
├── frontend/                # HTML5 web interface
│   ├── index.html           # Single-page app
│   ├── css/
│   │   └── styles.css       # UI styles
│   └── js/
│       └── app.js           # Client-side logic
│
├── deploy/                  # Docker configuration
│   ├── docker-compose.yml   # MongoDB service
│   ├── init-scripts/
│   │   └── init-mongo.js    # Database seed script
│   └── mongo-data/          # Persistent storage (gitignored)
│
├── .gitignore               # Git exclusions
├── README.md                # This file
└── LICENSE                  # MIT license
```

---

## 🔧 Configuration

### Environment Variables

Create `backend/.env` based on `.env.example`:

```env
# MongoDB Connection
MONGO_URI=mongodb://assetadmin:changeme@localhost:27017/toolcrib?authSource=toolcrib

# Flask Configuration
FLASK_ENV=development
FLASK_DEBUG=True
```

### Database Schema

**Collections:**
- `users`: Employee registry with quotas
- `items`: Inventory with barcode, status, location
- `transactions`: Check-out/check-in history
- `audits`: System activity log

**Indexes:**
- `items.barcode` (unique)
- `users.employeeId` (unique)
- Text search on `items.name` and `items.category`
- Transaction lookups on `itemId`, `userId`, `dueDate`

---

## 📱 API Endpoints

### Barcode Scanning
- `POST /api/decode` - Decode barcode from uploaded image

### Items
- `GET /api/items` - List all items (with optional search `?q=`)
- `GET /api/items/<barcode>` - Get item by barcode
- `POST /api/items` - Create new item

### Users
- `GET /api/users` - List all users
- `POST /api/users` - Create new user

### Transactions
- `POST /api/transactions/checkout` - Check out item
- `POST /api/transactions/checkin` - Check in item
- `GET /api/transactions` - Transaction history

### Reports
- `GET /api/reports/overdue` - Get overdue items

### Health
- `GET /api/health` - API status check

---

## 🖥 Raspberry Pi Deployment

### Hardware Requirements
- Raspberry Pi 4 (4GB+) or Pi 5
- 64-bit Raspberry Pi OS
- USB webcam
- Optional: 7" touchscreen for kiosk mode

### Deployment Steps

#### 1. Prepare Raspberry Pi

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install dependencies
sudo apt install -y git python3-pip python3-venv libzbar0 docker.io docker-compose

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker
```

#### 2. Clone and Setup

```bash
git clone https://github.com/Rio-The-Yash/toolcrib-asset-tracker.git
cd toolcrib-asset-tracker
```

#### 3. Modify for ARM

Edit `deploy/docker-compose.yml`:

```yaml
services:
  mongodb:
    image: mongo:4.4.18  # ARM-compatible version
    # ... rest of config
```

#### 4. Run Setup

```bash
# Start database
cd deploy && docker compose up -d

# Setup backend
cd ../backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py &

# Serve frontend
cd ../frontend
python3 -m http.server 8080 &
```

#### 5. Auto-Start on Boot (Optional)

Create systemd services for Flask and frontend to start on boot. See [deployment guide](docs/deployment.md) for details.

---

## 🧪 Testing

### Test Camera Detection

```bash
# Test camera device
ls /dev/video*

# Quick OpenCV test
python3 -c "import cv2; print('OpenCV version:', cv2.__version__)"
```

### Test API Endpoints

```bash
# Health check
curl http://localhost:5000/api/health

# Get items
curl http://localhost:5000/api/items

# Get users
curl http://localhost:5000/api/users
```

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Development Guidelines

- Follow PEP 8 for Python code
- Use meaningful commit messages
- Update README for significant changes
- Test on both Ubuntu and Raspberry Pi if possible

---

## 🐛 Troubleshooting

### MongoDB won't start on Raspberry Pi
**Solution**: Change image to `mongo:4.4.18` in `docker-compose.yml`

### Camera not detected
**Solution**: Check permissions with `ls -l /dev/video*` and add user to `video` group: `sudo usermod -aG video $USER`

### pyzbar import error
**Solution**: Install system library: `sudo apt install libzbar0`

### CORS errors in browser
**Solution**: Ensure Flask CORS is enabled and frontend/backend URLs match

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Yash Gupta** (Rio-The-Yash)

- GitHub: [@Rio-The-Yash](https://github.com/Rio-The-Yash)
- Project Link: [https://github.com/Rio-The-Yash/toolcrib-asset-tracker](https://github.com/Rio-The-Yash/toolcrib-asset-tracker)

---

## 🙏 Acknowledgments

- [OpenCV](https://opencv.org/) - Computer vision library
- [pyzbar](https://github.com/NaturalHistoryMuseum/pyzbar) - Barcode decoding
- [Flask](https://flask.palletsprojects.com/) - Web framework
- [MongoDB](https://www.mongodb.com/) - Database
- [Shields.io](https://shields.io/) - README badges

---

<div align="center">

**⭐ Star this repo if you find it helpful!**

Made with ❤️ for makers, engineers, and workshop managers

</div>
