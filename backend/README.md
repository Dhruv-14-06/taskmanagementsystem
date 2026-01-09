# 🗂️ Task Management System – Backend API

A **Django + Django REST Framework** based backend for a Task Management System featuring **role-based access**, **JWT authentication**, **advanced admin customizations**, **audit logging**, **smart CORS & security middleware**, and **analytics-ready APIs**.

---

## 🚀 Features

### 🔐 Authentication & Authorization
- JWT authentication (Access + Refresh tokens)
- Silent access-token refresh middleware
- Concurrent session handling
- Role-based users:
  - **Manager**
  - **Developer**
  - **Auditor**

---

### 👤 User Management
- API to fetch **logged-in user details**
- API to list users (**Auditors excluded**)
- Custom User model (`accounts.User`)
- Admin-controlled user management

---

### 📋 Task Management
- CRUD APIs for tasks
- Task assignment & reassignment
- Task priorities & deadlines
- Estimated vs actual hours tracking
- Task priority escalation middleware

---

### 📊 Admin Panel Enhancements
- **Custom Admin Actions**
  - Generate Weekly Report (CSV)
  - Bulk Reassign Tasks with workload warning (>10 active tasks)
- **Custom Admin Filters**
  - Tasks Needing Attention:
    - Blocked tasks
    - Overdue by more than 3 days
    - Overworked tasks (actual > 1.5× estimated)
- **Colored status indicators** in admin list view

---

### 🧾 Audit Logging
- Middleware-based API audit logging
- Logs:
  - User
  - Endpoint
  - HTTP Method
  - Status Code
  - Timestamp
- Request body logging for POST/PUT/PATCH
  - Sensitive fields masked (`password`, `token`, `secret`)
- Response body logged **only for 4xx / 5xx**
- Auto-cleanup using management command (older than 30 days)
- Skips logging `/api/tasks/analytics/`

---

### 🌍 Smart CORS & Security
- Custom CORS allowlist
- IP-based failed authentication tracking
- Temporary IP blocking after repeated failures
- CAPTCHA-based unlock using request header
- Auto-unblock after 1 hour

---

### 📈 API Documentation
- Auto-generated Swagger UI using **drf-spectacular**
- OpenAPI-compliant schema

---

## 🛠️ Tech Stack

- **Python** 3.14+
- **Django** 6.0
- **Django REST Framework**
- **PostgreSQL**
- **JWT (SimpleJWT)**
- **drf-spectacular**
- **django-filters**

---

## 📂 Project Structure

backend/
│
├── accounts/ # Custom user & auth logic
├── tasks/ # Task management, middleware, admin
├── notifications/ # Notifications
├── taskmanagementsystem/ # Core project settings
│
├── manage.py
├── requirements.txt
├── .env.example
└── README.md


---

## ⚙️ Environment Setup

### 1️⃣ Clone Repository
```bash
git clone https://github.com/your-username/task-management-backend.git
cd backend

pip install uv

uv venv

.venv\Scripts\activate

source .venv/bin/activate


uv sync

Create .env from the example file:

cp .env.example .env

uv run python manage.py makemigrations
uv run python manage.py migrate

Edit .env:

SECRET_KEY=your-secret-key
DB_NAME=taskmanagementdb
DB_USER=postgres
DB_PASSWORD=yourpassword
DB_HOST=localhost
DB_PORT=5432

Apply Migrations

uv run python manage.py migrate

Create Superuser

uv run python manage.py createsuperuser

Run Development Server
uv run python manage.py runserver

Authentication Usage

Add JWT token in request header:

Authorization: Bearer <access_token>

API Documentation

Swagger UI:

http://localhost:8000/api/schema/swagger-ui/