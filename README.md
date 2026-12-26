# 🛡️ Gujarati News Portal – Security Hardening Review

A full-stack Gujarati News Portal developed using React, Node.js, Express, and MySQL, followed by a comprehensive security hardening review based on OWASP Top 10 principles.

The project focuses on building a secure, reliable, and production-ready web application with authentication, role-based access control, input validation, XSS protection, SQL injection prevention, and retry-safe operations.

---

## 🚀 Live Deployment

| Component | Deployment |
|---|---|
| Backend API | https://gujarati-news-api.onrender.com |
| API Health Check | https://gujarati-news-api.onrender.com/health |
| Articles API | https://gujarati-news-api.onrender.com/api/articles |
| Database | Railway MySQL |
| Source Code | GitHub Repository |

---

## 📌 Project Overview

The Gujarati News Portal allows users to explore published news articles while providing journalists and administrators with dedicated management features.

The application was developed first and then reviewed and hardened against common web application security vulnerabilities.

The primary objective was to improve application security, protect sensitive data, implement reliable API operations, and prepare the application for production deployment.

---

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- HTML5
- CSS3
- Axios
- React Router DOM

### Backend
- Node.js
- Express.js
- REST API
- JWT Authentication
- bcrypt
- express-validator
- Helmet
- sanitize-html
- express-rate-limit

### Database
- MySQL
- Railway MySQL
- mysql2

### Security Testing and Deployment
- Jest
- Supertest
- Postman
- npm audit
- GitHub Actions
- Render
- Railway
- Cloudinary

---

## ✨ Main Features

### 👤 User Authentication
- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Protected routes.
- Automatic session verification.

### 📰 News Management
- View published news articles.
- Search articles by title.
- Filter articles by category.
- Pagination support.
- View individual article details.

### ✍️ Journalist Dashboard
- Create news articles.
- Edit existing articles.
- Delete articles.
- Manage personal articles.
- Upload article images using Cloudinary.

### 🛡️ Admin Dashboard
- View application statistics.
- Manage registered users.
- Change user roles.
- Activate and deactivate users.
- Manage all articles.
- Delete inappropriate articles.

---

## 🔐 Security Implementations

The application was reviewed and hardened using OWASP Top 10 security principles.

| Security Area | Implementation |
|---|---|
| Broken Access Control | Role-based authorization and ownership verification |
| Cryptographic Failures | bcrypt password hashing and secure JWT configuration |
| Injection | Parameterized SQL queries |
| Insecure Design | Idempotency keys and transaction-based operations |
| Security Misconfiguration | Helmet and restricted CORS |
| Vulnerable Components | Dependency auditing and targeted updates |
| Authentication Failures | JWT verification and login rate limiting |
| Software Integrity | Retry-safe article creation |
| Security Logging | Request IDs, audit logs and centralized error logging |
| SSRF | Not fully assessed; further testing recommended |

### Additional Security Features

- Backend input validation using express-validator.
- HTML sanitization using sanitize-html.
- Secure database connections using SSL certificate verification.
- Environment-based configuration.
- Protected administrative endpoints.
- Centralized error handling.

---

## 🔄 Idempotency and Retry Safety

To support unreliable network conditions, the article creation API uses idempotency protection.

Implemented features:
- Idempotency keys.
- Request payload hashing.
- Database transactions.
- Duplicate request prevention.
- Detection of reused keys with different request data.

This helps prevent duplicate article creation when clients retry requests after network interruptions.

---

## ☁️ Image Upload Integration

Cloudinary is integrated for article image uploads.

Features:
- Signed upload requests.
- Backend-generated upload signatures.
- JPG, JPEG, PNG, and WebP support.
- Maximum upload size of 5 MB on the frontend.
- Image preview and upload progress.
- API secret remains on the backend.

---

## 🧪 Security Testing

The project includes manual API testing and automated backend testing.

| Security Test | Result |
|---|---|
| SQL Injection | Passed |
| XSS Protection | Passed |
| Invalid JWT | Passed |
| Expired JWT | Passed |
| Missing JWT | Passed |
| Article Ownership | Passed |
| Role Authorization | Passed |
| Input Validation | Passed |
| Idempotency | Passed |
| Backend Jest Tests | 3/3 Passed |
| Backend npm audit | 0 vulnerabilities |
| Frontend npm audit | 0 vulnerabilities |

*Results reflect the tested project version and dependency state.*

---

## 📂 Project Structure

