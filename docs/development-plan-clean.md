# Development Plan for Dockerized Subscription Website

## Architecture Overview

The website will use a multi-container "MERN" stack behind an Nginx reverse proxy. In practice, an Nginx container (with the real domain and SSL) will receive all user traffic and route it to either a React front-end or a Node.js/Express back-end; the MongoDB database will run in its own container on a private Docker network. This architecture ensures only the proxy is public-facing while the API and database stay hidden internally.

Nginx can be configured to serve / from the front-end container and proxy /api to the backend service. All containers join a dedicated bridge network so they can communicate securely without exposing ports to the outside.

## UI Standardization Requirements

### Table Styling Standards
All tables in the application must follow the exact styling of the User Management table (reference: `/frontend/src/components/Dashboard/UserManagement/UserList.css`).

**Key Requirements:**
- Glassy effect with specific transparency values
- Consistent pagination using common component
- Modular and reusable implementation

**See `/docs/ui-table-standards.md` for detailed specifications including:**
- Exact CSS values for dark/light modes
- Pagination implementation patterns
- Testing guidelines
- Common mistakes to avoid

### Component Modularity
- Use root components (Pagination, Table, etc.) across the application
- Never duplicate logic or create custom implementations
- Extend via props or composition, not new components

## 1. Docker Compose Setup

### Initialize the project structure
Create a new repo and directories for backend, frontend, and configuration (e.g. nginx). In the root, create a docker-compose.yml defining four services: backend (Node.js/Express), frontend (React app), db (MongoDB), and reverse-proxy (Nginx). Connect them on a private network (e.g. app_network) so the back-end and database are not directly exposed.

Use Docker's bridge network feature so only containers on that network can talk to each other, and do not publish the backend or DB ports to the host (only Nginx's ports 80/443 are exposed).

### Write minimal Dockerfiles
In each service folder, add a Dockerfile:

- For backend: Use an official Node image (e.g. node:20-alpine), set WORKDIR, copy package.json, run npm install, and copy the code. Expose a port (e.g. 5000) internally.
- For frontend: Similarly use Node (or Nginx) to serve the React app (e.g. build and serve on port 3000).
- For db: Use the official MongoDB image.
- For reverse-proxy: Start from an Nginx image and copy a default config. The reverse-proxy's Nginx config should map the domain to the front-end container (e.g. serve the React build) and forward API calls (e.g. paths /api) to the backend container. For example, a sample config might include a line like `proxy_pass http://backend:5000;` where "backend" is the Docker service name.

### Build and test connectivity
Run `docker-compose up -d` to start all containers. In development, you can test that the backend can reach MongoDB (check logs or attach to the container and ping). The backend container should log a successful DB connection if configured correctly.

