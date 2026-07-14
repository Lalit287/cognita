<p align="center">
  <img src="https://img.shields.io/badge/Cognita-Academic%20Intelligence-7c3aed?style=for-the-badge&logo=bookstack&logoColor=white" alt="Cognita Banner" />
</p>

<h1 align="center">Cognita</h1>

<p align="center">
  <strong>AI-Driven Classroom Collaboration & Intelligence Platform</strong><br />
  <span>Real-time collaboration · Analytics-driven insights · Peer mentoring · Role-based access</span>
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

## Overview

**Cognita** is a full-stack classroom collaboration platform designed to turn learning management into an intelligent, data-driven experience. Built on the MERN stack with TypeScript, it combines real-time communication, advanced analytics, and AI-powered peer mentoring to help teachers identify at-risk students and recommend interventions.

### Who It Is For

| Role | What They Get |
|---|---|
| **Teachers** | Teaching Intelligence dashboard, assignment analytics, automated risk detection, peer mentor suggestions, and intervention recommendations. |
| **Students** | Personal Learning Graph, assignment submissions, doubt discussions, study materials, and peer mentoring sessions. |
| **Admins** | Full access control and thread moderation capabilities. |

---

## What It Does

### Analytics Intelligence Engine
- Student strength mapping from marks, submissions, and forum engagement.
- Composite risk scoring based on academic performance, timeliness, and engagement.
- Declining trend detection for students with recent performance drops.
- AI-powered peer suggestions using a round-robin matching strategy.

### Assignment Management
- Full create, read, update, and evaluate lifecycle for assignments.
- Auto-expiry and late submission tracking.
- Live assignment analytics for submission rates and grade distribution.

### Doubt Discussion Forum
- Nested, infinite-depth reply threads.
- Teacher endorsements for best answers.
- Real-time synchronisation through WebSockets.

### Notifications
- Instant push notifications for assignments, replies, and mentoring matches.
- Optimistic UI updates with background sync.

---

## Architecture

Cognita separates concerns between a Vite/React client and an Express backend, using REST for CRUD operations and WebSockets for real-time updates.

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         CLIENT (React + TS)                         │
│  ┌────────────┐  ┌────────────┐  ┌───────────┐  ┌───────────────┐  │
│  │ Auth Ctx   │  │ Socket Ctx │  │ API Layer │  │  Pages/UI     │  │
│  │ (JWT+OAuth)│  │ (Realtime) │  │ (Axios)   │  │ (Lazy-loaded) │  │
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
│  │(JWT ver.)│  │(RBAC check)  │  │ (Logic)      │  │ (Events)   │  │
│  └────┬─────┘  └──────┬───────┘  └──────┬───────┘  └─────┬──────┘  │
└───────┼───────────────┼───────────────┼────────────────┼───────────┘
        ▼               ▼               ▼                ▼
     ┌──────────────────────────────────────────────────────────┐
     │                   MongoDB (Mongoose)                     │
     └──────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Backend | Frontend |
|---|---|
| Node.js (v18+) and Express.js (v5.x) | React 18 and TypeScript |
| MongoDB and Mongoose | Vite build tooling |
| Socket.io realtime transport | Tailwind CSS styling system |
| JWT and bcryptjs authentication | React Router v6 and React Hook Form |
| Google Auth Library integration | Zod validation and Axios client |

---

## Getting Started

### Prerequisites
- Node.js installed on your machine
- A MongoDB cluster, local or Atlas

### Install

```bash
git clone https://github.com/your-username/Cognita.git
cd Cognita

cd backend
npm install

cd ../frontend
npm install
```

### Environment Variables

Create a `.env` file in `backend/`:

```env
MONGO_URI=mongodb://localhost:27017/cognita
JWT_SECRET=your_super_secret_jwt_key_here
PORT=5050

# Optional
# GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
```

### Run Locally

```bash
cd backend
npm run dev
```

In a second terminal:

