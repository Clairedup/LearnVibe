# LearnVibe Frontend (Next.js)

Setup

```powershell
cd frontend
npm install
npm run dev
```

Notes
- Uses `axios` and environment var `NEXT_PUBLIC_API_BASE` to point at the backend API (defaults to http://localhost:3000/api/v1).
- This is a minimal scaffold with pages, components, and services. Expand with auth state, routing guards, and UI library.
 - Auth: Login saves JWT in localStorage and attaches Authorization header to API calls via `AuthContext`.
 - Set `NEXT_PUBLIC_API_BASE` before running to point to your backend if different.
 - Registration: /auth/register page creates a new account using backend `/auth/signup`.
 - Protected routes: `ProtectedRoute` component can wrap pages; Dashboard is protected and shows user role.

Deployment
----------

Vercel
1. Install the Vercel CLI or use the Vercel dashboard.
2. In the project root, connect your repo and set the root directory to `frontend`.
3. Add Environment Variables in the Vercel project settings:
	- `NEXT_PUBLIC_API_BASE` — e.g. `https://api.yourdomain.com/api/v1`
	- `NEXT_PUBLIC_ANALYTICS_ID` — optional (Google Analytics ID)
4. Deploy — Vercel will build using `npm install` and `npm run build`.

Netlify
1. Use the Netlify dashboard to create a new site from Git.
2. Configure build settings: Base directory: `frontend`, Build command: `npm run build`, Publish directory: `out` (if using static export) or `.next` for Next.js.
3. Add the same environment variables as above in Netlify Settings > Build & deploy > Environment.

Connecting to backend
- Ensure `NEXT_PUBLIC_API_BASE` is set to your backend's public URL during deployment.
- Backend must be reachable from the deployed frontend (CORS is enabled in the backend server setup).

Monitoring & Analytics
- Analytics: set `NEXT_PUBLIC_ANALYTICS_ID` to enable Google Analytics pageviews (script inject in `_app.js`).
- Server-side monitoring: use a service like Sentry for error tracking; add the Sentry SDK to both backend and frontend and configure DSN in env vars.
- Logs: Backend currently writes simple action logs in `logs/actions.log`. For production use, configure a structured logger (Winston) and ship logs to a centralized service (LogDNA, CloudWatch, Papertrail).

Notes
- For server-side watermarking and heavy media processing (video re-encoding) consider running those tasks in background workers and returning pre-signed URLs from storage (S3) rather than generating synchronously on each request.