Also verify that a browser can load the React front-end via the proxy (e.g. http://your-domain/), and that frontend-to-backend API calls (under /api) reach the Node server through Nginx. Fix any network or CORS issues until each container communicates over the internal network only.

## 2. Backend: Authentication & Roles

### User model in MongoDB
Define a User schema (e.g. with Mongoose) including fields like email, passwordHash, and roles. Plan three role labels: owner, admin, and user (guests are just unauthenticated). Optionally pre-seed an "owner" account or allow the first registered user to be owner. Store passwords securely (e.g. bcrypt-hash) and include timestamps.

### Account routes (Express)
Implement registration and login endpoints in Express. On registration, create a user with role user by default (or owner if first account). On login, verify credentials and issue a session (JWT or cookie).

Immediately after login, require a second factor (2FA) before finalizing the session. For example, integrate a TOTP (Google Authenticator) or SMS via a service like Twilio Authy. So store a 2FA secret per user and implement the challenge code check before granting access.

### Role-based access control (RBAC)
Use middleware to restrict certain API routes based on roles. For instance, only admin or owner can create or delete products, while regular user has limited access. Define permissions in code or a config, and check them on each request.

Ensure that only the owner role can manage admin accounts or change their permissions (owner acts as super-admin). For example, add an endpoint for the owner to promote or demote admins, checking `req.user.role === 'owner'` first. All protected routes should verify the JWT or session and the user's role before proceeding.

## 3. Frontend: User Account UI

### Technology choice
Build the front end with React (using tools like Create React App or Next.js) and style it with a modern CSS framework (e.g. Tailwind CSS). React SPA routing (via React Router) will ensure smooth navigation without full-page reloads. Tailwind allows rapid, responsive styling.

Plan pages/components for login, registration, and user/dashboard.

### Login/Register forms
Create React components for login and signup, with form validation. On submitting registration, call the backend /register API. For login, collect credentials and 2FA code (if using TOTP, present an extra input after the password step). Store the returned auth token (JWT) in memory or localStorage, and include it in headers for subsequent API calls. After login, redirect users to their dashboard. Provide feedback on errors (wrong password, 2FA failed, etc.).

### User & Admin dashboards
On successful login, show a dashboard. If the user has admin or owner role, include admin functions (e.g. buttons to add products or view user lists). Otherwise, show a simple user view (e.g. available products and current subscriptions). Dynamically fetch user info (including role) from the backend. Ensure that unauthorized UI elements are hidden for regular users. Use React state and conditional rendering to enforce UI access control in parallel with backend checks.

## 4. Backend: Products & Subscriptions

### Product and plan schemas
In MongoDB, create collections for Product and Subscription. A Product might include name, description, and a list of available plans (e.g. different subscription durations or tiers, each with a price). A Subscription record can link a user to a product and plan, with fields like startDate and endDate. Design these models so each user can have separate subscriptions per product. Ensure the owner or admins can create/edit products.

### Product endpoints
Implement API routes for product management: Admin-only endpoints to create, update, or delete products and plans; and public endpoints to list available products/plans. For instance, GET /api/products returns the catalog, while POST /api/products (admin) adds a new product. Protect admin routes via RBAC middleware.

### Subscription logic
Add endpoints for subscribing and checking status. For example, POST /api/subscribe (authenticated) to subscribe the logged-in user to a product's plan, and GET /api/subscriptions to list the user's active subscriptions and remaining time. When creating a subscription, set the endDate based on the plan's duration. Also implement logic to prevent duplicate overlapping subscriptions or handle upgrades/downgrades. You may also generate a license key here (e.g. a random token) and store it if the product requires one; this key can be emailed to the user or provided in their account.

### Database access control
Remember to keep the database container isolated. Only the backend container should connect to MongoDB, never expose DB ports. The backend should use environment variables for the connection URI, JWT secret, etc., and all data operations happen server-side.

## 5. Frontend: Product & Subscription UI

### Product browsing and selection
Build UI components to display products and available plans (durations/prices). For example, a product page showing its details and radio buttons or dropdown for plan selection. Use the frontend to fetch /api/products and render in a responsive grid or cards. Each product's "Buy" or "Subscribe" button triggers the payment flow.

### Subscription management
Create a user dashboard section showing current subscriptions. Display product name, plan, remaining days, and an expiration date. Provide a "Renew" button next to expired/expiring subscriptions (which can re-initiate payment for renewal). All these views call the backend API (e.g. /api/subscriptions) and update reactively. The UI should smoothly update without full reloads.

### Account and role-specific features
If the user is an admin/owner, provide links to admin panels or product creation forms. Otherwise, hide those. Show login/logout links appropriately. Consider using a global state (like React Context or Redux) to track auth status and role. With Tailwind, ensure the layout is clean and mobile-responsive as one would in any modern web app.

## 6. Payment Integration (Plisio Crypto)

### Plisio API usage
Integrate the Plisio crypto payment gateway for handling subscriptions. In the backend, use Plisio's Node.js client library to create an invoice whenever the user opts to pay for a subscription. For example, when /api/subscribe is called, the server can call `plisio.createInvoice({amount, currency, address, ...})` using your Plisio API key. Return the payment URL or crypto address to the frontend so the user can send funds.

### Webhooks and confirmation
Configure a webhook endpoint (e.g. /api/plisio/webhook) so Plisio can notify your app when payment is received. Upon webhook callback, verify the payment status and update the user's subscription record in MongoDB (e.g. mark it active or extend endDate). This may also be the point to generate/store the license key for the purchased product. Plisio's system will handle the blockchain monitoring; your code just trusts the webhook data (after validating its signature).

### Frontend payment flow
In the UI, when a user chooses to buy a plan, call the subscription endpoint which in turn creates the Plisio invoice. Then redirect or display a link to the Plisio payment page. You can also use Plisio's React library to embed a payment widget if desired. Once the user completes payment in crypto, Plisio will process it and (via webhook) our backend will unlock the subscription.

### Crypto-Only Payments
Note that all payments are in crypto via Plisio; no need to implement traditional payment processors. Ensure the frontend clearly indicates that payment is in Bitcoin, Ethereum, etc., and retrieves the correct crypto address/invoice through Plisio's API.

## 7. Deployment & Launch

### Self-hosted on Ubuntu
The entire stack is self-hosted. On the production Ubuntu server, install Docker and Docker Compose only. Copy the project files and relevant environment variables (Plisio keys, DB URI, JWT secret, etc.) into a .env file or Docker secrets. Then run `docker-compose up -d` to build and start all containers. Docker Compose will bring up Nginx on ports 80/443, Node/Express, React, and MongoDB.

### Networking and domain
Point your DNS to the server so the reverse proxy's domain is active. Configure Nginx (in the reverse-proxy container) to use that domain and obtain/renew TLS certificates (e.g. via Let's Encrypt, as is common for an Nginx proxy). This ensures secure HTTPS access. Only ports 80 and 443 (on Nginx) should be open to the internet, per our initial setup. All other services remain protected on the private Docker network.

### Startup checks
Verify that on boot or docker-compose up, all containers come online. The Node.js backend logs should show successful connection to MongoDB. Test end-to-end: register a user, subscribe to a product (simulate a payment if possible), and confirm that the new subscription appears. Because the architecture uses a reverse proxy and isolated networks, it will behave as a typical full-stack web service once running.

### Maintenance
Keep the code organized and version-controlled. You may use CI/CD or simply redeploy by rebuilding containers on code push. Regularly update dependencies and Docker images. As best practice, handle errors (e.g. payment failures or expired JWTs) gracefully in the backend and frontend. Following this plan ensures a modular, secure deployment where the first steps (Docker setup) lay the groundwork for all later features, and each layer can be developed, tested, and deployed in isolation as needed.

## Sources

We follow industry best practices for a Dockerized Node/React stack, using Express as the web framework and Nginx as a reverse proxy. Role-based access control and two-factor auth greatly enhance security. React with Tailwind CSS yields a modern responsive UI. Plisio provides official Node.js and React SDKs for crypto payments. All APIs and data access run over the private Docker network to isolate the backend and database.
