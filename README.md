# GreenWatch – Environmental Issue Monitoring

A full-stack portfolio project for reporting and tracking local environmental issues.

## Features
- Report an issue with title, category, description, location and optional photo URL.
- View, search and filter reports.
- Update report status (Pending, Under Review, In Progress, Resolved).
- Delete reports.
- Dashboard statistics and category breakdown.
- Responsive React interface.
- Express REST API with MongoDB persistence, plus an in-memory demo mode when MongoDB is not configured.

## Tech stack
React + Vite, CSS, Node.js, Express, MongoDB + Mongoose.

## Run locally

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
The API runs at `http://localhost:5000`. If `MONGODB_URI` is empty, it starts with temporary in-memory data (data resets when the server restarts).

### 2. Frontend
Open another terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL shown in the terminal (usually `http://localhost:5173`).

## API routes
- `GET /api/reports` – list reports; optional `?q=...&category=...&status=...`
- `GET /api/reports/:id` – get one report
- `POST /api/reports` – create report
- `PATCH /api/reports/:id` – update report/status
- `DELETE /api/reports/:id` – delete report
- `GET /api/stats` – dashboard statistics
- `GET /api/health` – API health check

## MongoDB
For persistent storage, create a MongoDB database (for example MongoDB Atlas), then set `MONGODB_URI` in `backend/.env`.

## Deployment
- Deploy `backend` to Render. Set `MONGODB_URI` and `CLIENT_ORIGIN` in environment variables.
- Deploy `frontend` to Vercel. Set `VITE_API_URL` to your deployed backend URL (without a trailing slash).
- Add your Vercel domain to backend `CLIENT_ORIGIN`.

## Notes
This is a portfolio/demo reporting system. It does not automatically submit complaints to a municipality or verify real-world resolution. Status changes are made by the demo administrator through the interface.
