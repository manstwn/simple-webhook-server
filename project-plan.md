Perfect — thanks for clarifying 👍
Using:

```
DOMAIN=http://localhost:3000
```

is the **correct production-style format** (protocol included).
Here is your **FULL, FINAL, CLEAN PROJECT PLAN** rewritten with this format included and everything aligned.

---

# 📌 Project Name

**Webhook Congrats Manager**

---

# 🎯 Project Objective

Build a lightweight web system that:

* Accepts public congratulation messages via webhook endpoints
* Provides a PIN-protected admin panel
* Uses file-based JSON storage
* Uses minimal API endpoints
* Supports environment-based domain configuration
* Is simple, secure, and scalable

---

# 🌐 Environment Configuration

## `.env` File

```env
PORT=3000
DOMAIN=http://localhost:3000
ADMIN_PIN=123456
SESSION_SECRET=supersecretkey
NODE_ENV=development
```

---

## Purpose of DOMAIN Variable

The `DOMAIN` variable is used to:

* Build redirects ( `/ → /login` )
* Generate public webhook URLs
* Configure CORS origins
* Set frontend API base URL
* Support dev and production switching

---

### Example Usage

Development:

```
DOMAIN=http://localhost:3000
```

Production:

```
DOMAIN=https://mydomain.com
```

---

# 🌍 URL Routing Structure

---

## Root Behavior

```
DOMAIN/
```

Automatically redirects to:

```
DOMAIN/login
```

---

## Admin Routes

```
DOMAIN/login    → PIN login page
DOMAIN/admin    → Admin dashboard
DOMAIN/data     → Admin data API (protected)
```

---

## Public Webhook Routes

```
DOMAIN/webhook/:id
DOMAIN/webhook/message/:id
```

---

# 🧱 System Architecture

```
Browser
   │
   │
Login Page (DOMAIN/login)
   │
   │ PIN Authentication
   ▼
Admin Dashboard (DOMAIN/admin)
   │
   │ API Calls
   ▼
Admin API (DOMAIN/data)
   │
   │
Express Server
   │
   │
database.json (File Storage)
   │
   │
Public Webhooks (DOMAIN/webhook/*)
```

---

# 📁 Project Folder Structure

```
webhook-congrats/
│
├── src/
│   ├── app.js
│
│   ├── routes/
│   │   ├── auth.js
│   │   ├── admin.data.js
│   │   └── webhook.js
│
│   ├── middlewares/
│   │   ├── adminAuth.js
│   │   └── rateLimiter.js
│
│   ├── services/
│   │   └── data.service.js
│
│   └── data/
│       └── database.json
│
└── public/
    ├── login.html
    ├── admin.html
    ├── app.js
    └── styles.css
```

---

# 🗃 Database Design

---

## Storage Location

```
src/data/database.json
```

---

## Schema Structure

```json
{
  "invitations": [
    {
      "id": "wedding-test",
      "name": "Test Wedding",
      "desc": "Description",
      "messages": [],
      "rateLimit": 10,
      "created_at": "2026-02-02T09:40:07.284Z",
      "is_active": true
    }
  ],
  "settings": {
    "rateLimit": 10,
    "corsEnabled": true,
    "corsAllowedDomains": "*"
  }
}
```

---

# 🔐 Authentication System (PIN Login)

---

## PIN Source

Stored in `.env`:

```
ADMIN_PIN=123456
```

---

## Login Flow

---

### Step 1 — Access Login Page

User visits:

```
DOMAIN/login
```

---

### Step 2 — Submit PIN

Frontend sends:

```
POST DOMAIN/login
```

Body:

```json
{
  "pin": "123456"
}
```

---

### Step 3 — Verification

Server checks:

```
pin === process.env.ADMIN_PIN
```

---

### Step 4 — Session Creation

If valid:

* Create secure session cookie
* Redirect to:

```
DOMAIN/admin
```

---

### Step 5 — Authorization Middleware

All admin routes require:

```
session.isAdmin === true
```

---

# 🔐 Access Control Rules

---

## Protected Routes

Require admin login:

```
/admin
/data
```

---

## Public Routes

No authentication:

```
/login
/webhook/*
```

---

# 🧩 Admin API Design (`/data`)

Used only by admin dashboard.

---

## 1️⃣ GET /data

### Purpose

Load entire database.

---

### Response Example

```json
{
  "invitations": [...],
  "settings": {...}
}
```

---

## 2️⃣ POST /data

### Purpose

Create new record.

---

### Example — Create Invitation

```json
{
  "type": "invitation",
  "data": {
    "id": "birthday-anna",
    "name": "Anna Birthday",
    "desc": "Party",
    "rateLimit": 15
  }
}
```

---

## 3️⃣ PATCH /data

### Purpose

Update part of existing data.

---

### Example — Disable Invitation

```json
{
  "type": "invitation",
  "id": "birthday-anna",
  "update": {
    "is_active": false
  }
}
```

---

## 4️⃣ PUT /data

### Purpose

Replace entire database.

Used for:

* Save All
* Import
* Bulk edit

---

# 🌍 Public Webhook API

---

## Submit Message Endpoint

```
POST DOMAIN/webhook/message/:id
```

---

### Request Body

```json
{
  "name": "Alice",
  "message": "Congratulations!"
}
```

---

### Server Flow

```
Load database
Find invitation by id
Check active
Apply rate limit
Append message
Save database
Return success
```

---

## Generic Webhook Trigger

```
POST DOMAIN/webhook/:id
```

Used by automation tools.

---

# ⚡ Rate Limiting Strategy

---

## Priority Order

```
Invitation.rateLimit
↓
Global settings.rateLimit
↓
Fallback default (10)
```

---

## Scope

* Per IP address
* Per invitation
* Time window: 15 minutes

---

# 🛡 Security Controls

---

## Admin Security

* Session-based authentication
* HTTP-only cookies
* PIN protection
* Request body size limits
* Optional CSRF protection

---

## Public API Security

* Express rate limiting
* Input validation
* Payload size limits
* CORS based on settings

---

# 🖥 Admin UI Design

---

## Login Page (`/login`)

* PIN input field
* Login button
* Error message feedback

---

## Admin Dashboard (`/admin`)

---

### Invitation Manager

Features:

* Create invitation
* Edit invitation fields
* Enable / disable invitations
* Delete invitations
* View invitation messages

---

### Message Viewer

* View messages per invitation
* Timestamp display
* Delete message option

---

### Settings Panel

* Global rate limit
* CORS enable toggle
* Allowed domain list

---

### Save Button

Sends:

```
PUT /data
```

---

# ⚙ Root Redirect Logic

---

When user visits:

```
DOMAIN/
```

Server performs:

➡ Redirect to:

```
DOMAIN/login
```

---

# 🚀 Deployment Configuration

---

## Development Mode

```
DOMAIN=http://localhost:3000
NODE_ENV=development
```

---

## Production Mode Example

```
DOMAIN=https://yourdomain.com
NODE_ENV=production
```

---

# 📈 Future Upgrade Path

This architecture easily supports:

✅ PostgreSQL / MySQL
✅ Redis rate limit
✅ JWT authentication
✅ Multi-admin accounts
✅ Automatic backups
✅ CSV export
✅ WebSocket live messages
✅ Admin audit logs

---

# ✅ Final Benefits

✔ Simple routing
✔ Minimal API surface
✔ Secure admin access
✔ Environment configurable
✔ Easy deployment
✔ Easy scaling
✔ Easy maintenance

---

