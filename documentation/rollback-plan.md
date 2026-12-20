# Deployment Rollback Plan

## 1. Purpose
This document describes the procedure for restoring the Gujarati News Portal API to a previously working deployment if a new release causes failures.

## 2. Rollback Triggers
Rollback should be considered when:
- API health checks repeatedly fail.
- Database connectivity is lost.
- Critical authentication or authorization functions stop working.
- Production API returns unexpected HTTP 500 errors.
- A deployment introduces serious security vulnerabilities.

## 3. Rollback Procedure

### Step 1: Identify the failed deployment
Open the Render Dashboard and inspect the latest deployment logs.

### Step 2: Stop further deployments
Do not deploy additional changes until the issue is understood.

### Step 3: Restore the previous working deployment
Use Render's deployment history to select the last known-good deployment and initiate a rollback, where supported.

Alternatively, revert the problematic Git commit:

`git revert <commit-hash>`

Then push the revert commit and redeploy.

### Step 4: Verify the application
Check:
- `/health` returns HTTP 200.
- Database status is connected.
- Authentication works.
- Article APIs work.
- Security tests pass.

## 4. Database Recovery
Before schema changes, create a database backup.

If a migration causes database problems, restore from a verified backup or apply a tested corrective migration.

Do not assume that rolling back application code automatically reverses database changes.

## 5. Post-Rollback Monitoring
Monitor application logs, API health and database connectivity after recovery.

## 6. Responsibility
The project maintainer is responsible for investigating deployment failures, restoring service and documenting the incident.