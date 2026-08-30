# Support Ticket Mini Dashboard

A full-stack internal support dashboard built with React, Express, Prisma, and PostgreSQL.

## Quick start

1. Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`.
2. Run `npm install`, then `npm run db:up`.
3. Run `npm run db:migrate --workspace backend` and `npm run db:seed --workspace backend`.
4. Run `npm run dev`, then open the Vite URL (normally `http://localhost:5173`).

Sign in with **support** / **support123**.

## Commands

- `npm run dev` starts both applications.
- `npm run test` runs backend and frontend tests.
- `npm run db:down` stops local PostgreSQL.

## API

All `/api` endpoints except `POST /api/auth/login` require a Bearer JWT. Ticket endpoints support create, list/filter/sort/pagination, edit, delete, activity history, dashboard summary, and CSV export. CSV exports all records matching active filters, not only the open page.
