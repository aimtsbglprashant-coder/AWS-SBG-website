# AWS Student Builder Group — AIMT Lucknow Chapter
### Production-Ready Full-Stack Community Platform with Admin CMS, Event Registration, QR Attendance & Integrated CertifyHub

[![Node.js](https://img.shields.io/badge/Node.js-v18%2B-339933?logo=node.js)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-v18-61DAFB?logo=react)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-GridFS-47A248?logo=mongodb)](https://www.mongodb.com)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v3.4-06B6D4?logo=tailwindcss)](https://tailwindcss.com)
[![Test Suite](https://img.shields.io/badge/Tests-9%20Passing%20(100%25)-brightgreen)](./server/tests/aws_sbg.test.js)

A student-led technical community web platform built for **AWS Student Builder Group at Ambalika Institute of Management & Technology (AIMT), Lucknow, Uttar Pradesh, India**.

---

## ⚡ Project Overview & Architecture

The **AWS Student Builder Group (AIMT)** web platform is a full-stack MERN application engineered for managing cloud computing workshops, technical events, community engagement, and end-to-end digital credentialing.

### Key Architectural Modules

1. **Brand Identity & Design System**:
   - **Modern Neo-Brutalist + Playful Tech Community Aesthetic**: Inspired by AWS community posters and developer graphics.
   - **Color System**: Primary Purple (`#6325E8`), Bright Lime (`#B7FF26`), Yellow (`#FFD329`), Dark Charcoal (`#17131F`), Off-white Background (`#FFFEFA`).
   - High-contrast layouts, thick 2px–4px borders, hard offset drop shadows (`shadow-neo`), rounded pill badges, and responsive typography.

2. **Two-Step External AWS Meetup Registration Workflow**:
   - **Step 1 — Local Enrollment**: Collects student registration details (Full Name, College Email, Roll Number, Branch, Academic Year).
   - **Step 2 — Official Meetup Redirect**: Redirects the user to the official AWS Meetup / Community event page.
   - **Step 3 — Self-Declaration & Confirmation**: Enforces user confirmation (*"I have successfully completed my registration on AWS Meetup"*).
   - **Resilience**: Registration session persists across tab switching and reloads via cryptographic session tokens.

3. **Live QR Attendance Verification System**:
   - Generates event-specific QR codes with cryptographically signed verification tokens.
   - Projector-ready high-resolution display modal for workshop organizers.
   - Prevents duplicate scans and fraudulent entries via compound database indexing.
   - Real-time attendance verification endpoint (`/attendance/verify`).
   - One-click CSV roster export for administrative reporting.

4. **Integrated CertifyHub (E-Certificate Engine)**:
   - Self-service participant certificate lookup (`/certifications`) via **Registered Email** and **College Roll Number**.
   - Persistent storage powered by **MongoDB GridFS** (`certificates.files` and `certificates.chunks`), avoiding temporary or ephemeral local storage.
   - **Security**: Binary magic-byte validation (`%PDF-`), signed short-lived JWT download tokens, and secure inline streaming preview.
   - **Bulk Management**: Admin CMS supports single PDF uploads and bulk ingestion via ZIP archive + CSV mapping roster with automated integrity validation.

5. **Institutional Leadership Representation**:
   - Structured leadership hierarchy strictly representing institutional governance:
     1. Faculty Advisor (Department of Computer Science & Engineering)
     2. Deputy Head of Department (Department of Computer Science & Engineering)
     3. Head of Department (Department of Computer Science & Engineering)

6. **Comprehensive Admin CMS**:
   - Role-based JWT authentication with protected HTTP-only cookie sessions.
   - Full management modules for Events, Event Reports, Registrations, Attendance, Refreshments, Certifications (CertifyHub), Team Leadership, Gallery, Contact Messages, and Website Settings.
   - Audit logging for administrative operations.

7. **Event Report Management System (`/admin/reports`)**:
   - **Hybrid Event Prefill**: Pulls available event metadata, speakers, organizing team leads from MongoDB `TeamMember`, linked gallery photographs, and verified registration/attendance counts without modifying source events.
   - **Multi-Section Post-Event Form + Autosave**: Covers Overview, Objective, Structure, Dynamic Topics with nested bullets, Session Highlights, Feedback & Takeaways, Organizing Team, and Supporting Documents (GridFS + Cloudinary).
   - **Grounded AI Section Drafting**: Supports independent section drafting and regeneration (`objective`, `sessionHighlights`, `feedbackAndTakeaways`, `conclusion`) via optional `GEMINI_API_KEY` or `OPENAI_API_KEY` with a deterministic grounded fallback when no API key is configured.
   - **A4 PDF Generator & Versioned History**: Generates multi-page A4 institutional PDFs with AIMT/CSE header, official AWS SBG logo, running headers/footers, page numbers, photo gallery, optional Proposal Letter PDF appendix merging via `pdfkit` + `pdf-lib`, and non-destructive version preservation in MongoDB GridFS.

---

## 🏗️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, React Router DOM, Lucide React, Axios, Canvas Confetti |
| **Backend** | Node.js (ES Modules), Express.js, JWT, bcryptjs, Helmet, CORS, Express Rate Limit, Multer, PDFKit, PDF-Lib, QRCode, Adm-Zip, ExcelJS |
| **Database & Storage** | MongoDB, Mongoose ODM, MongoDB GridFS Bucket |
| **Testing** | Node.js Native Test Runner (`node:test`, `node:assert`) |

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher
- **MongoDB**: Community Server v6.0+ (running locally or remote cluster via connection string)

### 2. Repository Setup
```bash
# Clone the repository
git clone https://github.com/aimtsbglprashant-coder/AWS-SBG-website.git
cd AWS-SBG-website

# Install dependencies across monorepo
npm install
npm --prefix server install
npm --prefix client install
```

### 3. Environment Configuration
Create environment configuration files using the provided `.env.example` templates:

#### Backend (`server/.env`):
```env
PORT=5050
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/aws_sbg_aimt
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
CERT_TOKEN_SECRET=your_cert_access_token_secret
CLIENT_URL=http://localhost:5174
INITIAL_ADMIN_NAME="AWS SBG Administrator"
INITIAL_ADMIN_EMAIL=admin@awssbg-aimt.org
INITIAL_ADMIN_PASSWORD=your_secure_admin_password

# Optional AI Drafting Providers for Event Reports (grounded fallback active if omitted)
# GEMINI_API_KEY=your_gemini_api_key
# OPENAI_API_KEY=your_openai_api_key
```

#### Frontend (`client/.env`):
```env
VITE_API_URL=http://localhost:5050/api
```

### 4. Database Initialization
Initialize the database with default settings, initial admin account, and structure:
```bash
npm run seed
```

### 5. Running the Application

#### Development Mode (Concurrent with Vite HMR):
```bash
npm run dev
```
- **Frontend App**: `http://localhost:5174`
- **Backend API**: `http://localhost:5050`
- **API Health Check**: `http://localhost:5050/health`

#### Production Build & Serve:
```bash
npm run build
npm start
```
The Express backend serves the optimized client bundle on `http://localhost:5050`.

---

## 🧪 Automated Testing

The project includes an end-to-end integration and unit test suite verifying database models, API routes, security guards, and certificate generation:

```bash
npm test
```

**Test Coverage Highlights:**
- Public statistics calculation from live collections
- Event querying and upcoming/past lifecycle handling
- Institutional leadership hierarchy compliance
- Admin authentication and JWT token verification
- Two-step external Meetup registration flow
- QR attendance verification and duplicate prevention
- CertifyHub GridFS certificate retrieval and streaming
- Protected administrative CSV data exports
- Contact inquiry submission and validation
- Event Report Management System lifecycle (prefill, autosave, grounded AI drafting, GridFS uploads, role checks, A4 multi-page PDF generation & version history)

---

## 📂 Project Structure

```
AWS-SBG-website/
├── client/                      # Frontend Application (React + Vite)
│   ├── public/                  # Public static assets & SVG branding
│   ├── src/
│   │   ├── api/                 # Axios HTTP client configuration
│   │   ├── assets/              # Icons, logos, and illustration assets
│   │   ├── components/
│   │   │   ├── common/          # Navigation bar, footer, shared UI components
│   │   │   └── home/            # Hero, stats, events, and preview sections
│   │   ├── context/             # Authentication & session context
│   │   ├── hooks/               # Custom React hooks
│   │   ├── layouts/             # Public and Admin CMS layouts
│   │   ├── pages/               # Public route views & Admin CMS sub-pages
│   │   │   └── admin/           # Administrative management consoles
│   │   ├── routes/              # Application route definitions
│   │   ├── services/            # Frontend API client services
│   │   ├── utils/               # Formatting and helper utilities
│   │   ├── App.jsx              # Root component
│   │   ├── main.jsx             # React entrypoint
│   │   └── index.css            # Tailwind CSS & neo-brutalist theme rules
│   ├── tailwind.config.js       # Color tokens, shadows, and design presets
│   └── vite.config.js           # Vite build and dev proxy configuration
│
├── server/                      # Backend REST API (Node.js + Express)
│   ├── src/
│   │   ├── config/              # Database connection and GridFS initialization
│   │   ├── controllers/         # REST API request handlers
│   │   ├── middleware/          # Auth, error handling, rate limiting, Multer
│   │   ├── models/              # Mongoose data schemas
│   │   ├── routes/              # Express API route modules
│   │   ├── scripts/             # Database seeding and cleanup utilities
│   │   ├── services/            # GridFS storage, QR codes, certificate generator
│   │   ├── utils/               # Server utility functions
│   │   ├── validators/          # Input sanitization and payload validators
│   │   ├── app.js               # Express application setup
│   │   └── server.js            # Server listener entrypoint
│   ├── tests/                   # Automated integration test suite
│   ├── sample-upload/           # Sample bulk upload templates (ZIP & CSV)
│   └── package.json
│
├── .gitignore                   # Excludes dependencies, logs, and .env secrets
├── package.json                 # Monorepo root scripts
└── README.md                    # Project documentation
```

---

## 🛡️ Security Implementations

- **MongoDB GridFS Persistence**: Certificates are streamed directly from MongoDB GridFS chunks without exposing physical file paths.
- **File Validation & Magic Bytes**: Certificate upload pipelines inspect binary headers for the `%PDF-` signature to block malicious file spoofing.
- **Signed Short-Lived Tokens**: Certificate preview and download URLs use time-limited cryptographic tokens.
- **Zip-Slip & Resource Protection**: Bulk decompression validates canonical file target paths and limits archive sizes.
- **Layered Rate Limiting**: Dedicated rate limits for login attempts, registration submissions, and public certificate lookups.
- **Secure HTTP Headers & CORS**: Configured with Helmet and origin whitelisting.
- **Audit Logging**: All administrative actions are recorded with timestamps, action codes, and user agents.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
