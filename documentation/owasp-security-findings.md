# OWASP Top 10 Security Findings Report

## Project
Gujarati News Portal — Security Hardening Review

## 1. Objective

The objective of this security review was to identify, assess and mitigate common web application security vulnerabilities using OWASP Top 10 security principles.

## 2. Technology Stack

- Frontend: React
- Backend: Node.js and Express
- Database: MySQL
- Authentication: JWT
- Password Hashing: bcrypt
- Security Middleware: Helmet
- Input Sanitization: sanitize-html

## 3. Security Findings

| No. | Security Area | Severity | Finding | Remediation |
|---|---|---|---|---|
| 1 | Broken Access Control | High | Unauthorized article modification risk | Role-based access control and ownership verification |
| 2 | Cryptographic Failures | High | Password and token security requirements | bcrypt password hashing and JWT configuration |
| 3 | Injection | High | SQL injection risk | Parameterized SQL queries |
| 4 | Insecure Design | Medium | Duplicate article creation during retries | Idempotency implementation |
| 5 | Security Misconfiguration | Medium | Security headers and CORS configuration | Helmet and restricted CORS |
| 6 | Vulnerable Components | Medium | Vulnerable glob and minimatch dependencies | Dependency overrides and npm audit |
| 7 | Authentication Failures | High | Unauthorized access attempts | JWT verification and login rate limiting |
| 8 | Software and Data Integrity Failures | Medium | Unreliable retry operations | Transaction-based idempotency |
| 9 | Security Logging and Monitoring Failures | Medium | Insufficient request traceability | Request IDs and centralized error logging |
| 10 | Server-Side Request Forgery | Not assessed | No verified finding | Further assessment required |

## 4. Security Testing Results

| Test | Result |
|---|---|
| SQL Injection | Passed |
| XSS Protection | Passed |
| Invalid JWT | Passed |
| Expired JWT | Passed |
| Missing JWT | Passed |
| Article ownership protection | Passed |
| Reader authorization | Passed |
| Admin authorization | Passed |
| Input validation | Passed |
| Idempotency | Passed |
| Backend dependency audit | 0 vulnerabilities |
| Frontend dependency audit | 0 vulnerabilities |

## 5. Security Improvements

1. Implemented JWT authentication.
2. Implemented role-based access control.
3. Used parameterized database queries.
4. Added HTML sanitization.
5. Implemented login rate limiting.
6. Added security headers using Helmet.
7. Implemented idempotency for article creation.
8. Added database audit logging.
9. Added centralized application logging.
10. Configured health monitoring and deployment rollback procedures.

## 6. Assessment Limitations

The following limitations were identified during the security assessment:

1. Server-Side Request Forgery (SSRF) was not fully assessed.
2. Railway automated database backups and point-in-time recovery were unavailable under the current hosting plan.
3. A manual database backup and actual database restoration test were not performed.
4. The security assessment was limited to the implemented application features and the tests documented in this report.

Further security testing, backup verification, and periodic dependency monitoring are recommended before and after production release.

## 7. Conclusion

The Gujarati News Portal underwent security hardening and functional security testing. The tested security controls passed their respective checks, and the backend dependency audit reported zero known vulnerabilities after remediation.

Further security assessment is recommended before production release.

