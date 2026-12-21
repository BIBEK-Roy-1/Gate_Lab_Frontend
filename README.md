# GATE Practice Lab — local frontend

This is the complete, updated mobile-first local-only copy of the existing GATE Practice Lab frontend, with the local server-side relay. It includes the original question scans and PDFs. The question and solution bank remains in your separate MongoDB backend. Do not place your backend .env file or proxy secret in dist/client.

## Included
The text-only GATE Practice Lab wordmark (no logo), creator footer with all four links, responsive dashboard and CBT, all original static scans and PDFs, and local relay are included. No patch is required.

## Start
1. Keep MongoDB running and start your existing gate-lab-api with `node --env-file=.env server.js` in a separate terminal.
2. Open this folder in a second terminal. Run `cp .env.example .env`. Set GATE_PROXY_SECRET to exactly the same value as gate-lab-api/.env. Keep GATE_API_URL=http://127.0.0.1:3000 unless the API port differs.
3. Run `npm start` (no npm install necessary, only built-in modules).
4. Open http://localhost:5173 in Chrome. Sign in using the seeded admin account or register a separate student. Use the same localhost address for every visit.
5. In the admin account menu, choose Admin panel to manage content. Test a student login separately to see the leaderboard.

For local testing only, the login and registration fields accept six-character passwords, matching the user's local backend validation changes. A strong password is still recommended. The production site and backend package are not changed. Use a separate test account and test database locally.

The relay listens only on IPv4 loopback and forwards only to 127.0.0.1. It passes through the Secure, HttpOnly, SameSite=Strict session cookie. Chrome supports Secure cookies on localhost; if your browser doesn't, use Chrome for the local test. Do not deploy this HTTP-only relay as an internet-facing service. Deploy the production HTTPS relay instead.

If the login page shows the account service is unavailable, check the backend /health, the matching proxy secret, and the API port.

## Interactive startup screen
Run npm start and open http://localhost:5173/?previewLoader=1 for a continuous preview. Exit preview returns to normal startup. No credentials are required to preview the animation. In normal use the connection request starts immediately. The 3D model loads after 350 ms if the connection is still pending. Transient startup failures retry for up to 95 seconds. The moving bar indicates activity without guessing a percentage. Tap or use Enter/Space for a wave, jump, wink or spin. A software renderer draws the Three.js model on Canvas when WebGL 2 is unavailable. An emoji remains if the module fails to load. Three.js 0.160.1 is included with its license.
