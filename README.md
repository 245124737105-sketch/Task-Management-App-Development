# Task Prism Full Stack

A full-stack task management application scaffold with React, Node.js, Express, MySQL, and Socket.io.

## Project structure

- `/server` — Node.js + Express API, MySQL connectivity, JWT auth, Socket.io real-time events
- `/client` — React + Vite frontend, Axios API calls, Socket.io client updates
- `server/init.sql` — database schema for users and tasks

## Setup

1. Copy `server/.env.example` to `server/.env` and fill in your MySQL credentials and `JWT_SECRET`.
2. Run the SQL in `server/init.sql` to create the database and tables.

## Start the backend

```bash
cd server
npm install
npm run start
```

## Start the frontend

```bash
cd client
npm install
npm run dev
```

## API endpoints

- `POST /api/auth/register` — register a new user
- `POST /api/auth/login` — authenticate and receive a JWT
- `GET /api/tasks` — fetch tasks for authenticated user
- `POST /api/tasks` — create a new task
- `PUT /api/tasks/:id` — update a task
- `DELETE /api/tasks/:id` — delete a task

## Real-time updates

Socket.io emits events when tasks are created, updated, or deleted. The React frontend listens and refreshes the UI automatically.
