# GymFlow - Gym Management System

A full-stack Gym Management System with a Laravel API backend and React + Vite frontend.

## Tech Stack

- **Backend:** Laravel 12, PHP 8.5, SQLite, Sanctum (token auth)
- **Frontend:** React 18, Vite 5, React Router, Axios, Framer Motion, Recharts, Lucide Icons

## User Roles

| Role | Description |
|------|-------------|
| **Admin** | Full system access. Only one admin allowed. |
| **Staff** | Manage members, record attendance, view reports. |
| **Member** | View dashboard, profile, attendance, membership. |

## Project Structure

```
gym-management-system/
├── backend/          ← Laravel API
├── frontend/         ← React + Vite App
└── README.md
```

## Getting Started

### Prerequisites

- PHP 8.1+
- Composer
- Node.js 18+
- npm

### Backend Setup

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate:fresh --seed
php artisan serve
```

The API runs at `http://localhost:8000`

**Default Admin Account:**
- Email: `admin@gymflow.com`
- Password: `password123`

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`

## API Endpoints

All API routes are prefixed with `/api/v1/`

### Auth (Public)
- `POST /auth/login`
- `POST /auth/register` (member only)

### Auth (Authenticated)
- `POST /auth/logout`
- `GET /auth/user`

### Admin Routes (role: admin)
- `GET /admin/dashboard`
- `GET|POST /admin/members`
- `GET|PUT|DELETE /admin/members/{id}`
- `GET|POST /admin/staff`
- `GET|POST /admin/branches`
- `GET|POST /admin/plans`
- `GET /admin/reports`

### Staff Routes (role: staff)
- `GET /staff/dashboard`
- `GET /staff/members`
- `POST /staff/attendance`
- `GET /staff/reports`

### Member Routes (role: member)
- `GET /member/dashboard`
- `GET|PUT /member/profile`
- `GET /member/attendance`
- `GET /member/membership`

## Running Tests

```bash
cd backend
php artisan test
```

## Offline Mode

The frontend works independently when the backend is offline, displaying static/default data. When the backend is running, it fetches dynamic data and handles authentication with role-based redirects.
