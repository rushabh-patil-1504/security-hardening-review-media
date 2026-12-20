# Internship Project Retrospective

## Project
Security Hardening Review — Gujarati News Portal

## 1. Project Overview

During this internship project, I developed and secured a Gujarati News Portal using React, Node.js, Express and MySQL.

The main objective was to identify common application security vulnerabilities, implement appropriate security controls, and prepare the application for production deployment.

## 2. Work Completed

- Developed the backend REST API using Node.js and Express.
- Configured MySQL database and application tables.
- Implemented JWT authentication and role-based authorization.
- Developed article and category management APIs.
- Implemented SQL injection prevention and XSS sanitization.
- Added login rate limiting and security headers.
- Implemented retry-safe article creation using idempotency keys.
- Configured GitHub Actions CI.
- Deployed the backend using Render and Railway MySQL.
- Implemented application logging and health monitoring.
- Prepared deployment rollback documentation.
- Performed dependency vulnerability scanning.

## 3. Challenges Faced

### Database Deployment
Initially, the deployed database did not contain the required application tables. This was resolved by creating and importing the database schema.

### Secure Database Connection
A TLS certificate verification issue occurred while connecting to Railway MySQL. This was addressed by configuring the database CA certificate.

### Dependency Vulnerabilities
The backend initially reported 19 moderate dependency vulnerabilities. Targeted npm dependency overrides were applied, resulting in zero reported vulnerabilities.

### Retry-Safe Operations
Duplicate article creation during network retries was addressed through idempotency keys, request hashing and database transactions.

## 4. Skills Learned

- Backend development with Node.js and Express.
- MySQL database design and management.
- REST API development and testing.
- JWT authentication and RBAC.
- OWASP security principles.
- SQL injection and XSS prevention.
- Dependency vulnerability management.
- Git and GitHub workflows.
- CI/CD and cloud deployment.
- Application monitoring and logging.

## 5. Future Improvements

- Complete React frontend development.
- Conduct a broader OWASP security assessment.
- Add automated integration and end-to-end tests.
- Improve monitoring and alerting.
- Perform load and performance testing.
- Conduct an independent production security review.

## 6. Conclusion

This internship project provided practical experience in developing, deploying and securing a web application. It improved my understanding of application security, backend engineering, database management and production deployment.