# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Practical Examination, SET A)  
**Student Roll Number:** 24CE087  
**Repository:** https://github.com/mahipatel1126/itue301-24ce087-d1

SwiftParcel is a full-stack courier booking, hub management, and parcel tracking web application built with React (Vite), Express.js, and MongoDB (Mongoose). It provides role-based authentication (Customer / Delivery Agent / Admin), live shipping charge estimation, lazy-loaded agent tools, in-memory hub caching (`node-cache`), and non-blocking event-driven notifications via Node.js `EventEmitter`.

---

## Technology Stack

- **Frontend:** React 18, Vite 5, React Router DOM 6, Context API
- **Backend:** Node.js, Express.js
- **Database:** MongoDB + Mongoose (with schema validation and compound indexing)
- **Authentication:** JSON Web Tokens (`jsonwebtoken`, 1h expiry) + `bcrypt` password hashing
- **Caching:** `node-cache` (60-second TTL, `X-Cache: HIT/MISS`)
- **Background Processing:** Custom Node.js `EventEmitter` (`ParcelEventEmitter`)

---

## Project Folder Structure

```text
itue301-24ce087-d1/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── MyParcelsPage.jsx
│   │   │   └── AgentPanel.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── seed/
│   │   └── seedHubs.js
│   ├── utils/
│   │   └── cache.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .gitignore
├── 24CE087_SetA_Report.pdf
└── README.md
```

---

## Features

- **Customer & Agent Authentication:** Public registration (forced `customer` role, `bcrypt` hashing), client-side form validation, and JWT login (`1h` expiry).
- **Protected & Lazy-Loaded Routing:** React Router guards `/book` and `/my-parcels` with `ProtectedRoute`, and lazy-loads `/agent` (`AgentPanel`) via `React.lazy()` + `Suspense`.
- **Full Booking Workflow (`BookParcelPage`):** Controlled form capturing sender & receiver details, source & destination hubs, destination city, weight, and delivery type, with live derived charge estimation (`₹50 + ₹20 × weightKg`, `× 1.5` for `express`, rounded to nearest rupee) verified identically on the backend.
- **Reusable Presentational `ParcelCard` & Tracking Progression:** Displays all 6 core parcel properties, booking date, hub details, colour-coded status pill badges, conditional `EXPRESS` tag, 4-stage visual tracking stepper (`booked → in-transit → out-for-delivery → delivered`), and `Cancel` action strictly for `booked` parcels.
- **Complete Agent Operations Console (`AgentPanel`):** Fetches all parcels (`GET /api/v1/parcels`), displays sender/receiver/source/destination details, enforces strict one-step forward status updates (`PATCH /api/v1/parcels/:id/status`), automatically refreshes state, and allows toggling hub availability (`PATCH /api/v1/hubs/:id`) with immediate cache invalidation.
- **Client-Side Filtering & State Updates:** Filter `/my-parcels` locally without extra API requests and update cancelled parcels directly in React state.
- **Middleware Pipeline & Error Mapping:** Global `requestLogger`, `authGuard`, `authorize(...roles)`, `validateParcel` before DB calls, 404 handler, and clean JSON error mapping for Mongoose `ValidationError` (400), duplicate key `11000` (409), and `CastError` (400).
- **Hub Caching & Event-Driven Notifications:** `GET /api/v1/hubs` cached for 60s (`hubs:all`) with TTL expiration and invalidation on `PATCH /api/v1/hubs/:id`; `POST /api/v1/parcels` emits `parcel-booked` to trigger a non-blocking 2-second SMS simulation.

---

## Prerequisites

- **Node.js** (v18+ recommended; tested on v26.14.0)
- **npm** (tested on v11.21.3)
- **MongoDB** (local Community Server or MongoDB Atlas; tested on MongoDB v9.0.8)
- **Git** and **Postman** / **Thunder Client** (for API verification)

---

## MongoDB Setup Instructions

1. Start your local MongoDB service (`mongod` on default port `27017`) or create a MongoDB Atlas cluster.
2. Ensure `MONGO_URI` points to the `swiftparcel` database (e.g. `mongodb://127.0.0.1:27017/swiftparcel`).
3. Seed the initial hubs (includes 3 operational hubs and 1 non-operational hub):
   ```bash
   cd backend
   npm run seed
   ```
4. To test agent endpoints (`/api/v1/hubs/:id` and `/api/v1/parcels/:id/status`), register an account via `POST /api/v1/auth/register` and promote its role directly in MongoDB (`mongosh` or Compass):
   ```javascript
   db.Customer.updateOne({ email: "agent@swiftparcel.in" }, { $set: { role: "agent" } })
   ```

---

## Environment Variable Setup

Create `.env` files from the provided `.env.example` templates (never commit `.env` to Git).

### Backend (`backend/.env`)
```env
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=replace_with_a_strong_secret_key
PORT=5000
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5000
```

---

## Installation and Run Commands

### Backend
```bash
cd backend
npm install
npm run seed
node server.js
# or:
npm start
```
The Express API runs at `http://localhost:5000`.

### Frontend
```bash
cd frontend
npm install
npm run dev
```
The Vite development server runs at `http://localhost:5173`.

To build for production:
```bash
cd frontend
npm run build
```

---

