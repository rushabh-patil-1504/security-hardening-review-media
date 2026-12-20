# Security Fixes and Test Evidence Report

## Project
Gujarati News Portal — Security Hardening Review

## 1. Introduction

This report documents the security vulnerabilities identified during the application review, the implemented fixes, and the tests performed to verify the security improvements.

## 2. Implemented Security Fixes

### Fix 1: SQL Injection Prevention
- **Severity:** High
- **Issue:** Potential SQL injection through user input.
- **Fix:** Implemented parameterized SQL queries.
- **Test:** Submitted malicious SQL input through the login API.
- **Result:** Unauthorized login was rejected.

### Fix 2: Cross-Site Scripting Prevention
- **Severity:** High
- **Issue:** Malicious HTML and JavaScript could be submitted through article content.
- **Fix:** Implemented HTML sanitization using sanitize-html.
- **Test:** Submitted an article containing a script element.
- **Result:** Script element was removed before database storage.

### Fix 3: Authentication Security
- **Severity:** High
- **Issue:** Unauthorized access to protected endpoints.
- **Fix:** Implemented JWT verification and login rate limiting.
- **Test:** Tested missing, invalid and expired tokens.
- **Result:** Unauthorized requests were rejected.

### Fix 4: Broken Access Control Prevention
- **Severity:** High
- **Issue:** Journalists could attempt to modify articles belonging to other journalists.
- **Fix:** Implemented role and article ownership checks.
- **Test:** Journalist 2 attempted to update Journalist 1's article.
- **Result:** Request was rejected.

### Fix 5: Retry-Safe Article Creation
- **Severity:** Medium
- **Issue:** Network retries could create duplicate articles.
- **Fix:** Implemented idempotency keys, request hashing and database transactions.
- **Test:** Repeated the same request and submitted changed data with the same key.
- **Result:** Duplicate creation was prevented and changed requests returned HTTP 409.

### Fix 6: Security Misconfiguration
- **Severity:** Medium
- **Issue:** Application security headers and cross-origin access needed protection.
- **Fix:** Configured Helmet and restricted CORS origins.
- **Test:** Verified security middleware and application responses.
- **Result:** Security middleware was enabled.

### Fix 7: Dependency Vulnerabilities
- **Severity:** Medium
- **Issue:** Backend dependencies contained 19 moderate vulnerabilities.
- **Fix:** Applied targeted dependency overrides for glob and minimatch.
- **Test:** Executed npm audit and Jest tests.
- **Result:** Zero reported backend dependency vulnerabilities; all three Jest tests passed.

### Fix 8: Security Logging and Monitoring
- **Severity:** Medium
- **Issue:** Request traceability and production error investigation needed improvement.
- **Fix:** Implemented unique request IDs and centralized error logging.
- **Test:** Checked response headers and application logs.
- **Result:** Request tracking and structured logging worked.

## 3. Test Summary

| Test | Result |
|---|---|
| SQL Injection | Passed |
| XSS | Passed |
| JWT Authentication | Passed |
| IDOR / Ownership | Passed |
| Input Validation | Passed |
| Idempotency | Passed |
| Backend Jest Tests | 3/3 Passed |
| Backend npm audit | 0 vulnerabilities |
| Frontend npm audit | 0 vulnerabilities |

## 4. Conclusion
The implemented security controls were verified through manual API testing, automated Jest tests and dependency auditing. The tested fixes improved authentication, authorization, input handling, retry safety, logging and dependency security.