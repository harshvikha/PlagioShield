# 🛡️ PlagioShield AI
### AI-Assisted Plagiarism & Originality Detection Platform

> Built on the **Rabin-Karp Rolling Hash + K-Gram Fingerprinting** algorithm (DAA project)

---

## 🚀 Features

| Mode | Description |
|---|---|
| **Standard Plagiarism** | Compare up to 20 documents (PDF, DOCX, TXT, code files) |
| **Research Paper** | Section-wise originality analysis (abstract, methodology, etc.) |
| **GitHub Repository** | Compare repos or detect internal code duplication |

- JWT authentication (Student / Faculty roles)
- Rabin-Karp algorithm with configurable k-gram size
- Stopword removal & variable name normalization
- Downloadable PDF originality reports (PDFKit)
- Full check history with severity badges
- Side-by-side match highlighting
- Responsive SaaS-style UI (React + Tailwind + Framer Motion)

---

## 🧠 Algorithm: Rabin-Karp

Located at `backend/algorithms/rabinKarp.js`.

```
Text → Preprocess → K-Grams → Rolling Hash → Fingerprint Set
                                                      ↓
                              Jaccard Similarity = |A ∩ B| / |A ∪ B|
```

**Severity Levels:**
- 🟢 0–25% → Low
- 🟡 26–50% → Moderate  
- 🟠 51–75% → High
- 🔴 76–100% → Critical

---

## 🗂️ Project Structure

```
plagioshield-ai/
├── backend/
│   ├── algorithms/
│   │   └── rabinKarp.js          ← Core algorithm
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── standardController.js
│   │   ├── researchController.js
│   │   ├── githubController.js
│   │   └── historyController.js
│   ├── middleware/
│   │   └── auth.js               ← JWT protection
│   ├── models/
│   │   ├── User.js
│   │   └── CheckResult.js
│   ├── routes/
│   │   ├── auth.js
│   │   └── checks.js
│   ├── utils/
│   │   ├── fileExtractor.js      ← PDF/DOCX/text extraction
│   │   └── reportGenerator.js   ← PDF report (PDFKit)
│   ├── uploads/                  ← Temp file storage
│   ├── reports/                  ← Generated PDF reports
│   ├── server.js
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Layout.jsx
    │   │   ├── DropZone.jsx
    │   │   ├── SeverityBadge.jsx
    │   │   └── SimilarityBar.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx
    │   ├── pages/
    │   │   ├── LandingPage.jsx
    │   │   ├── LoginPage.jsx
    │   │   ├── RegisterPage.jsx
    │   │   ├── DashboardPage.jsx
    │   │   ├── CheckerPage.jsx
    │   │   ├── ResultPage.jsx
    │   │   └── HistoryPage.jsx
    │   ├── services/
    │   │   └── api.js
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

---

## ⚙️ Prerequisites

- **Node.js** v18+
- **MongoDB** (local or MongoDB Atlas)
- **npm** or **yarn**

---

## 🛠️ Setup & Installation

### 1. Clone / Extract the project

```bash
cd plagioshield-ai
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy and configure environment variables
cp .env.example .env
```

Edit `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/plagioshield
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRE=7d
GITHUB_TOKEN=ghp_xxxxxxxxxxxx   # Optional, for GitHub mode
NODE_ENV=development
```

Start the backend:
```bash
# Development (with auto-restart)
npm run dev

# Production
npm start
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 🔌 API Endpoints

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |

### Checks (requires Bearer token)
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/checks/standard` | Standard plagiarism check (multipart) |
| POST | `/api/checks/research` | Research paper check (multipart) |
| POST | `/api/checks/github` | GitHub repo check (JSON) |
| GET | `/api/checks/history` | Get check history |
| GET | `/api/checks/stats` | Get user statistics |
| GET | `/api/checks/:id` | Get single check result |
| DELETE | `/api/checks/:id` | Delete check result |
| GET | `/api/checks/report/:id` | Download PDF report |

---

## 🐙 GitHub Mode Setup

To use GitHub repository comparison without hitting rate limits:

1. Go to https://github.com/settings/tokens
2. Generate a Personal Access Token (no special scopes needed for public repos)
3. Add to `backend/.env`:
   ```
   GITHUB_TOKEN=ghp_your_token_here
   ```

---

## 📦 Building for Production

```bash
# Build frontend
cd frontend && npm run build

# The backend can serve the built frontend
# or deploy separately (Vercel, Netlify, etc.)
```

---

## 🧪 Tech Stack

**Frontend:** React 18, Vite, Tailwind CSS, Framer Motion, Recharts, React Dropzone

**Backend:** Node.js, Express.js, Mongoose (MongoDB)

**Libraries:** multer, pdf-parse, mammoth, pdfkit, axios, jsonwebtoken, bcryptjs

**Algorithm:** Rabin-Karp (rolling hash + k-gram fingerprinting + Jaccard similarity)

---

## 🎓 Academic Use

This project is designed as a DAA (Design and Analysis of Algorithms) demonstration:

- **Time Complexity:** O(n + m) average case for Rabin-Karp
- **Space Complexity:** O(k) for k-gram fingerprint storage
- **Algorithm:** Rolling hash polynomial hashing with Jaccard similarity coefficient
- **Extensions:** Winnowing algorithm for fingerprint optimization

---

## 📄 License

MIT — Free to use for academic and portfolio purposes.

---

*PlagioShield AI — Built with ❤️ using Rabin-Karp Algorithm*
