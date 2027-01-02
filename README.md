# Internship Tracker

A full stack web app to track internship applications in one place: add applications, move them through a status pipeline, search and filter, and see a live dashboard of counts.

**Live demo:** https://internship-tracker-app-qqwy.onrender.com
**Demo login:** `<demo@example>` / `<1234567890>`

> The backend runs on a free hosting plan, so the first request after a quiet period can take about a minute while the server wakes up.

![Dashboard](docs/dashboard.png)

## Features

- Register and log in with JWT authentication and bcrypt password hashing
- Add, edit and delete internship applications
- Status pipeline: Wishlist, Applied, OA, Interview, Offer, Rejected
- Status history is recorded for every change
- Search by company or role and filter by status
- Dashboard cards showing the count for each status
- Each user sees only their own data

## Tech stack

- **Frontend:** React (Vite), React Router, Axios
- **Backend:** Node.js, Express
- **Database:** MySQL-compatible (TiDB Cloud in production)
- **Auth:** JSON Web Tokens, bcryptjs
- **Hosting:** Render (API and static site)

## API overview

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/auth/register | Create an account |
| POST | /api/auth/login | Log in and receive a token |
| GET | /api/applications | List applications (supports `status`, `search`, `sort`) |
| POST | /api/applications | Add an application |
| GET | /api/applications/:id | One application with its status history |
| PUT | /api/applications/:id | Edit an application |
| PATCH | /api/applications/:id/status | Change status |
| DELETE | /api/applications/:id | Delete an application |
| GET | /api/applications/stats | Counts per status |

## Run locally

1. Create a MySQL database named `internship_tracker` and run `server/schema.sql`.
2. In `server/`, create a `.env` file:

```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=internship_tracker
JWT_SECRET=any_long_random_text
```

3. Start the backend: `cd server`, `npm install`, `npm run dev`
4. Start the frontend in another terminal: `cd client`, `npm install`, `npm run dev`
5. Open http://localhost:5173

## Author

Sumit Dwivedi, B.Tech Computer Science, BBD University, Lucknow