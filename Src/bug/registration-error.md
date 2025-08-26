# Registration Error: Password Hashing Fails in Coolify Deployment

## Issue Summary

- Registration fails with error: `null value in column "password_hash" of relation "users" violates not-null constraint`.
- The `hashPassword` function does not generate a hash or salt in the deployed environment (Coolify), resulting in null values being inserted into the database.
- This only occurs in production (Coolify), not in local development.

## Error Details

- Supabase error code: `23502`
- Example log:
  ```
  Password hash is null or empty! { email: 'hapizi@dagangnet.com', salt: undefined, hash: undefined }
  Supabase registration error: {
    code: '23502',
    details: 'Failing row contains (..., null, null, ...).',
    message: 'null value in column "password_hash" of relation "users" violates not-null constraint'
  }
  ```

## What We Have Tested

- Confirmed that the `hashPassword` function works locally (Node.js 18+).
- Confirmed that the registration API route has `export const runtime = 'nodejs';`.
- Added debug logging to `hashPassword` to check if it is called and if any errors are thrown.
- Confirmed that the error only occurs in Coolify deployment, not locally.
- Tried both `next start` and `node .next/standalone/server.js` as start commands.
- Confirmed that the Docker image uses Node.js 18+.
- Considered fallback to `bcryptjs` (not yet tested in production).

## Suspected Causes

- Node.js `crypto` module (specifically `scryptSync` or `randomBytes`) may not be available or may fail in the deployed environment.
- The API route may still be running in an Edge Runtime or unsupported environment despite the runtime export.
- There may be a silent error in the hashing function that is not visible in logs.

## Next Steps / To Revisit

- Check Coolify logs for output from `hashPassword` debug statements.
- Test switching to `bcryptjs` for password hashing as a workaround.
- Double-check Docker/Nixpacks build and runtime environment for Node.js compatibility.
- Consider pre-hashing passwords locally as a temporary workaround.
- Revisit after confirming the runtime and environment details in Coolify.

---

_Documented on: 2025-06-07_
