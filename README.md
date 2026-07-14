<p align="center">
  <img src="https://img.shields.io/badge/Cognita-Academic%20Intelligence-7c3aed?style=for-the-badge&logo=bookstack&logoColor=white" alt="Cognita Banner" />
</p>

<h1 align="center">Cognita</h1>

<p align="center">
  <b>AI-Driven Classroom Collaboration & Intelligence Platform</b><br/>
  <sub>Real-time collaboration · Analytics-driven insights · Peer mentoring · Role-based access</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/node-%3E%3D18.0.0-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-5.x-000000?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/React-18.x-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/MongoDB-9.x-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Socket.io-4.x-010101?style=flat-square&logo=socket.io&logoColor=white" alt="Socket.io" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.x-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="TailwindCSS" />
  <img src="https://img.shields.io/badge/Vite-5.x-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
</p>

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [API Architecture](#api-architecture)
- [Design System](#design-system)

---

## Overview

**Cognita** is a full-stack classroom collaboration platform that transforms traditional learning management into an intelligent, data-driven experience. Built on the MERN stack with TypeScript, it combines real-time communication, advanced analytics, and AI-powered peer mentoring to help teachers identify at-risk students and recommend interventions — all presented through a distraction-free, paper-inspired **Academic Ledger** interface.

### Who Is It For?

| Role | What They Get |
|------|---------------|
| **Teachers** | Teaching Intelligence dashboard, assignment management with analytics, automated risk detection, peer mentor suggestions, and intervention recommendations. |
| **Students** | Personal Learning Graph, assignment submissions, doubt discussion forum, study material access, and peer mentoring sessions. |
| **Admins** | Full access control and thread moderation capabilities. |

---

## Key Features

### 1. Analytics Intelligence Engine
- **Student Strength Mapping:** Calculates per-subject strength scores derived from marks, submissions, and forum engagement.
- **Risk Indexing:** A composite risk score combining academic performance, submission timeliness, and engagement metrics.
- **Declining Trend Detection:** Identifies students experiencing 20%+ performance drops in recent months.
- **AI-Powered Peer Suggestions:** Automatically pairs struggling students with strong mentors via a round-robin algorithm.

### 2. Assignment & Task Management
- **Full CRUD Lifecycle:** Create, read, update, and evaluate assignments with strict deadlines.
- **Auto-Expiry & Late Tracking:** Assignments auto-expire. The system tracks and flags late submissions automatically.
- **Per-Assignment Analytics:** Live visualization of submission rates and grade distribution.

### 3. Doubt Discussion Forum
- **Threaded Discussions:** A nested, infinite-depth reply tree for robust academic discussions.
- **Teacher Endorsements:** Teachers can mark specific replies as the "Best Answer" for high visibility.
- **Real-Time Synchronisation:** When someone replies to a thread, updates are pushed instantly via WebSockets without requiring a page refresh.

### 4. Real-Time WebSocket Notifications
- Instant push notifications for new assignments, replies, and peer mentorship matching.
- **Optimistic UI Updates:** Instant read-state toggling with background database synchronization.

---

## Architecture

Cognita separates concerns cleanly between a Vite/React client and an Express backend, communicating via REST for CRUD operations and WebSockets for real-time reactivity.

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         CLIENT (React + TS)                         │
│  ┌────────────┐  ┌────────────┐  ┌───────────┐  ┌───────────────┐  │
│  │ Auth Context│  │Socket Ctx  │  │ API Layer │  │  Pages/UI     │  │
│  │ (JWT+Google)│  │(Realtime)  │  │ (Axios)   │  │ (Lazy-loaded) │  │
│  └──────┬─────┘  └──────┬─────┘  └─────┬─────┘  └───────────────┘  │
│         │               │               │                            │
└─────────┼───────────────┼───────────────┼────────────────────────────┘
          │               │               │
          │  WebSocket    │   HTTP/REST   │
          │  (JWT Auth)   │  (/api/*)     │
          ▼               ▼               ▼
┌──────────────────────────────────────────────────────────────────────┐
│                     SERVER (Node.js + Express)                      │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────┐  ┌────────────┐  │
│  │ Auth MW  │  │ Role MW      │  │ Controllers  │  │ Socket.io  │  │
│  │(JWT verify│  │(RBAC check) │  │ (Logic)      │  │ (Events)   │  │
│  └────┬─────┘  └──────┬───────┘  └──────┬───────┘  └─────┬──────┘  │
└───────┼───────────────┼───────────────┼────────────────┼───────────┘
        ▼               ▼               ▼                ▼
     ┌──────────────────────────────────────────────────────────┐
     │                   MongoDB (Mongoose)                     │
     └──────────────────────────────────────────────────────────┘
```

---

## Tech Stack

**Backend**
- **Node.js** (v18+) & **Express.js** (v5.x)
- **MongoDB** & **Mongoose** (ODM)
- **Socket.io** (Bidirectional Event-Driven Transport)
- **JWT & bcryptjs** (Authentication & Hashing)
- **Google Auth Library** (OAuth 2.0 Integration)

**Frontend**
- **React 18** & **TypeScript**
- **Vite** (SWC Build Tooling)
- **Tailwind CSS** (Custom tokenized styling system)
- **React Router v6** & **React Hook Form**
- **Zod** (Schema Validation)
- **Axios** (HTTP Client)

---

## Getting Started

### Prerequisites
- Node.js installed on your machine
- A MongoDB cluster (Atlas or Local)

### 1. Clone & Install
```bash
git clone https://github.com/your-username/Cognita.git
cd Cognita

# Install Backend Dependencies
cd backend
npm install

# Install Frontend Dependencies
cd ../frontend
npm install
```

### 2. Environment Variables

Create a `.env` file in the `backend/` directory:
```env
# Database Connection
MONGO_URI=mongodb://localhost:27017/cognita

# Authentication Secret
JWT_SECRET=your_super_secret_jwt_key_here

# Server Port
PORT=5050

# Optional: Google OAuth Client ID
# GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
```

### 3. Run the Servers

Start the Backend API:
```bash
cd backend
npm run dev
```

Start the Frontend UI:
```bash
cd frontend
npm run dev
```

The application will be accessible at `http://localhost:5173`.

---

## API Architecture

The frontend is strictly decoupled from the backend. The frontend handles API communication centrally through an Axios interceptor (`frontend/src/api/axios.ts`).

- **Base URL Configuration**: 
  - In development, Vite automatically proxies `/api` to the backend running on `localhost:5050`.
  - In production, it utilizes the `VITE_API_URL` environment variable for seamless deployment (e.g., on Vercel and Render).
- **Authentication**: The Axios interceptor automatically reads the JWT from `localStorage` (`cognita-jwt`) and attaches it to the `Authorization: Bearer <token>` header for every request.
- **Error Handling**: If a 401 Unauthorized status is returned, the interceptor automatically clears the user session and redirects to the login view.

---

## Design System

Cognita abandons modern "SaaS-style" glassmorphism for a highly focused, flat, and professional **Academic Ledger** style. 

- **Colors:** Deep ink backgrounds, crisp paper surfaces, and muted slate accents. 
- **Typography:** Features classic serif typefaces for headers (Fraunces/Newsreader) to mimic physical gradebooks, combined with monospaced data fields for numeric readouts.
- **Layout Constraints:** Content is strictly bounded by hairline borders (`border-ledger-line`) and flush structural alignments to promote readability over flashiness.

---
*Cognita — Built for intelligent educators.*