```bash
cd frontend
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## API Architecture

The frontend is decoupled from the backend. API communication is handled centrally through an Axios interceptor in `frontend/src/api/axios.ts`.

- Development: Vite proxies `/api` to `localhost:5050`.
- Production: Set `VITE_API_URL` for the deployed backend.
- Authentication: JWT is read from `localStorage` as `cognita-jwt` and attached to request headers.
- Error handling: A `401 Unauthorized` response clears the session and redirects to login.

---

## Design System

Cognita uses a focused, flat, and professional **Academic Ledger** style instead of modern glassmorphism.

- Colors: Deep ink backgrounds, crisp paper surfaces, and muted slate accents.
- Typography: Serif headers with monospaced data fields for readability.
- Layout: Hairline borders and strict alignment to keep the interface structured.

---

## Project Structure

```text
backend/   Express API, models, controllers, routes, and socket logic
frontend/  Vite + React app with pages, components, and API clients
```

---

*Cognita — built for intelligent educators.*<p align="center">
  <img src="https://img.shields.io/badge/Cognita-Academic%20Intelligence-7c3aed?style=for-the-badge&logo=bookstack&logoColor=white" alt="Cognita Banner" />
</p>

<h1 align="center">Cognita</h1>

<p align="center">
  <strong>AI-Driven Classroom Collaboration & Intelligence Platform</strong><br />
  <span>Real-time collaboration · Analytics-driven insights · Peer mentoring · Role-based access</span>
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

## Overview

**Cognita** is a full-stack classroom collaboration platform designed to turn learning management into an intelligent, data-driven experience. Built on the MERN stack with TypeScript, it combines real-time communication, advanced analytics, and AI-powered peer mentoring to help teachers identify at-risk students and recommend interventions.

### Who It Is For

| Role | What They Get |
|---|---|
| **Teachers** | Teaching Intelligence dashboard, assignment analytics, automated risk detection, peer mentor suggestions, and intervention recommendations. |
| **Students** | Personal Learning Graph, assignment submissions, doubt discussions, study materials, and peer mentoring sessions. |
| **Admins** | Full access control and thread moderation capabilities. |

---

## What It Does

### Analytics Intelligence Engine
- Student strength mapping from marks, submissions, and forum engagement.
- Composite risk scoring based on academic performance, timeliness, and engagement.
- Declining trend detection for students with recent performance drops.
- AI-powered peer suggestions using a round-robin matching strategy.

### Assignment Management
- Full create, read, update, and evaluate lifecycle for assignments.
- Auto-expiry and late submission tracking.
- Live assignment analytics for submission rates and grade distribution.

### Doubt Discussion Forum
- Nested, infinite-depth reply threads.
- Teacher endorsements for best answers.
- Real-time synchronisation through WebSockets.

### Notifications
- Instant push notifications for assignments, replies, and mentoring matches.
- Optimistic UI updates with background sync.

---

## Architecture

Cognita separates concerns between a Vite/React client and an Express backend, using REST for CRUD operations and WebSockets for real-time updates.

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         CLIENT (React + TS)                         │
│  ┌────────────┐  ┌────────────┐  ┌───────────┐  ┌───────────────┐  │
│  │ Auth Ctx   │  │ Socket Ctx │  │ API Layer │  │  Pages/UI     │  │
│  │ (JWT+OAuth)│  │ (Realtime) │  │ (Axios)   │  │ (Lazy-loaded) │  │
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
│  │(JWT ver.)│  │(RBAC check)  │  │ (Logic)      │  │ (Events)   │  │
│  └────┬─────┘  └──────┬───────┘  └──────┬───────┘  └─────┬──────┘  │
└───────┼───────────────┼───────────────┼────────────────┼───────────┘
        ▼               ▼               ▼                ▼
     ┌──────────────────────────────────────────────────────────┐
     │                   MongoDB (Mongoose)                     │
     └──────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Backend | Frontend |
|---|---|
| Node.js (v18+) and Express.js (v5.x) | React 18 and TypeScript |
| MongoDB and Mongoose | Vite build tooling |
| Socket.io realtime transport | Tailwind CSS styling system |
| JWT and bcryptjs authentication | React Router v6 and React Hook Form |
| Google Auth Library integration | Zod validation and Axios client |

---

## Getting Started

### Prerequisites
- Node.js installed on your machine
- A MongoDB cluster, local or Atlas

### Install

```bash
git clone https://github.com/your-username/Cognita.git
cd Cognita

cd backend
npm install

cd ../frontend
npm install
```

### Environment Variables

Create a `.env` file in `backend/`:

```env
MONGO_URI=mongodb://localhost:27017/cognita
JWT_SECRET=your_super_secret_jwt_key_here
PORT=5050

# Optional
# GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
```

### Run Locally

```bash
cd backend
npm run dev
```

In a second terminal:

```bash
cd frontend
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## API Architecture

The frontend is decoupled from the backend. API communication is handled centrally through an Axios interceptor in `frontend/src/api/axios.ts`.

- Development: Vite proxies `/api` to `localhost:5050`.
- Production: Set `VITE_API_URL` for the deployed backend.
- Authentication: JWT is read from `localStorage` as `cognita-jwt` and attached to request headers.
- Error handling: A `401 Unauthorized` response clears the session and redirects to login.

---

## Design System

Cognita uses a focused, flat, and professional **Academic Ledger** style instead of modern glassmorphism.

- Colors: Deep ink backgrounds, crisp paper surfaces, and muted slate accents.
- Typography: Serif headers with monospaced data fields for readability.
- Layout: Hairline borders and strict alignment to keep the interface structured.

---

## Project Structure

```text
backend/   Express API, models, controllers, routes, and socket logic
frontend/  Vite + React app with pages, components, and API clients
```

---

*Cognita — built for intelligent educators.*
