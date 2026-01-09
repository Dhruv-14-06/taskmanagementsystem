# Task Management System - Complete API Documentation

**Version:** 1.0.0  
**Last Updated:** January 2026  
**Base URL:** `http://localhost:8000/api/`

---

## Table of Contents

1. [Overview](#overview)
2. [Authentication & Authorization](#authentication--authorization)
3. [Accounts API](#accounts-api)
4. [Tasks API](#tasks-api)
5. [Tags API](#tags-api)
6. [Data Models](#data-models)
7. [Permissions & Security](#permissions--security)
8. [Error Handling](#error-handling)
9. [Best Practices](#best-practices)

---

# Overview

The Task Management System is a Django-based REST API with JWT authentication, role-based access control, and comprehensive task management features.

## Key Features

- ✅ JWT-based authentication with automatic token refresh
- ✅ Role-based access control (Manager, Developer, Auditor)
- ✅ Email verification for new accounts
- ✅ Session management (max 3 concurrent sessions per user)
- ✅ Task CRUD operations with filtering
- ✅ Parent-child task relationships with cascading rules
- ✅ Task analytics and reporting
- ✅ Bulk task operations
- ✅ Tag-based categorization
- ✅ Priority escalation for overdue tasks
- ✅ Time-based access restrictions for developers
- ✅ API audit logging
- ✅ Rate limiting (throttling)
- ✅ CORS protection and IP blocking

## User Roles

| Role | Description | Capabilities |
|------|-------------|--------------|
| **MANAGER** | Full administrative control | Create/update/delete any task, no time restrictions |
| **DEVELOPER** | Limited to own tasks | Create/update own tasks, 9 AM-6 PM restriction (except critical tasks) |
| **AUDITOR** | Read-only access | View all tasks and analytics, cannot modify |

## Technology Stack

- **Framework:** Django 6.0 + Django REST Framework
- **Database:** PostgreSQL
- **Authentication:** JWT (SimpleJWT)
- **API Documentation:** drf-spectacular (OpenAPI/Swagger)
- **Email:** SMTP (Gmail)

---

# Authentication & Authorization

## Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant API
    participant Email

    User->>API: POST /api/accounts/registeration/
    API->>Email: Send verification email
    API-->>User: 201 Created
    
    User->>API: GET /api/accounts/verify-email/{token}/
    API-->>User: 200 OK
    
    User->>API: POST /api/accounts/login/
    API-->>User: 200 OK (access + refresh tokens)
    
    User->>API: Authenticated requests
    API-->>User: Response data
```

## JWT Configuration

```python
ACCESS_TOKEN_LIFETIME = 15 minutes
REFRESH_TOKEN_LIFETIME = 1 day
ROTATE_REFRESH_TOKENS = True
BLACKLIST_AFTER_ROTATION = True
```

## Using Authentication

**After logging in, you receive two tokens:**

1. **Access Token** (`access`): Use this in the `Authorization` header for every API request
2. **Refresh Token** (`refresh`): Store this securely to get new access tokens when they expire

**Include the access token in the Authorization header for all authenticated requests:**

```bash
Authorization: Bearer <access_token>
```

**Example authenticated request:**
```bash
curl -X GET http://localhost:8000/api/tasks/ \
  -H "Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGc..."
```

---

# Accounts API

Base URL: `/api/accounts/`

## Endpoints Summary

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/registeration/` | Register new user | No |
| GET | `/verify-email/<uuid:token>/` | Verify email address | No |
| POST | `/login/` | Login and get JWT tokens | No |
| POST | `/token/refresh/` | Refresh access token | No |

---

## Register User

### POST `/api/accounts/registeration/`

Register a new user account. A verification email will be sent.

**Request Body:**
```json
{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "role": "DEVELOPER",
  "timezone": "America/New_York"
}
```

**Parameters:**
- `username` (string, required): Unique username
- `email` (string, required): Valid email address
- `password` (string, required): Min 8 characters
- `role` (string, required): MANAGER, DEVELOPER, or AUDITOR
- `timezone` (string, optional): IANA timezone (default: Asia/Kolkata)

**Success Response (201 Created):**
```json
{
  "message": "User registered successfully",
  "note": "Verification email sent"
}
```

**Error Response (400 Bad Request):**
```json
{
  "username": ["A user with that username already exists."],
  "password": ["This password is too short. It must contain at least 8 characters."]
}
```

---

## Verify Email

### GET `/api/accounts/verify-email/<uuid:token>/`

Verify email address using the token sent via email.

**URL Parameters:**
- `token` (UUID): Verification token from email

**Success Response (200 OK):**
```json
{
  "message": "Email verified successfully"
}
```

**Error Response (400 Bad Request):**
```json
{
  "detail": "Invalid or expired token"
}
```

---

## Login

### POST `/api/accounts/login/`

Authenticate user and receive JWT tokens. Maximum 3 concurrent sessions per user.

**Request Body:**
```json
{
  "username": "john_doe",
  "password": "SecurePass123!"
}
```

**Success Response (200 OK):**
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "role": "DEVELOPER"
}
```

**Response Fields:**
- `access`: JWT access token (valid 15 minutes)
- `refresh`: JWT refresh token (valid 1 day)
- `role`: User's role

> **⚠️ IMPORTANT: Token Storage**
>
> After receiving the login response:
> 1. **Store both tokens securely** (e.g., localStorage, sessionStorage, or secure cookie)
> 2. **Use the `access` token** in the `Authorization` header for all subsequent API calls:
>    ```
>    Authorization: Bearer <access_token>
>    ```
> 3. **Store the `refresh` token** to get a new access token when the current one expires
> 4. **Never expose tokens** in URLs, logs, or client-side code visible to users

**Using the Access Token:**
```bash
# Example: Making an authenticated request
curl -X GET http://localhost:8000/api/tasks/ \
  -H "Authorization: Bearer eyJ0eXAiOiJKV1QiLCJhbGc..."
```

**Error Responses:**

Invalid credentials:
```json
{
  "non_field_errors": ["Invalid username or password"]
}
```

Email not verified:
```json
{
  "non_field_errors": ["Email is not verified"]
}
```

---

## Refresh Token

### POST `/api/accounts/token/refresh/`

Refresh an expired access token. Uses automatic token rotation.

**Request Body:**
```json
{
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

**Success Response (200 OK):**
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

**Note:** Both new access and refresh tokens are returned. Old refresh token is blacklisted.

---

# Tasks API

Base URL: `/api/`

## Endpoints Summary

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/tasks/` | List all tasks (filtered) | Yes |
| POST | `/tasks/` | Create new task | Yes |
| GET | `/tasks/{id}/` | Get task details | Yes |
| PUT/PATCH | `/tasks/{id}/` | Update task | Yes |
| DELETE | `/tasks/{id}/` | Delete task | Yes |
| GET | `/tasks/analytics/` | Get task analytics | Yes |
| POST | `/tasks/bulk-update/` | Bulk status update | Yes |

---

## List Tasks

### GET `/api/tasks/`

Retrieve filtered list of tasks.

**Query Parameters:**
- `status`: Filter by status (pending, in_progress, blocked, completed)
- `priority`: Filter by priority (low, medium, high, critical)
- `assigned_to`: Filter by user ID
- `parent_task`: Filter by parent task ID
- `deadline`: Filter by deadline

**Example Request:**
```bash
curl -X GET "http://localhost:8000/api/tasks/?status=pending&priority=high" \
  -H "Authorization: Bearer <token>"
```

**Success Response (200 OK):**
```json
[
  {
    "id": 1,
    "title": "Implement user authentication",
    "description": "Add JWT-based authentication",
    "status": "in_progress",
    "priority": "high",
    "assigned_to": "john_doe",
    "created_by": "manager_user",
    "parent_task": null,
    "estimated_hours": "8.00",
    "actual_hours": null,
    "deadline": "2026-01-15T18:00:00Z",
    "tags": [{"id": 1, "name": "backend"}],
    "priority_escalated": false,
    "created_at": "2026-01-10T10:00:00Z"
  }
]
```

---

## Create Task

### POST `/api/tasks/`

Create a new task.

**Request Body:**
```json
{
  "title": "Fix login bug",
  "description": "Users unable to login with special characters",
  "status": "pending",
  "priority": "critical",
  "assigned_to": 5,
  "estimated_hours": "4.00",
  "deadline": "2026-01-12T17:00:00Z",
  "tags": [1, 3]
}
```

**Fields:**
- `title` (string, required): Max 255 characters
- `description` (string, optional): Task description
- `status` (string, optional): Default "pending"
- `priority` (string, optional): Default "low"
- `assigned_to` (integer, required): User ID
- `parent_task` (integer, optional): Parent task ID
- `estimated_hours` (decimal, optional): Estimated time
- `actual_hours` (decimal, optional): Actual time spent
- `deadline` (datetime, optional): ISO 8601 format
- `tags` (array, optional): Array of tag IDs

**Success Response (201 Created):**
```json
{
  "id": 15,
  "title": "Fix login bug",
  "status": "pending",
  "priority": "critical",
  "assigned_to": 5,
  "estimated_hours": "4.00",
  "deadline": "2026-01-12T17:00:00Z",
  "tags": [1, 3]
}
```

**Permissions:**
- **MANAGER**: Can create tasks for anyone
- **DEVELOPER**: Can only create tasks assigned to themselves
- **AUDITOR**: Cannot create tasks

---

## Update Task

### PUT/PATCH `/api/tasks/{id}/`

Update an existing task.

**Example Request (PATCH):**
```bash
curl -X PATCH http://localhost:8000/api/tasks/15/ \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"status": "completed", "actual_hours": "3.50"}'
```

**Validation Rules:**
1. `actual_hours` ≤ `estimated_hours`
2. `deadline` must be in the future
3. Completing task requires `actual_hours`
4. Parent-child cascading rules apply

**Temporal Access Control:**
- **DEVELOPER**: Can only update 9 AM - 6 PM (user's timezone)
- **Exception**: Critical priority tasks can be updated anytime
- **MANAGER**: No time restrictions

**Error Response (403 Forbidden):**
```json
{
  "detail": "You do not have permission to perform this action."
}
```

---

## Delete Task

### DELETE `/api/tasks/{id}/`

Delete a task (also deletes all subtasks due to CASCADE).

**Success Response:** 204 No Content

---

## Task Analytics

### GET `/api/tasks/analytics/`

Get comprehensive analytics for the authenticated user.

**Success Response (200 OK):**
```json
{
  "my_tasks": {
    "total": 15,
    "by_status": {
      "pending": 5,
      "in_progress": 3,
      "blocked": 1,
      "completed": 6
    },
    "overdue_count": 2,
    "avg_completion_time": "6.25 hours"
  },
  "team_tasks": {
    "total": 42,
    "blocked_tasks_needing_attention": [
      {
        "id": 123,
        "title": "Deploy to production",
        "assigned_to__username": "developer_bob",
        "priority": "high"
      }
    ],
    "priority_distribution": {
      "low": 10,
      "medium": 20,
      "high": 8,
      "critical": 4
    }
  },
  "efficiency_score": 87.5
}
```

**Analytics Breakdown:**
- **My Tasks**: Tasks assigned to user
- **Team Tasks**: Tasks created by user but assigned to others
- **Efficiency Score**: `(completed_on_time / total_completed) × bonus × 100`

---

## Bulk Update

### POST `/api/tasks/bulk-update/`

Update status of multiple tasks at once with automatic cascading.

**Request Body:**
```json
{
  "task_ids": [10, 11, 12],
  "status": "completed"
}
```

**Success Response (200 OK):**
```json
{
  "message": "Bulk update successful",
  "updated_count": 3
}
```

**Bulk Update Rules:**
- Cannot complete parent tasks if children are in_progress or blocked
- Marking tasks as blocked auto-blocks their parents
- All updates happen atomically (transaction)

---

# Tags API

## Endpoints

### GET `/api/tags/`

List all available tags.

**Response:**
```json
[
  {"id": 1, "name": "bugfix"},
  {"id": 2, "name": "feature"},
  {"id": 3, "name": "authentication"}
]
```

### POST `/api/tags/`

Create a new tag.

**Request Body:**
```json
{
  "name": "performance"
}
```

---

# Data Models

## User Model

```python
{
  "id": integer,
  "username": string (unique),
  "email": string (unique),
  "role": "MANAGER" | "DEVELOPER" | "AUDITOR",
  "email_verified": boolean,
  "timezone": string (IANA timezone),
  "first_name": string,
  "last_name": string,
  "is_active": boolean,
  "date_joined": datetime
}
```

**User Roles:**
- `MANAGER`: Full task management control
- `DEVELOPER`: Limited to own tasks, time restrictions
- `AUDITOR`: Read-only access

---

## Task Model

```python
{
  "id": integer,
  "title": string (max 255),
  "description": text,
  "status": "pending" | "in_progress" | "blocked" | "completed",
  "priority": "low" | "medium" | "high" | "critical",
  "assigned_to": foreign_key (User),
  "created_by": foreign_key (User),
  "parent_task": foreign_key (Task, nullable),
  "estimated_hours": decimal,
  "actual_hours": decimal,
  "deadline": datetime,
  "tags": many_to_many (Tag),
  "priority_escalated": boolean,
  "created_at": datetime,
  "updated_at": datetime
}
```

**Relationships:**
- `assigned_to`: User who will complete the task
- `created_by`: User who created the task (auto-set)
- `parent_task`: Self-referencing for subtasks
- `tags`: Many-to-many with Tag model

---

## Parent-Child Task Rules

### Rule 1: Parent Completion Cascade

When marking a **parent task** as `completed`:
1. ❌ **Blocked** if any child is `in_progress` or `blocked`
2. ✅ Auto-completes all children with status `pending`
3. 📝 Creates TaskHistory entries

**Example:**
```
Parent Task (pending)
  ├─ Child 1 (completed) ✓
  ├─ Child 2 (pending) → Auto-completed ✓
  └─ Child 3 (completed) ✓
Result: All tasks completed
```

### Rule 2: Child Blocking Cascade

When marking a **child task** as `blocked`:
1. ✅ Automatically marks parent task as `blocked`
2. 📝 Creates TaskHistory entry

**Example:**
```
Before: Parent (in_progress) → Child (in_progress)
Action: Mark Child as blocked
After: Parent (blocked) ← Auto-blocked, Child (blocked)
```

---

## UserSession Model

Tracks active JWT sessions (max 3 per user).

```python
{
  "id": integer,
  "user": foreign_key (User),
  "refresh_token_jti": string (unique),
  "created_at": datetime
}
```

---

## Tag Model

```python
{
  "id": integer,
  "name": string (max 50, unique)
}
```

---

## TaskHistory Model

Audit trail for task events.

```python
{
  "id": integer,
  "task": foreign_key (Task),
  "action": string,
  "created_at": datetime
}
```

**Common Actions:**
- "Auto-completed due to parent completion"
- "Parent task auto-blocked due to child task"

---

## APIAuditLog Model

Logs all API requests.

```python
{
  "id": integer,
  "user": foreign_key (User, nullable),
  "endpoint": string,
  "method": string (GET, POST, etc.),
  "status_code": integer,
  "request_body": json,
  "response_body": json,
  "timestamp": datetime
}
```

---

## Notification Model

Basic notification system (no API endpoints yet).

```python
{
  "id": integer,
  "user": foreign_key (User),
  "task": foreign_key (Task),
  "message": text,
  "created_at": datetime
}
```

**Status:** Model exists but API endpoints not implemented.

---

# Permissions & Security

## Role-Based Access Control

### MANAGER

| Permission | Allowed |
|------------|---------|
| Create tasks for anyone | ✅ |
| Update any task | ✅ |
| Delete any task | ✅ |
| Time restrictions | ❌ None |

### DEVELOPER

| Permission | Allowed |
|------------|---------|
| Create tasks | ✅ Only for self |
| Update tasks | ✅ Only own tasks |
| Delete tasks | ✅ Only own tasks |
| Time restrictions | ⏰ 9 AM - 6 PM |
| Critical tasks | ⚡ Anytime |

**Time Restrictions:**
- Normal priority: 9 AM - 6 PM (user's timezone)
- Critical priority: 24/7 access

### AUDITOR

| Permission | Allowed |
|------------|---------|
| Create/Update/Delete | ❌ |
| View all tasks | ✅ |
| View analytics | ✅ |

---

## Custom Permissions

### CanCreateTask

- **AUDITOR**: Deny
- **MANAGER**: Allow for anyone
- **DEVELOPER**: Allow only if `assigned_to` == current user

### CanUpdateTask

- **AUDITOR**: Deny modifications (read-only)
- **MANAGER**: Allow all
- **DEVELOPER**: Allow only if `task.assigned_to` == current user

### TemporalAccessPermission

**Time-based access for developers:**
```python
Allowed: 9:00 AM - 6:00 PM (user's timezone)
Exception: priority == "critical" (always allowed)
```

**Example Scenarios:**

| Role | Time | Priority | Owner | Result |
|------|------|----------|-------|--------|
| DEVELOPER | 2 PM | medium | Self | ✅ Allowed |
| DEVELOPER | 8 PM | medium | Self | ❌ Denied |
| DEVELOPER | 8 PM | critical | Self | ✅ Allowed |
| MANAGER | 8 PM | any | Any | ✅ Allowed |

---

## Security Features

### 1. JWT Authentication
- Access token: 15 minutes
- Refresh token: 1 day
- Automatic rotation
- Blacklisting after rotation

### 2. Session Management
- Max 3 concurrent sessions per user
- Oldest session auto-deleted when limit exceeded

### 3. Email Verification
- Required for login
- UUID-based one-time tokens

### 4. Password Security
- Minimum 8 characters
- Django validators (similarity, common, numeric)
- PBKDF2 hashing

### 5. Silent Token Refresh
- Middleware auto-refreshes expired access tokens
- Seamless user experience

### 6. CORS Protection
```python
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173"
]
```

### 7. IP Blocking
```python
MAX_FAILED_ATTEMPTS = 5
FAILED_ATTEMPT_WINDOW = 600 seconds (10 min)
IP_BLOCK_DURATION = 3600 seconds (1 hour)
```

### 8. Rate Limiting
- **Read operations** (GET): Higher rate
- **Write operations** (POST, PUT, PATCH, DELETE): Lower rate

### 9. API Audit Logging
All requests logged with:
- User, endpoint, method
- Status code
- Request/response bodies
- Timestamp

---

# Error Handling

## HTTP Status Codes

| Code | Name | Description |
|------|------|-------------|
| 200 | OK | Request successful |
| 201 | Created | Resource created |
| 204 | No Content | Resource deleted |
| 400 | Bad Request | Validation error |
| 401 | Unauthorized | Authentication failed |
| 403 | Forbidden | Permission denied |
| 404 | Not Found | Resource not found |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server error |

## Error Response Format

### Standard Error
```json
{
  "detail": "Error message",
  "code": "error_code"
}
```

### Field Validation Errors
```json
{
  "field_name": ["Error message 1", "Error message 2"],
  "another_field": ["Error message"]
}
```

### Non-Field Errors
```json
{
  "non_field_errors": ["Error message"]
}
```

---

## Common Errors

### 401 Unauthorized

**Missing Token:**
```json
{
  "detail": "Authentication credentials were not provided."
}
```

**Invalid Token:**
```json
{
  "detail": "Token is invalid or expired",
  "code": "token_not_valid"
}
```

**Solution:** Refresh token or login again.

---

### 403 Forbidden

**Insufficient Permissions:**
```json
{
  "detail": "You do not have permission to perform this action."
}
```

**Causes:**
- Developer assigning to others
- Auditor modifying tasks
- Outside allowed hours (9 AM - 6 PM)

---

### 400 Bad Request

**Validation Errors:**

Weak password:
```json
{
  "password": [
    "This password is too short. It must contain at least 8 characters."
  ]
}
```

Deadline in past:
```json
{
  "deadline": ["Deadline cannot be in the past."]
}
```

Actual hours exceed estimated:
```json
{
  "non_field_errors": [
    "Actual hours cannot exceed estimated hours."
  ]
}
```

Missing actual hours on completion:
```json
{
  "non_field_errors": [
    "Actual hours must be provided when task is completed."
  ]
}
```

---

### 429 Too Many Requests

```json
{
  "detail": "Request was throttled. Expected available in 45 seconds."
}
```

**Headers:**
```
Retry-After: 45
```

---

## Business Logic Errors

### Parent-Child Task Errors

**Cannot complete parent with blocked children:**
```json
{
  "non_field_errors": [
    "Cannot complete parent task while child tasks are blocked or in progress."
  ]
}
```

**Solution:**
1. Complete or unblock children first
2. Then complete parent

---

# Best Practices

## 1. Authentication

```bash
# Include token in all authenticated requests
curl -X GET http://localhost:8000/api/tasks/ \
  -H "Authorization: Bearer <access_token>"
```

## 2. Token Management

- Store tokens securely (never in URLs or logs)
- Refresh proactively before expiration
- Handle 401 errors with token refresh
- Clear tokens on logout

## 3. Error Handling

```javascript
async function makeRequest(url, options) {
  try {
    const response = await fetch(url, options);
    
    if (!response.ok) {
      const error = await response.json();
      
      switch (response.status) {
        case 401:
          await refreshToken();
          return makeRequest(url, options);
        case 429:
          const retryAfter = response.headers.get('Retry-After');
          await sleep(retryAfter * 1000);
          return makeRequest(url, options);
        default:
          handleError(error);
      }
    }
    
    return await response.json();
  } catch (error) {
    console.error('Network error:', error);
  }
}
```

## 4. Filtering

```bash
# Combine multiple filters
curl -X GET "http://localhost:8000/api/tasks/?status=pending&priority=high&assigned_to=5"
```

## 5. Rate Limiting

- Implement exponential backoff
- Batch operations when possible
- Cache GET responses
- Monitor rate limit headers

## 6. Task Relationships

When working with parent-child tasks:
1. Create parent first
2. Create children with `parent_task` field
3. Complete children before parent
4. Unblock children to unblock parent

---

## Complete Example Workflow

```bash
# 1. Register
curl -X POST http://localhost:8000/api/accounts/registeration/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "jane_dev",
    "email": "jane@example.com",
    "password": "SecurePass123!",
    "role": "DEVELOPER"
  }'

# 2. Verify email (use token from email)
curl -X GET http://localhost:8000/api/accounts/verify-email/a1b2c3d4.../

# 3. Login
curl -X POST http://localhost:8000/api/accounts/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "jane_dev",
    "password": "SecurePass123!"
  }'
# Save access and refresh tokens

# 4. Create task
curl -X POST http://localhost:8000/api/tasks/ \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Fix bug",
    "assigned_to": 5,
    "priority": "high",
    "estimated_hours": "4.00"
  }'

# 5. List tasks
curl -X GET "http://localhost:8000/api/tasks/?status=pending" \
  -H "Authorization: Bearer <access_token>"

# 6. Update task
curl -X PATCH http://localhost:8000/api/tasks/1/ \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "completed",
    "actual_hours": "3.50"
  }'

# 7. Get analytics
curl -X GET http://localhost:8000/api/tasks/analytics/ \
  -H "Authorization: Bearer <access_token>"

# 8. Refresh token (when needed)
curl -X POST http://localhost:8000/api/accounts/token/refresh/ \
  -H "Content-Type: application/json" \
  -d '{
    "refresh": "<refresh_token>"
  }'
```

---

## OpenAPI/Swagger Documentation

Auto-generated API documentation available at:

- **Schema:** `GET /api/schema/`
- **Swagger UI:** `GET /api/schema/swagger-ui/`

---

## Database Configuration

```python
DATABASE: PostgreSQL
NAME: taskmanagementdb
USER: postgres
HOST: localhost
PORT: 5432
```

---

## Support & Contact

For questions or issues, contact the development team.

---

**End of Documentation**