## API Endpoints

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a customer (`bcrypt` hash, role forced to `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and issue 1-hour JWT (`{ id, role }`) |
| `GET` | `/api/v1/hubs` | Public | List all hubs (cached 60s with `node-cache`, `X-Cache` header) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle hub `isOperational` flag and invalidate `hubs:all` cache |
| `POST` | `/api/v1/parcels` | Customer | Book a parcel (validates operational hub, computes charge, emits `parcel-booked`) |
| `GET` | `/api/v1/parcels` | Agent | List all parcels with sender, receiver, and hub details sorted newest first |
| `GET` | `/api/v1/parcels/my` | Customer | Fetch logged-in customer's parcels sorted newest first with populated hub info |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner only | Cancel own `booked` parcel (`403` if not owner, `400` if status is not `booked`) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance parcel strictly one step along `booked → in-transit → out-for-delivery → delivered` |

---

## Richardson Maturity Model

**Level Reached:** **Level 2 (HTTP Verbs & Status Codes over Resource URIs)**

The API organizes entities into distinct resource URIs (`/api/v1/auth/*`, `/api/v1/hubs`, `/api/v1/parcels`) and applies appropriate HTTP methods (`GET`, `POST`, `PATCH`) along with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not embed hypermedia navigation links (HATEOAS) in JSON responses, so it stops at Level 2 rather than Level 3.

---

## Bundle-Size Comparison (Before vs. After Lazy Loading)

Measured using `npm run build` (`vite build`) in `frontend/`:

| Build Configuration | Main JS Bundle (`dist/assets/index-*.js`) | Lazy Chunk (`AgentPanel-*.js`) |
| :--- | :--- | :--- |
| **Before `React.lazy()`** | `178.10 kB` (`gzip: 57.37 kB`) | None (bundled in main JS) |
| **After `React.lazy()` + `Suspense`** (full `AgentPanel`) | `183.45 kB` (`gzip: 58.91 kB`) | `7.17 kB` (`gzip: 2.48 kB`) |

Splitting `AgentPanel` into its own `7.17 kB` chunk ensures customer pages (`/`, `/book`, `/my-parcels`) never download agent-only code until `/agent` is actually visited.

---

## Cache `MISS` / `HIT` Response-Time Measurements

Measured against `GET http://127.0.0.1:5000/api/v1/hubs` (invalidating the cache with `PATCH /api/v1/hubs/:id` before each `MISS` run):

| Request # | `X-Cache: MISS` Time (ms) | `X-Cache: HIT` Time (ms) |
| :--- | :--- | :--- |
| Run 1 | `3.94 ms` | `1.51 ms` |
| Run 2 | `2.44 ms` | `0.92 ms` |
| Run 3 | `2.61 ms` | `0.95 ms` |
| **Average** | **`3.00 ms`** | **`1.13 ms`** |

**Interpretation:** `X-Cache: HIT` responses are roughly 2.6× faster (`1.13 ms` vs `3.00 ms`) because `node-cache` serves the pre-queried hub array directly from Node.js process memory without executing a MongoDB network round-trip and query. *(Note: Local HTTP client timings above should be re-verified in Postman when capturing Postman screenshots.)*

---

## Scaling Analysis

If SwiftParcel runs **3 backend instances behind a load balancer**, each instance keeps its own separate in-memory `node-cache`, so updating a hub on Instance A (`cache.del('hubs:all')`) leaves stale hub data cached on Instances B and C until their 60-second TTL expires. Similarly, an in-process `EventEmitter` only notifies listeners inside the same Node.js process, so if an instance restarts or another worker handles notifications, events are lost or uncoordinated. To preserve **stateless service design**, replace `node-cache` with a shared distributed cache such as **Redis** so all 3 instances read and invalidate the same `hubs:all` key, and replace the local `EventEmitter` with a distributed message broker such as **RabbitMQ** (or Redis Streams/Kafka) so booking events are reliably queued and processed across instances.

---

## Demo Login Credentials (Pre-Seeded for Testing)

- **Customer:** `demo@swiftparcel.in` / `Password@123`
- **Delivery Agent:** `agent@swiftparcel.in` / `Password@123`

---

## Testing Instructions

1. Start MongoDB, seed hubs (`cd backend && npm run seed`), and start the backend (`node server.js`).
2. Start the frontend (`cd frontend && npm run dev`) and open `http://localhost:5173`.
3. Register a customer on `/` (or log in), test live charge estimation on `/book`, book a parcel, and verify the tracking ID and terminal `[POST] [/api/v1/parcels] [201]` log appearing ~2 seconds before `[NOTIFY] done`.
4. View `/my-parcels`, test the status filter dropdown, and cancel a `booked` parcel.
5. Verify Postman endpoints (`201`, `400`, `409`, `X-Cache: MISS/HIT`) and Chrome DevTools Slow 3G chunk loading for `/agent`.

---

## Screenshots & Report

Verification evidence and screenshots are compiled in [`24CE087_SetA_Report.pdf`](./24CE087_SetA_Report.pdf), including:
- Live `MyParcelsPage` screenshot showing `ParcelCard`s, status badges, `EXPRESS` tags, `Cancel` button, and filter dropdown.
- Vite production build logs showing the separate `AgentPanel` chunk.
- Backend console log showing `POST /api/v1/parcels` `201` logged before `[NOTIFY] done`.
- MongoDB `Parcel` document and database error mapping responses (with desktop GUI slots noted for Postman, DevTools Slow 3G, and MongoDB Compass).
