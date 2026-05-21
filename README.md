# Personal Expense Tracker MVP

A personal-use web expense tracker focused on daily logging, budgets, and weekly/monthly analytics.

## Stack

- Client: React, Vite, Tailwind CSS, React Router, Axios, Zustand, Recharts
- Server: Node.js, Express, Mongoose, JWT auth
- Database: MongoDB Atlas or local MongoDB

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure the API:

   ```bash
   cp server/.env.example server/.env
   ```

   Update `MONGODB_URI` and `JWT_SECRET`.

3. Run both apps:

   ```bash
   npm run dev
   ```

Client: `http://localhost:5173`

API: `http://localhost:5000/api`

## MVP Features

- Signup/login with JWT
- Expense CRUD
- Category management
- Budget tracking
- Weekly, monthly, and yearly analytics
- Dashboard KPIs, charts, recent expenses, and budget progress
- CSV export endpoint

