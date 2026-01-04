# QPCreatorRAG Architecture Overview

QPCreator is a high-performance, AI-powered question paper generator designed for Indian educational standards (CBSE, ICSE, etc.). It leverages a hybrid architecture combining a secure React frontend with a server-side rendered (SSR-lite) Express backend for SEO and AI processing.

## 🏗️ System Architecture

```mermaid
graph TD
    User[User] -->|HTTPS| Frontend[React Frontend (Vite)]
    User -->|Direct (Blogs)| Backend[Express Backend]
    
    subgraph "Client Layer"
        Frontend -->|Auth| FirebaseAuth[Firebase Auth]
        Frontend -->|Data| Firestore[Firestore DB]
        Frontend -->|Context| AuthContext[AuthContext (RBAC)]
    end

    subgraph "Server Layer (Node.js)"
        Backend -->|API| QGen[QuestionGenerator Module]
        Backend -->|State| KeyManager[API Key Manager]
        QGen -->|Stream| Frontend
        Backend -->|SEO| SSR[Meta Tag Injection]
    end

    subgraph "External Services"
        QGen -->|LLM| OpenRouter[OpenRouter AI]
        FirebaseAuth -->|Identity| Google[Google Identity]
    end
```

## 🧩 Core Components

### 1. Frontend (`src/`)
Built with **React 18** and **Vite**, focusing on speed and interactivity.
- **Authentication**: Managed by `AuthContext.tsx`. Implements a dual-state system:
  - **Identity**: Handled by Firebase Auth (`currentUser`).
  - **Roles**: Handled by Firestore `users` collection (`userProfile`).
- **Security**: Features an **Admin Whitelist** (`ADMIN_EMAILS`) that automatically promotes authorized users to 'admin' role upon login.
- **UI**: Uses Tailwind CSS for styling and custom components for the question paper editor.

### 2. Backend (`src/server/`)
An **Express.js** server acting as the AI orchestration layer and SEO handler.
- **Entry Point**: `index.cjs` handles dynamic sitemap generation, `robots.txt`, and SSR meta tag injection for social sharing of blogs.
- **Question Generator**: `questionGenerator.cjs` is the core engine.
  - **Prompt Engineering**: Dynamic prompt construction logic based on Bloom's Taxonomy.
  - **Streaming**: Uses a generator function to stream AI responses byte-by-byte to the client.
  - **Resilience**: Implements sophisticated JSON repair strategies to handle malformed AI outputs.

### 3. AI Engine & Key Management
- **OpenRouter Integration**: Accesses DeepSeek and other models via a unified API.
- **API Key Manager**: (`firestoreApiKeyManager.cjs`)
  - **Rotation**: Automatically switches keys if one hits a Rate Limit (429).
  - **Health Scoring**: Prioritizes keys with high success rates.
  - **Persistency**: Syncs key status across instances using Firestore.

## 🔄 Key Workflows

### A. Authentication & Role Escalation
1. User signs in via Google.
2. `AuthContext` detects login.
3. Checks `ADMIN_EMAILS` whitelist.
4. If matched, updates Firestore `role` to `'admin'`.
5. Frontend unlocks Admin Dashboard.

### B. Question Generation
1. User configures paper (Class, Subject, Difficulty).
2. Request sent to `/api/generate-questions-stream`.
3. Server selects best API key (Health Score).
4. Server constructs prompt (Bloom's Taxonomy rules applied).
5. AI generates questions; Server streams chunks to Client.
6. Client repairs JSON in real-time and renders questions incrementally.

### C. SEO & Sharing
1. Crawler bot requests a blog post URL.
2. Express server intercepts request.
3. Fetches blog metadata from Firestore.
4. Injects `<meta>` tags (OG Image, Title, Description) into HTML templates.
5. Serves pre-rendered HTML for perfect indexing.

## 📂 Directory Structure

```text
src/
├── components/         # React UI Components
├── config/            # Firebase Client Config
├── contexts/          # Global State (AuthContext)
├── pages/             # Route Pages (Dashboard, Blog, etc.)
├── server/            # Backend Logic
│   ├── index.cjs               # Server Entry & SEO
│   ├── questionGenerator.cjs   # AI Logic
│   └── firestoreApiKeyManager.cjs # Key Rotation
└── utils/             # Helper Functions
```

## 🚀 Deployment
- **Frontend**: Single Page Application (SPA).
- **Backend**: Node.js runtime (handling API + SSR Lite).
- **Database**: Google Firestore (NoSQL).