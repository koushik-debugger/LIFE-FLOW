# 🩸 LIFE-FLOW — Real-Time Blood Donation & Emergency Network

[![License: MIT](https://img.shields.io/badge/License-MIT-red.svg)](https://opensource.org/licenses/MIT)
[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![Flask](https://img.shields.io/badge/Flask-2.3+-green.svg)](https://flask.palletsprojects.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-Maps-brightgreen.svg)](https://leafletjs.com/)
[![Android](https://img.shields.io/badge/Android-Kotlin-emerald.svg)](https://developer.android.com/)

**LIFE-FLOW** is an intelligent, real-time emergency blood donation matching and tracking platform. It bridges the critical gap between blood donors, recipients, and hospitals with real-time geolocation matching, live map visualizations, push notifications, and dedicated mobile integration.

---

## 🌟 Key Features

- 📍 **Live Interactive Donor & Hospital Map:** Real-time visualization of available donors and emergency blood requests with interactive Leaflet.js maps.
- 🚨 **Emergency Blood Requests:** Create high-priority requests with blood type, units needed, hospital location, and urgency flags.
- 🔔 **Instant Multi-Channel Alerts:** Real-time push notifications and web alerts for urgent blood matching in proximity.
- 📱 **Native Android Mobile App:** Kotlin-based Android application supporting location services and instant emergency alerts.
- 🔒 **Secure Authentication & Role Management:** Firebase Auth & JWT-backed session control for donors, recipients, and administrators.
- ⚡ **RESTful API Architecture:** Seamlessly connects web frontends, mobile devices, and IoT/alert dispatchers.

---

## 🏗️ Project Architecture

```
LIFE-FLOW/
├── app.py                   # Main Flask application & REST API routes
├── config.py                # Environment configurations & secret management
├── models.py                # SQLAlchemy Database Models (Donors, Requests, Users)
├── seed_data.py             # Database initialization & mock data generator
├── generate_qr.py           # QR Code generator for quick emergency check-ins
├── lifeflow.db              # SQLite Database
├── static/                  # Frontend assets
│   ├── css/style.css        # Custom styles & design system
│   ├── js/                  # Client logic (Leaflet maps, Auth, Notifications)
│   └── manifest.json        # PWA Web App Manifest
├── templates/               # Jinja2 HTML Templates
│   ├── index.html           # Main dashboard & live map
│   ├── login.html           # Authentication portal
│   └── ...
└── android-app/             # Native Android Kotlin project
    └── app/src/main/        # Kotlin source files & Android manifest
```

---

## 🚀 Quick Start (Run Locally)

### 1. Prerequisites
- Python 3.10 or higher
- Git

### 2. Clone the Repository
```bash
git clone https://github.com/koushik-debugger/LIFE-FLOW.git
cd LIFE-FLOW
```

### 3. Setup Virtual Environment & Install Dependencies
```bash
# Create virtual environment
python -m venv .venv

# Activate virtual environment
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 4. Initialize Database
```bash
python seed_data.py
```

### 5. Run the Server
```bash
python app.py
```

Open **[http://127.0.0.1:5000](http://127.0.0.1:5000)** in your browser!

---

## ☁️ Deployment Guide

### Deploying to Render.com (Free Flask Hosting)
1. Fork or push this repository to GitHub.
2. Sign up at [Render.com](https://render.com/).
3. Create a new **Web Service** and connect `https://github.com/koushik-debugger/LIFE-FLOW`.
4. Configure settings:
   - **Environment:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:app` (or `python app.py`)
5. Click **Deploy** to get your public live URL!

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).