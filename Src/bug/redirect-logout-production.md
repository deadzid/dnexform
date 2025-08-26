# Bug/Feature Documentation: Login/Logout Redirects in Production

## Summary

- **Issue:** After deployment, login and logout redirects would go to `http://localhost:3000` instead of the production domain. Logout sometimes failed to clear the session.
- **Observed Behavior:**
  - After login, users were redirected to `localhost:3000` instead of the real domain.
  - After logout, users were sometimes not redirected or the session cookie was not cleared.
  - These issues did not occur in local development.

## Root Cause

- The login and logout API routes used `new URL(..., request.url)` for redirects.
- In production, `request.url` may reflect the internal address (e.g., `localhost:3000`) due to proxying or serverless environments, not the real public domain.
- This caused all redirects to use the wrong base URL in production.

## Solution

- Updated both login and logout API routes to use an environment variable `NEXT_PUBLIC_BASE_URL` as the base for all redirects in production.
- Fallback to `request.url` for local development.
- Example:
  ```js
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || request.url;
  const response = NextResponse.redirect(new URL(redirectPath, baseUrl), 303);
  ```
- Set `NEXT_PUBLIC_BASE_URL=https://yourdomain.com` in the production `.env` file.

## .env Setup

```
NEXT_PUBLIC_BASE_URL=https://yourdomain.com
```

## Result

- All login and logout redirects now go to the correct domain in production.
- Logout reliably clears the session and redirects to `/login`.
- No more hardcoded or proxy-related redirect issues.

---

**Date:** [auto-fill on save]
**Author:** AI/Dev
