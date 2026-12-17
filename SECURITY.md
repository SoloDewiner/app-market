# Security

If you find a security issue in this project, please report it privately through GitHub's
"Report a vulnerability" (Security → Advisories) on this repository instead of opening a public issue.
We aim to acknowledge reports within a few days and will credit reporters unless asked otherwise.

Never commit a real `.env` file or production credentials. The demo accounts seeded by
`backend/init-db.js` and the JWT fallback secret are for local development only and must be replaced
before any real deployment.
