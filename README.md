# AI-Powered Vendor Risk & Compliance Management Platform

A highly secure, multi-tenant Software-as-a-Service (SaaS) application designed for enterprise risk assessment, automated contract compliance analysis, and real-time vendor monitoring.

---

## 🚀 Key Features

1. **Multi-Tenant Logical Isolation**: Shared database architecture utilizing Mongoose query middleware to enforce tenant segregation (`tenantId` scopes) and prevent cross-tenant data leakage.
2. **Role-Based Access Control (RBAC)**: Fine-grained user role management (`SuperAdmin`, `Admin`, `RiskAssessor`, `Viewer`, `VendorContact`).
3. **Advanced Security**: JWT access token rotation with HTTP-only Refresh tokens, and Multi-Factor Authentication (MFA) via Google Authenticator (TOTP).
4. **AI Contract Analysis & OCR**: Ingestion of PDF and image documents, text extraction using `pdf-parse` and `Tesseract.js`, and semantic evaluation (clause analysis, compliance warning extraction) via OpenAI.
5. **RAG Vector Search Workspace**: Contract query chat running on vectorized document segments using local Cosine Similarity fallbacks for reliable offline development.
6. **Weighted Risk Scoring Engine**: Calculates vendor risk indices (0-100) and risk tiers (Low, Medium, High, Critical) using industry baselines, questionnaire grades, and AI contract outputs.
7. **Approval Workflows**: Review request state machine (Draft -> Pending -> Approved/Rejected) with comments logging.
8. **Stripe Billing Integration**: Seat-based plan checkouts (Basic, Professional, Enterprise) and automated Stripe webhook listeners, with developer mock activate bypass options.
9. **Real-Time WebSockets Sockets**: Notification pushes on vendor, document, and review events using Socket.IO.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, Vite, Tailwind CSS, Material UI (MUI v6), Redux Toolkit, React Query, Recharts, Socket.IO Client.
- **Backend**: Node.js, Express, MongoDB Mongoose, Redis Client, Socket.IO, Stripe API, OpenAI API.
- **Infrastructure**: Docker, Docker Compose, Nginx.

---

## 📂 Project Structure

```
/
├── backend/
│   ├── src/
│   │   ├── config/             # Database connectors & Stripe/OpenAI wraps
│   │   ├── controllers/        # Express REST handles (Auth, Vendor, Risk, etc.)
│   │   ├── middleware/         # Auth require, RBAC restriction, Rate limits, Scopes
│   │   ├── models/             # Mongoose schemas (Tenant, User, Vendor, Document, etc.)
│   │   ├── routes/             # Express routes mount points
│   │   ├── services/           # Sockets, Stripe webhook, OCR, OpenAI RAG
│   │   └── utils/              # Text splitters, cosine vectors helpers
│   ├── testEndpoints.js        # REST integration test script
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/         # Sidebar, Header, ProtectedRoute wrappers
│   │   ├── context/            # AuthContext, SocketContext providers
│   │   ├── pages/              # Dashboard, Vendors, RAG Workspaces, Billing, Settings
│   │   ├── redux/              # RTK Store & Alert slices
│   │   ├── theme/              # Custom MUI Dark theme
│   │   └── index.css           # Tailwind base styles & glass UI tokens
│   ├── nginx.conf
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## ⚙️ Quick Start Installation

### Prerequisites

- Node.js (v18+)
- MongoDB (running locally or Atlas)
- Redis Server (local or fallback configuration)
- Docker Desktop (for containerized setup)

### Step 1: Clone and Install Dependencies

From the root project directory, run:
```bash
npm run install:all
```
This command installs the dependencies for the root orchestrator, backend server, and React client.

### Step 2: Configure Environment Variables

Create a `.env` file in the root directory:
```bash
cp .env.example .env
```
Ensure your configuration parameters match:
- `MONGODB_URI`: Local or Atlas connection string.
- `REDIS_URL`: Redis URI.
- `OPENAI_API_KEY`: Required for AI contract RAG features (falls back to mock analytics if dummy/missing).
- `STRIPE_SECRET_KEY`: Stripe gateway token (unlocks direct sandbox testing if using mock parameters).

### Step 3: Run the Application (Development)

To boot both backend and frontend servers in hot-reload development mode:
```bash
npm run dev
```
- Backend will start on: [http://localhost:5000](http://localhost:5000)
- Frontend client will start on: [http://localhost:5173](http://localhost:5173)

---

## 🧪 Integration Verification Tests

Verify the database connectivity, multi-tenant workspace provisioning, login tokens, and vendor CRUD operations:

1. Ensure the backend server is running (`npm run dev:backend` or `node backend/src/server.js`).
2. Open another terminal in the root directory and execute:
```bash
node backend/testEndpoints.js
```
The test suite pings active routes and reports step-by-step success outputs.

---

## 🐳 Containerized Deployment (Docker Compose)

Launch the MERN stack alongside MongoDB and Redis inside isolated containers:

```bash
docker-compose up --build
```
This command builds and connects:
- **MongoDB** container mapping database storage to local volume.
- **Redis** caching service container.
- **Node.js** Backend API container on port 5000.
- **React** Frontend client container served via high-performance **Nginx** on port 5173.
