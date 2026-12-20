# Dependency Vulnerability Comparison Report

## 1. Objective
To identify and resolve known vulnerabilities in the Gujarati News Portal's backend and frontend dependencies.

## 2. Backend Scan

| Severity | Before | After |
|---|---:|---:|
| Critical | 0 | 0 |
| High | 0 | 0 |
| Moderate | 19 | 0 |
| Low | 0 | 0 |

## 3. Frontend Scan

| Severity | Result |
|---|---:|
| Critical | 0 |
| High | 0 |
| Moderate | 0 |
| Low | 0 |

## 4. Remediation
- Identified vulnerable glob and minimatch dependencies.
- Applied targeted npm dependency overrides.
- Updated dependency installation and lockfile.
- Avoided forced major-version upgrades.
- Re-ran security scans.
- Verified backend Jest tests.

## 5. Final Result

Backend and frontend dependency audits reported zero vulnerabilities after remediation. All three backend Jest security tests passed.

## 6. Conclusion
Dependency remediation was completed successfully, improving the security of the Gujarati News Portal's software supply chain.