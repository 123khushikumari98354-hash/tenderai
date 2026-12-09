# TenderAI Deployment Guide (Vercel + Render + PostgreSQL)

TenderAI is structured for zero-friction migration from local SQLite development to production cloud hosting.

---

## 1. Database Setup (PostgreSQL)

`server/config.py` automatically reads `DATABASE_URL` and converts `postgres://` prefixes to `postgresql://` for SQLAlchemy 2.x compatibility.

1. Create a free PostgreSQL database on **Render PostgreSQL**, **Neon**, or **Supabase**.
2. Copy the **External/Internal Database Connection URL** (e.g. `postgresql://user:pass@host:5432/tenderai`).
3. On first boot, `app.py` executes `db.create_all()` and `seed_database()` idempotently to populate tables and demo records.

---

## 2. Backend Deployment on Render

1. Push the `tenderai` repository to GitHub.
2. In Render Dashboard, click **New + -> Web Service** and connect your repository.
3. Configure service settings:
   - **Root Directory**: `server`
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn wsgi:app --bind 0.0.0.0:$PORT`
4. Add **Environment Variables** in Render:
   - `FLASK_ENV` = `production`
   - `SECRET_KEY` = `<generate a 64-character random string>`
   - `JWT_SECRET_KEY` = `<generate another 64-character random string>`
   - `DATABASE_URL` = `<your PostgreSQL connection URL>`
   - `CORS_ORIGINS` = `https://your-vercel-app.vercel.app`
   - `MAX_UPLOAD_MB` = `10`
5. Deploy and verify `https://your-render-api.onrender.com/api/health` returns `{"status": "ok"}`.

> **Note:** Render free web services use ephemeral disks for `uploads/`. For persistent production file storage later, connect an S3-compatible bucket (e.g., AWS S3 or Cloudflare R2) in `routes/vault.py` and `routes/analysis.py`.

---

## 3. Frontend Deployment on Vercel

1. In Vercel Dashboard, click **Add New -> Project** and import your GitHub repository.
2. Configure build settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://your-render-api.onrender.com/api`
4. `client/vercel.json` is already included so client-side React Router routes (e.g., `/dashboard`, `/tenders/1`) do not return 404 on page refresh.
5. Click **Deploy** and update Render's `CORS_ORIGINS` if your Vercel domain changes.
