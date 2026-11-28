# AWS Student Builder Group — AIMT Lucknow Chapter
### Production-Ready Full-Stack Community Platform with Admin CMS, Event Registration, QR Attendance & Integrated CertifyHub

[![Node.js](https://img.shields.io/badge/Node.js-v18%2B-339933?logo=node.js)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-v18-61DAFB?logo=react)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-GridFS-47A248?logo=mongodb)](https://www.mongodb.com)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v3.4-06B6D4?logo=tailwindcss)](https://tailwindcss.com)
[![Test Suite](https://img.shields.io/badge/Tests-9%20Passing%20(100%25)-brightgreen)](./server/tests/aws_sbg.test.js)

A student-led technical community web platform built for **AWS Student Builder Group at Ambalika Institute of Management & Technology (AIMT), Lucknow, Uttar Pradesh, India**.

---

## ⚡ Key Highlights & Strict Architectural Decisions

1. **Brand Identity & Design System**:
   - Modern Neo-Brutalist + Playful Tech Community + Event Poster Aesthetic inspired by official AWS Student Builder Group and AWS Cloud Quest visual posters.
   - Color Palette: Primary Purple (`#6325E8`), Bright Lime (`#B7FF26`), Yellow (`#FFD329`), Dark (`#17131F`), Off-white (`#FFFEFA`).
   - Oversized bold typography, thick borders, offset drop shadows, pill tags, and crisp micro-interactions.

2. **Strict Product Constraints Complied With**:
   - **NO Projects section** anywhere in navigation, homepage, or database.
   - **NO Join Us section or membership application** anywhere.
   - **NO Mentors section**.
   - **Team Page & CMS**: Strictly contains **ONLY 3 Institutional Leadership Positions**:
     1. Faculty Advisor
     2. Deputy HOD – CSE Department
     3. HOD – CSE Department

3. **Critical Two-Step External AWS Meetup Registration Workflow**:
   - **Step 1**: Participant fills initial details (Full Name, College Email, Roll Number, Branch, Year). Marked as `PENDING_MEETUP_CONFIRMATION`.
   - **Step 2**: External redirect button (`REGISTER ON AWS MEETUP`) opens the official event page in a new tab.
   - **Step 3**: Mandatory Self-Declaration Checkbox: *"I have successfully completed my registration on AWS Meetup."*
   - **Step 4**: Submission triggers confirmation; status moves to `PARTICIPANT_CONFIRMED` with seat locked.
   - **Persistence**: Session survives tab switching and page reloads via SHA-256 session continuation tokens and `sessionStorage`.

4. **Event QR Attendance System**:
   - Dynamic QR code generation for each event embedding verification tokens (`/attendance/verify?eventId=...&token=...`).
   - Projector-ready high-resolution display modal for organizers.
   - Real-time attendance verification with compound unique indexing to eliminate duplicate scan fraud.
   - CSV export for attendance rosters.

5. **Integrated CertifyHub (E-Certificate Engine)**:
   - Dedicated participant retrieval at `/certifications` using Registered Email + College Roll Number.
   - Persistent storage using **MongoDB GridFS** (no temporary local folders).
   - Valid PDF magic-byte checks (`%PDF-`), signed short-lived JWT download tokens, and inline streaming preview.
   - Admin CMS supporting **Single PDF Upload** and **Bulk Ingestion (ZIP archive + CSV mapping roster)** with detailed execution reports.

6. **Featured Historical Event**:
   - *"Cloud Quest – The First Step into AWS"* (26 November 2026) pre-seeded as completed milestone with Speaker Jaineet Deora (Cloud Support Engineer, AWS), 100+ attendees, and verified downloadable certificates.

---

## 🏗️ Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM v7, Lucide React, Canvas Confetti, Axios.
- **Backend**: Node.js (ES Modules), Express.js, JWT, bcryptjs, Helmet, CORS, Express Rate Limit, Multer, PDF-Lib, QRCode, Adm-Zip.
- **Database & Storage**: MongoDB 7.0+, Mongoose 8+, MongoDB GridFS Bucket (`certificates.files` & `certificates.chunks`).
- **Testing**: Node.js Native Test Runner (`node:test`, `node:assert`).

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher
- **MongoDB**: Running locally at `mongodb://127.0.0.1:27017` (or remote cluster via URI)

### 2. Installation
```bash
# Clone or navigate to the repository
cd aws-sbg-aimt

# Install root, server, and client dependencies
npm install
npm --prefix server install
npm --prefix client install
```

### 3. Environment Variables
Server configuration in `aws-sbg-aimt/server/.env`:
```env
PORT=5050
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/aws_sbg_aimt
JWT_SECRET=aws_sbg_aimt_super_secure_jwt_token_secret_key_2026_aimt
CERT_TOKEN_SECRET=aws_sbg_aimt_certificate_access_token_secret_9988
CLIENT_URL=http://localhost:5174
INITIAL_ADMIN_NAME="AWS SBG Lead Administrator"
INITIAL_ADMIN_EMAIL=admin@awssbg-aimt.org
INITIAL_ADMIN_PASSWORD=AwsSbg@Aimt2026!
```

### 4. Database Seeding
Seed the initial database with administrator accounts, events, leadership team, achievements, gallery albums, and sample PDF certificates in GridFS:
```bash
npm run seed
```

### 5. Running the Application

#### Option A: Unified Production Mode (Frontend + Backend on Port 5050)
Build the frontend and run the production server:
```bash
npm run build
npm start
```
Access the application at: **`http://localhost:5050`**

#### Option B: Development Mode (Hot-Reload on 5174 + API on 5050)
```bash
npm run dev
```
- Client with Vite HMR: **`http://localhost:5174`**
- Server REST API: **`http://localhost:5050`**

---

## 🧪 Automated Test Suite (100% Pass)

Execute the end-to-end automated test suite:
```bash
npm test
```
**Test Coverage:**
- `✔ 1. Public Stats Endpoint returns real DB metrics`
- `✔ 2. Public Events Endpoint returns seeded events and captures test event`
- `✔ 3. Team Leadership strictly returns ONLY 3 positions (Faculty Advisor, Deputy HOD, HOD)`
- `✔ 4. Admin Authentication returns valid JWT token`
- `✔ 5. Two-Step External Meetup Registration Flow`
- `✔ 6. QR Attendance Verification and Duplicate Prevention`
- `✔ 7. Integrated CertifyHub Certificate Retrieval & Streaming Preview`
- `✔ 8. Admin CSV Exports & Protected Metrics`
- `✔ 9. Public Contact Inquiry Submission`

---

## 🔑 Default Credentials & Test Data

### Admin CMS Portal
- **URL**: `http://localhost:5050/admin/login`
- **Email**: `admin@awssbg-aimt.org`
- **Password**: `AwsSbg@Aimt2026!`
- *(Includes a one-click "Auto-fill Demo" button on login screen)*

### Pre-Seeded CertifyHub Test Participants
Visit `http://localhost:5050/certifications` and select **Cloud Quest – The First Step into AWS**:
- **Participant 1**: Email `lokesh@example.com` | Roll Number `230001`
- **Participant 2**: Email `rajan@example.com` | Roll Number `230002`
- **Participant 3**: Email `rashi@example.com` | Roll Number `230003`

---

## 🏛️ Institutional Leadership Structure

| Position | Official Role | Department |
|---|---|---|
| **Dr. Priya Verma** | Faculty Advisor | Department of Computer Science & Engineering |
| **Er. Abhishek Kumar** | Deputy HOD – CSE Department | Department of Computer Science & Engineering |
| **Prof. (Dr.) Rajesh Pathak** | HOD – CSE Department | Department of Computer Science & Engineering |

---

## 📂 Project Directory Structure

```
aws-sbg-aimt/
├── client/                      # Vite + React Frontend
│   ├── public/                  # Static assets & SVG logo
│   ├── src/
│   │   ├── api/                 # Axios configured instance
│   │   ├── components/
│   │   │   ├── common/          # Navbar & Footer
│   │   │   └── home/            # Hero, Stats, Events, Team, etc.
│   │   ├── context/             # AuthContext (JWT session)
│   │   ├── layouts/             # AdminLayout CMS sidebar
│   │   ├── pages/               # Public pages (Home, Events, Team, CertifyHub...)
│   │   │   └── admin/           # 10 Admin CMS management modules
│   │   ├── App.jsx              # Central router configuration
│   │   ├── main.jsx             # React DOM entrypoint
│   │   └── index.css            # Custom neo-brutalist Tailwind utilities
│   ├── index.html
│   ├── tailwind.config.js       # Neo-brutalism theme & custom colors
│   └── vite.config.js           # Proxy configuration to port 5050
│
├── server/                      # Node.js + Express Backend
│   ├── src/
│   │   ├── config/              # MongoDB connection & GridFS bucket init
│   │   ├── controllers/         # REST API Controllers
│   │   ├── middleware/          # JWT auth, rate limiters, upload validation
│   │   ├── models/              # Mongoose schemas with compound indexes
│   │   ├── routes/              # Express API route modules
│   │   ├── scripts/             # seed.js (full database populator)
│   │   ├── services/            # Storage (GridFS), QR, Registration, CertifyHub
│   │   ├── validators/          # Input sanitization & PDF magic byte validation
│   │   ├── app.js               # Express application definition
│   │   └── server.js            # Server entrypoint
│   ├── tests/
│   │   └── aws_sbg.test.js      # 9 comprehensive automated tests
│   ├── sample-upload/           # Ready-to-use sample ZIP & CSV files
│   └── package.json
│
├── package.json                 # Monorepo scripts (dev, build, seed, test)
└── README.md                    # Complete technical documentation
```

---

## 🛡️ Security Implementations

- **Persistent GridFS Abstraction**: Direct streaming without storing unprotected physical files on local disks.
- **Magic Byte Validation**: Uploaded certificates are verified for `%PDF-` (`0x25 0x50 0x44 0x46 0x2D`) binary signature.
- **Signed Short-Lived Tokens**: PDF preview and download links use signed JWT access tokens expiring in 30 minutes.
- **Zip-Slip & Bomb Protection**: Bulk ingestion verifies file path canonicalization and caps uncompressed byte quotas.
- **Rate Limiting**: Tiered limiters for registration, attendance QR scanning, certificate downloads, and admin logins.
- **Audit Logging**: Comprehensive admin activity tracking in MongoDB `ActivityLog` collection.

---

© 2026 AWS Student Builder Group at Ambalika Institute of Management & Technology (AIMT), Lucknow, UP, India.
