# TENDERAI — Discover. Analyse. Qualify. Win.

**TenderAI** is a full-stack, AI-powered government tender intelligence SaaS prototype built with **React + Vite + Tailwind CSS** on the frontend and **Python Flask + SQLAlchemy + PyMuPDF + scikit-learn** on the backend.

> **Disclaimer:** All preloaded tender listings, analytics charts, and subscription checkouts are clearly labeled fictional **DEMO DATA** for prototype evaluation and educational demonstration. No paid external AI APIs are required to run this project.

---

## Key Features

1. **JWT Authentication & Role Protection**: Register, login, logout, password hashing (`Werkzeug`), account management, and role-based Admin protection.
2. **Executive Dashboard**: KPI cards, Tender Category Distribution bar chart, Monthly Trend area chart, Deadline Reminders, Recent Tenders, and User Activity log.
3. **Tender Discovery**: Searchable listing across 24 fictional demo tenders with filters (State, Department, Industry, Category, Value, Deadline), sorting, pagination, bookmarking, and multi-tender selection for comparison.
4. **AI PDF Tender Analysis**: Upload any PDF tender notice (or test with 1-click Sample PDF). Uses **PyMuPDF** for text extraction and **TF-IDF + rule-based NLP** to extract Project Title, Department, Value, EMD, Tender Fee, Deadline, Experience, Turnover, Technical Requirements, Required Documents, and Important Terms—explicitly flagging uncertain or missing fields.
5. **Business Profile**: Save company name, category, state, experience, annual turnover, GST status, certifications, and previous projects in SQLite/PostgreSQL.
6. **AI Eligibility Checker & Matching Engine**: Computes a transparent 0–100 match score and checks met/unmet criteria plus missing documents against your Document Vault.
7. **Tender AI Assistant**: Grounded Q&A chatbot answering from the selected tender record, extracted PDF text, or procurement glossary without fabricating unavailable answers.
8. **Deadline Tracker**: Live countdown list + interactive Monthly Calendar view for all and saved tenders.
9. **Document Vault**: Secure per-user upload, validation, download, and deletion for GST, PAN, Registration, Experience, Turnover, and Technical certificates.
10. **Tender Comparison**: Side-by-side comparison matrix for 2 or 3 tenders.
11. **Subscription Module**: FREE, PRO (₹499/mo), and PREMIUM (₹999/mo) tiers with usage limits and a clearly labeled **Demo/Simulated Checkout**.
12. **Admin Panel**: View registered users, platform metrics, and add/edit/delete demo tenders.

---

## Project Structure

```text
tenderai/
├── .gitignore
├── README.md
├── DEPLOYMENT.md
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── src/
│       ├── App.jsx
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── services/
└── server/                  # Python Flask + SQLAlchemy + AI backend
    ├── .env.example
    ├── app.py
    ├── config.py
    ├── models.py
    ├── requirements.txt
    ├── seed.py
    ├── wsgi.py
    ├── routes/
    ├── services/
    ├── utils/
    └── uploads/
```

---

## Quick Start (Windows PowerShell)

### 1. Start the Backend Server

```powershell
cd server
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python app.py
```

The backend runs at `http://localhost:5000` and automatically initializes SQLite (`server/instance/tenderai.db`) with 24 demo tenders and demo accounts.

### 2. Start the Frontend Client (in a new terminal)

```powershell
cd client
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Demo Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Demo SME User** | `demo@tenderai.in` | `Demo@1234` |
| **Demo Admin** | `admin@tenderai.in` | `Admin@1234` |

---

## Production Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step instructions to deploy the frontend on **Vercel**, the backend on **Render**, and migrate from **SQLite to PostgreSQL**.
