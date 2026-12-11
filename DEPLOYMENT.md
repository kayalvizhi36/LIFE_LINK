# LIFE_LINK deployment

## Architecture

LIFE_LINK is a MERN-style app: React 18 with Vite is in `Frontend/`; Express,
Node.js, Mongoose, and Socket.IO are in `Backend/`. Docker Compose runs a
persistent local MongoDB, the API, and a static Nginx frontend. Nginx sends
`/api/` and `/socket.io/` requests to the backend. Use MongoDB Atlas in
production.

## Run locally with Docker Compose

1. Create `Backend/.env` from the example only if you do not already have one:

   ```powershell
   if (!(Test-Path Backend\.env)) { Copy-Item Backend\.env.example Backend\.env }
   ```

2. Set private, random values for `JWT_SECRET` (at least 32 bytes) and
   `ADMIN_SETUP_KEY` in `Backend/.env`. Never commit that file. Compose uses its
   own MongoDB container by default and stores database files in the named
   `mongodb-data` volume. The `MONGODB_URI` in `Backend/.env` is used when
   running Node directly, not by the default Compose setup.

   To use Atlas from Compose instead, create the root `.env` from the example
   (if it does not already exist) and replace `MONGODB_URI` with your Atlas
   connection string:

   ```powershell
   if (!(Test-Path .env)) { Copy-Item .env.example .env }
   ```

   URL-encode special characters in the database password. The root `.env` is
   ignored by Git.

3. Build and start:

   ```powershell
   docker compose build
   docker compose up -d
   ```

4. Check the stack and API:

   ```powershell
   docker compose ps
   Invoke-RestMethod http://localhost:5000/api/health
   ```

   Open `http://localhost:8080` for the frontend. The frontend container
   proxies API and Socket.IO traffic to the backend; the backend is also
   reachable directly on port 5000.

5. View logs and stop the app:

   ```powershell
   docker compose logs -f
   docker compose down
   ```

   `docker compose down` preserves the named uploads and MongoDB volumes. To
   intentionally delete local MongoDB data, use `docker compose down --volumes`.

For the non-Docker Vite development server, the existing
`Frontend/.env.example` uses `http://localhost:5000/api`; set `CLIENT_URL` in
`Backend/.env` to allow `http://localhost:5174` when developing that way.

## Deploy the backend (Render)

1. Push the repository to GitHub, then create a Render **Web Service** from that
   repository. Select the Docker runtime and set the service's root directory
   to `Backend` (the Dockerfile is `Backend/Dockerfile`).
2. Add these environment variables in Render's dashboard; do not put real
   credentials in the repository:
   - `NODE_ENV`: `production`
   - `MONGODB_URI`: MongoDB Atlas connection string
   - `JWT_SECRET`: unique random secret of at least 32 bytes
   - `ADMIN_SETUP_KEY`: unique, one-time administrator setup secret
   - `CLIENT_URL`: the exact deployed Vercel origin, e.g.
     `https://your-project.vercel.app` (no trailing slash)
3. In MongoDB Atlas, create a database user with only the required database
   permissions and permit connections from the backend host. Prefer the
   hosting provider's documented outbound IP ranges or static egress IPs.
   Avoid leaving Atlas open to all IP addresses.
4. Wait for the Render service to finish deploying. Its health endpoint is
   `https://<render-service>.onrender.com/api/health`.

The backend listens on Render's `PORT` automatically. Socket.IO uses the same
backend URL and the `CLIENT_URL` CORS allowlist.

## Deploy the frontend (Vercel)

1. Import the GitHub repository into Vercel and set **Root Directory** to
   `Frontend`.
2. Use `npm run build` as the build command and `dist` as the output directory.
   Vercel can install dependencies with `npm install`/`npm ci`; the checked-in
   lockfile is `Frontend/package-lock.json`.
3. Add the Vercel environment variable `VITE_API_URL` with the full Render API
   base URL, for example
   `https://<render-service>.onrender.com/api`. Set it for Production and
   redeploy. A production build fails if this variable is missing. Do not
   include quotes or a trailing slash. The app derives its
   Socket.IO origin from this URL; set `VITE_SOCKET_URL` only if sockets use a
   different host.
4. Update Render's `CLIENT_URL` to the actual Vercel production URL and redeploy
   the backend if needed. If using a custom Vercel domain, include that origin
   in `CLIENT_URL` as well.

`Frontend/vercel.json` rewrites client-side routes to `index.html` so direct
navigation and refreshes on React Router routes work. Vercel publishes the
production URL after a successful deployment. This repository does not have
access to your Vercel or Render accounts, so deployment and its live URL must
be verified in those dashboards.

## GitHub and secret handling

The existing Git repository and `origin` remote are preserved. Root and backend
ignore rules exclude `.env` files, dependencies, and build outputs; `.env.example`
files contain placeholders only. Confirm the diff and status before staging:

```powershell
git status --short
git diff --check
git diff
git add .env.example DEPLOYMENT.md .gitignore Backend/.env.example Backend/.dockerignore Backend/Dockerfile Frontend/.dockerignore Frontend/Dockerfile Frontend/nginx.conf Frontend/vercel.json Frontend/vite.config.js docker-compose.yml
git diff --cached --check
git commit -m "Add Docker and Vercel deployment configuration"
git push origin HEAD
```

Only stage other modified application files after reviewing and deciding they
should be included. The remote already configured as `origin` is reused; do not
replace it with a new remote.