```text
security-hardening-review-media/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── ...
│   ├── tests/
│   ├── server.js
│   └── package.json
│
├── documentation/
│   ├── owasp-security-findings.md
│   ├── security-fixes-and-test-evidence.md
│   └── DATABASE_BACKUP_AND_RECOVERY.md
│
├── security-reports/
├── tests/
├── .github/
│   └── workflows/
│
├── .gitignore
└── README.md
```

*The structure above is representative; retain the actual folder and filename structure in your repository.*

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following:

- Node.js
- npm
- MySQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/rushabh-patil-1504/security-hardening-review-media.git
```

```bash
cd security-hardening-review-media
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder.

Configure the following environment variables:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=your_database_name

JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=15m

DB_SSL=false

ALLOWED_ORIGINS=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```
### Database Configuration

The project uses environment variables to configure the MySQL connection.

You can use either a local MySQL database or a hosted MySQL database.

- `DB_HOST`: Database hostname.
- `DB_PORT`: MySQL port (3306 is the default local MySQL port).
- `DB_USER`: Your MySQL username.
- `DB_PASSWORD`: Your MySQL password.
- `DB_NAME`: Your application database name.

**Important:**

Every developer must configure their own database credentials in the `.env` file. The example values in this README are placeholders and must be replaced with local or hosted database credentials.

The project does not require access to the original developer's Railway database.
For production, configure the appropriate database SSL settings and CA certificate. Never commit actual credentials.

Start the backend:

```bash
npm run dev
```

Backend runs locally at:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Start the frontend:

```bash
npm run dev
```

Frontend runs locally at:

```text
http://localhost:5173
```

---

## 🔗 Important API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Verify current user |

### Articles

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/articles` | Get published articles |
| GET | `/api/articles/:slug` | Get article details |
| POST | `/api/articles` | Create article |
| PUT | `/api/articles/:id` | Update article |
| DELETE | `/api/articles/:id` | Delete article |
| GET | `/api/articles/my` | Get journalist's articles |

### Administration

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/stats` | Dashboard statistics |
| GET | `/api/admin/users` | Manage users |
| PATCH | `/api/admin/users/:id/role` | Update user role |
| PATCH | `/api/admin/users/:id/status` | Update user status |
| GET | `/api/admin/articles` | Manage all articles |
| DELETE | `/api/admin/articles/:id` | Delete an article |

### Upload

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/uploads/signature` | Generate Cloudinary upload signature |

Protected endpoints require a valid JWT Bearer token and appropriate permissions.

---

## 🧰 Running Tests

### Backend Tests

```bash
cd backend
npm test
```

### Backend Dependency Audit

```bash
npm audit
```

### Frontend Dependency Audit

```bash
cd frontend
npm audit
```

### Frontend Production Build

```bash
npm run build
```

### Frontend Lint

```bash
npm run lint
```

---

## 🔄 CI/CD and Deployment

The project uses GitHub Actions for automated backend checks.

Deployment infrastructure:

- GitHub: Source code management.
- GitHub Actions: Automated testing and dependency checks.
- Render: Backend API hosting.
- Railway: MySQL database hosting.
- Cloudinary: Article image storage.

---

## 📚 Security Documentation

Additional project documentation is available in the `documentation/` folder.

- OWASP Top 10 Security Findings Report.
- Security Fixes and Test Evidence Report.
- Database Backup and Recovery Plan.

---

## ⚠️ Known Limitations

- SSRF has not been fully assessed.
- Railway automated backups and point-in-time recovery are unavailable under the current hosting plan.
- A manual database backup and actual restoration test were not completed.
- Further security assessment is recommended before relying on the application for production use.

---

## 🎯 Project Objectives Achieved

- Developed a full-stack Gujarati News Portal.
- Implemented authentication and role-based access control.
- Applied OWASP-inspired security hardening.
- Implemented retry-safe article creation.
- Integrated Cloudinary image uploads.
- Performed security and functional testing.
- Configured automated CI checks.
- Deployed the backend and database infrastructure.
- Prepared security findings and test evidence documentation.

---

## 👨‍💻 Developer

**Rushabh Patil**

GitHub: [rushabh-patil-1504](https://github.com/rushabh-patil-1504)

Project Repository:

[Security Hardening Review – Media](https://github.com/rushabh-patil-1504/security-hardening-review-media)

---

⭐ If you find this project interesting, feel free to explore the repository and its security documentation.
