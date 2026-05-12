# Food Ordering System — Microservices Backend

A production-ready, microservices-based backend for a Food Delivery System built with **Node.js**, **Express**, **MongoDB**, and **Swagger**. The system follows a clean MVC + Service Layer architecture, with an API Gateway acting as the single entry point for all clients.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Technology Stack](#technology-stack)
- [Services & Ports](#services--ports)
- [Project Structure](#project-structure)
- [API Gateway — Key Configuration](#api-gateway--key-configuration-api-gatewayserverjs)
- [Middleware](#middleware)
- [Data Models](#data-models)
- [API Endpoints](#api-endpoints)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Swagger Documentation](#swagger-documentation)
- [Business Logic](#business-logic)
- [Error Handling](#error-handling)

---

## Architecture Overview

```
CLIENT
  │
  ▼
┌─────────────────────┐
│    API Gateway       │  :5000  (single entry point)
│  (Express + http-proxy-middleware)   │
└──────────┬──────────┘
           │  routes to →
    ┌──────┴──────────────────────────────────────┐
    │              │             │        │        │
    ▼              ▼             ▼        ▼        ▼
restaurant      user         order   delivery  payment
 service       service      service  service   service
 :5001          :5002        :5003    :5004     :5005
    │              │             │        │        │
    ▼              ▼             ▼        ▼        ▼
 MongoDB        MongoDB       MongoDB  MongoDB  MongoDB
(restaurant-  (user-service)(order-  (delivery (payment-
  service)                   service) -service)  service)
```

Each microservice:
- Owns its own MongoDB database (no shared data store)
- Exposes REST endpoints at `/api/<resource>`
- Publishes interactive Swagger docs at `/api-docs` and a raw spec at `/api-docs.json`
- Loads configuration from its own `.env` file

The API Gateway aggregates all 5 service specs into a single Swagger UI at `http://localhost:5000/api-docs`.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| **Node.js** | JavaScript runtime — non-blocking I/O, ideal for high-throughput API servers |
| **Express.js** | Minimal, unopinionated HTTP framework for building REST APIs |
| **MongoDB** | NoSQL document database — flexible schema suits varying order/menu structures |
| **Mongoose** | ODM for MongoDB — schema definition, validation, middleware hooks (e.g. password hashing) |
| **swagger-jsdoc** | Generates OpenAPI 3.0 spec from JSDoc comments in route files |
| **swagger-ui-express** | Serves an interactive Swagger UI at `/api-docs` for each service |
| **bcryptjs** | Secure password hashing with salt rounds — used in user-service |
| **jsonwebtoken** | Stateless JWT authentication — login returns a signed token valid for 7 days |
| **uuid** | Generates RFC 4122 v4 UUIDs for all primary IDs (orderId, userId, etc.) |
| **dotenv** | Loads per-service `.env` files into `process.env` at startup |
| **cors** | Enables Cross-Origin Resource Sharing so browser clients can call the API |
| **axios** | HTTP client used by the gateway Swagger aggregator to fetch each service's `/api-docs.json` spec |
| **http-proxy-middleware** | Streams all `/api/*` requests from the gateway directly to the correct downstream service — no body buffering |
| **nodemon** | Dev dependency — auto-restarts the server on file changes (`npm run dev`) |

---

## Services & Ports

| Service | Port | Base Route | Database | Swagger UI |
|---|---|---|---|---|
| **API Gateway** | `5000` | `/api/*` | — | http://localhost:5000/api-docs |
| **Restaurant Service** | `5001` | `/api/restaurants` | `restaurant-service` | http://localhost:5001/api-docs |
| **User Service** | `5002` | `/api/users` | `user-service` | http://localhost:5002/api-docs |
| **Order Service** | `5003` | `/api/orders` | `order-service` | http://localhost:5003/api-docs |
| **Delivery Service** | `5004` | `/api/delivery` | `delivery-service` | http://localhost:5004/api-docs |
| **Payment Service** | `5005` | `/api/payments` | `payment-service` | http://localhost:5005/api-docs |

> Visiting the **root URL of any service** (e.g. `http://localhost:5001`) automatically redirects to its Swagger UI.
>
> All services can also be accessed through the gateway: `http://localhost:5000/api/<resource>`

---

## Project Structure

Every microservice follows the same MVC + Service Layer layout:

```
<service-name>/
├── .env                          # Environment config (port, Mongo URI, secrets)
├── package.json
├── server.js                     # Entry point — loads .env, connects DB, starts Express
└── src/
    ├── app.js                    # Express app setup (middleware, routes, error handler)
    ├── config/
    │   ├── db.js                 # Mongoose connection logic
    │   └── swagger.js            # swagger-jsdoc configuration
    ├── controllers/              # HTTP layer — parse req, call service, send res
    ├── services/                 # Business logic layer — validation, DB queries
    ├── models/                   # Mongoose schemas & models
    ├── routes/                   # Express routers + Swagger JSDoc annotations
    └── middleware/
        └── errorHandler.js       # Centralized error handler
```

```
api-gateway/
├── .env
├── package.json
└── server.js                     # Reverse proxy — routes /api/* to correct service
```

---

## Data Models

### Restaurant (`restaurant-service`)
```json
{
  "restaurantId": "uuid-v4",
  "name": "Pizza Palace",
  "description": "Best pizza in town",
  "cuisineType": ["Italian", "Pizza"],
  "rating": 4.5,
  "isOpen": true,
  "openingHours": { "open": "09:00", "close": "22:00" },
  "location": {
    "address": "123 Main St",
    "city": "New York",
    "latitude": 40.7128,
    "longitude": -74.006
  },
  "menu": [
    {
      "itemId": "uuid-v4",
      "name": "Margherita Pizza",
      "description": "Classic tomato and mozzarella",
      "price": 12.99,
      "category": "Pizza",
      "isAvailable": true
    }
  ],
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

### User (`user-service`)
```json
{
  "userId": "uuid-v4",
  "name": "John Doe",
  "email": "john@example.com",
  "password": "<bcrypt hash — never returned in responses>",
  "phone": "+1-555-0100",
  "role": "customer",
  "addresses": [
    { "street": "456 Elm St", 
        "city": "Los Angeles", 
        "latitude": 34.05, 
        "longitude": -118.24 }
  ],
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

### Order (`order-service`)
```json
{
  "orderId": "uuid-v4",
  "userId": "uuid-v4",
  "restaurantId": "uuid-v4",
  "restaurantName": "Pizza Palace",
  "status": "PENDING",
  "orderItems": [
    { "itemId": "uuid-v4",
        "name": "Margherita Pizza",
        "price": 12.99, 
        "quantity": 2,
        "subtotal": 25.98 }
  ],
  "subtotal": 25.98,
  "deliveryFee": 2.99,
  "tax": 2.60,
  "discount": 0,
  "totalAmount": 31.57,
  "deliveryAddress": { "street": "123 Main St",
                        "city": "Chicago" },
  "estimatedDeliveryTime": 45,
  "statusHistory": [{ "status": "PENDING",
                        "changedAt": "2026-01-01T00:00:00.000Z" }],
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

### Delivery (`delivery-service`)
```json
{
  "deliveryId": "uuid-v4",
  "orderId": "uuid-v4",
  "partnerId": "partner-007",
  "partnerName": "Alex Rider",
  "currentLocation": { "latitude": 40.7580, "longitude": -73.9855 },
  "status": "ASSIGNED",
  "estimatedTime": 30,
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

### Payment (`payment-service`)
```json
{
  "paymentId": "uuid-v4",
  "orderId": "uuid-v4",
  "userId": "uuid-v4",
  "amount": 31.57,
  "method": "CARD",
  "status": "SUCCESS",
  "transactionDate": "2026-01-01T00:00:00.000Z"
}
```

---

## API Endpoints

### Restaurant Service — `http://localhost:5001`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/restaurants` | Create a new restaurant (with optional menu) |
| `GET` | `/api/restaurants` | List all restaurants (filter: `?city=`, `?cuisineType=`, `?isOpen=`) |
| `GET` | `/api/restaurants/:id` | Get restaurant by UUID (includes full menu) |
| `PUT` | `/api/restaurants/:id` | Update restaurant details |
| `PUT` | `/api/restaurants/:id/status` | Toggle open/closed status (`{ "isOpen": true }`) |
| `GET` | `/api/restaurants/:id/menu` | Get all menu items for a restaurant |

### User Service — `http://localhost:5002`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/users/register` | Register a new user — returns JWT token |
| `POST` | `/api/users/login` | Login — returns JWT token |
| `GET` | `/api/users/:id` | Get user profile by UUID |
| `PUT` | `/api/users/:id` | Update name, phone, or addresses |
| `GET` | `/api/users/:id/addresses` | Get all saved delivery addresses |

### Order Service — `http://localhost:5003`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/orders` | Place a new order — tax & totals auto-calculated |
| `GET` | `/api/orders/:id` | Get order by UUID (includes status history) |
| `GET` | `/api/orders/user/:userId` | All orders for a user (sorted newest first) |
| `GET` | `/api/orders/restaurant/:restaurantId` | All orders for a restaurant |
| `GET` | `/api/orders/status/:status` | Filter orders by status |
| `PUT` | `/api/orders/:id/status` | Advance order status (enforces valid transitions) |
| `PUT` | `/api/orders/:id/cancel` | Cancel an order |
| `PUT` | `/api/orders/:id/items` | Update items on a PENDING order (recalculates totals) |
| `DELETE` | `/api/orders/:id` | Permanently delete an order record |

### Delivery Service — `http://localhost:5004`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/delivery/assign` | Assign a delivery partner to an order |
| `GET` | `/api/delivery/track/:orderId` | Track delivery status for an order |
| `PUT` | `/api/delivery/:id/status` | Update delivery status + current GPS location |
| `GET` | `/api/delivery/partner/:partnerId` | All deliveries assigned to a partner |

### Payment Service — `http://localhost:5005`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/payments` | Process a payment for an order |
| `GET` | `/api/payments/order/:orderId` | Get payment history for an order |
| `POST` | `/api/payments/refund` | Refund a successful payment |
| `GET` | `/wallet/:userId` | Get wallet summary (total spent, refunds, balance) |

---

## Getting Started

### Prerequisites

- **Node.js** v18 or later — [Download](https://nodejs.org)
- **MongoDB** — local install or [MongoDB Atlas](https://www.mongodb.com/atlas) (free tier)
- **npm** v9+

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd food-ordering-system

# Install dependencies for every service at once
npm run install:all

# Or manually per service
cd api-gateway        && npm install && cd ..
cd restaurant-service && npm install && cd ..
cd user-service       && npm install && cd ..
cd order-service      && npm install && cd ..
cd delivery-service   && npm install && cd ..
cd payment-service    && npm install && cd ..
```

### 2. Configure Environment

Each service has a `.env` file. The defaults work with a local MongoDB instance:

```
# restaurant-service/.env
PORT=5001
MONGO_URI=mongodb://localhost:27017/restaurant-service

# user-service/.env
PORT=5002
MONGO_URI=mongodb://localhost:27017/user-service
JWT_SECRET=your_jwt_secret_change_in_production

# order-service/.env
PORT=5003
MONGO_URI=mongodb://localhost:27017/order-service

# delivery-service/.env
PORT=5004
MONGO_URI=mongodb://localhost:27017/delivery-service

# payment-service/.env
PORT=5005
MONGO_URI=mongodb://localhost:27017/payment-service
```

To use **MongoDB Atlas**, replace the `MONGO_URI` values with your Atlas connection string.

### 3. Start All Services

**Option A — Single command (recommended):**

```bash
# From the project root
npm start
# or
node start-all.js
```

This launches all 5 microservices and the API Gateway in one terminal, with **colour-coded, labelled output** per service so you can see what each one is doing at a glance. Press **Ctrl+C** to stop everything cleanly.

**Option B — Manual (one terminal per service):**

Open **6 separate terminal windows** and run one command in each:

```bash
# Terminal 1
cd restaurant-service && npm start

# Terminal 2
cd user-service && npm start

# Terminal 3
cd order-service && npm start

# Terminal 4
cd delivery-service && npm start

# Terminal 5
cd payment-service && npm start

# Terminal 6 — start gateway LAST
cd api-gateway && npm start
```

Or use **nodemon** for development hot-reload:

```bash
cd restaurant-service && npm run dev
```

### 4. Verify Everything Is Running

```bash
curl http://localhost:5000/health          # API Gateway
curl http://localhost:5001/health          # Restaurant Service
curl http://localhost:5002/health          # User Service
curl http://localhost:5003/health          # Order Service
curl http://localhost:5004/health          # Delivery Service
curl http://localhost:5005/health          # Payment Service
```

Each should respond with:
```json
{ "status": "OK", "service": "<service-name>", "timestamp": "..." }
```

---

## Environment Variables

| Variable | Service | Default | Description |
|---|---|---|---|
| `PORT` | all | see Ports table | HTTP port the service listens on |
| `MONGO_URI` | all microservices | `mongodb://localhost:27017/<db>` | MongoDB connection string |
| `JWT_SECRET` | user-service | `fallback_secret_change_in_production` | Secret key for signing JWT tokens |
| `NODE_ENV` | all | `development` | Set to `production` to suppress stack traces in errors |
| `RESTAURANT_SERVICE_URL` | api-gateway | `http://localhost:5001` | Downstream restaurant service URL |
| `USER_SERVICE_URL` | api-gateway | `http://localhost:5002` | Downstream user service URL |
| `ORDER_SERVICE_URL` | api-gateway | `http://localhost:5003` | Downstream order service URL |
| `DELIVERY_SERVICE_URL` | api-gateway | `http://localhost:5004` | Downstream delivery service URL |
| `PAYMENT_SERVICE_URL` | api-gateway | `http://localhost:5005` | Downstream payment service URL |

---

## Swagger Documentation

### Gateway – All APIs in one UI

Open the gateway in your browser to get a **single Swagger UI** with a service selector dropdown:

```
http://localhost:5000/api-docs
```

Use the **"Select a definition"** dropdown at the top right of the page to switch between:
- Restaurant Service
- User Service
- Order Service
- Delivery Service
- Payment Service

If a service is offline, the gateway returns a placeholder spec so the UI loads without crashing.

### Per-Service Swagger UIs

Each service also exposes its own standalone Swagger UI:

| Service | Swagger URL |
|---|---|
| Restaurant Service | http://localhost:5001/api-docs |
| User Service | http://localhost:5002/api-docs |
| Order Service | http://localhost:5003/api-docs |
| Delivery Service | http://localhost:5004/api-docs |
| Payment Service | http://localhost:5005/api-docs |

> Visiting the **root URL** of any service or the gateway (e.g. `http://localhost:5001`) automatically redirects to its Swagger UI.

All endpoints are documented with:
- Request body schemas
- Response examples
- Parameter descriptions
- HTTP status codes

---

## API Gateway — Key Configuration (`api-gateway/server.js`)

The gateway uses `http-proxy-middleware` to stream all requests directly to the correct downstream service — no body buffering, no manual axios calls.

```js
const { createProxyMiddleware } = require('http-proxy-middleware');

// Helper — creates a proxy middleware for one service
const makeProxy = (target, pathRewriteKey) => createProxyMiddleware({
  target,
  changeOrigin: true,
  pathRewrite: { [`^/api/${pathRewriteKey}`]: `/api/${pathRewriteKey}` },
  on: {
    error: (err, req, res) => {
      res.status(502).json({ success: false, message: 'Upstream service unavailable', error: err.message });
    },
  },
});

// Route each path prefix to its service
app.use('/api/restaurants', makeProxy(services.restaurants, 'restaurants'));
app.use('/api/users',       makeProxy(services.users,       'users'));
app.use('/api/orders',      makeProxy(services.orders,      'orders'));
app.use('/api/delivery',    makeProxy(services.delivery,    'delivery'));
app.use('/api/payments',    makeProxy(services.payments,    'payments'));

// Wallet — different base path, proxied straight to payment-service
app.use('/wallet', createProxyMiddleware({ target: services.payments, changeOrigin: true }));
```

**Service registry** (values come from `.env`, fall back to localhost defaults):

| Gateway path | Target service | Default target |
|---|---|---|
| `/api/restaurants` | restaurant-service | `http://localhost:5001` |
| `/api/users` | user-service | `http://localhost:5002` |
| `/api/orders` | order-service | `http://localhost:5003` |
| `/api/delivery` | delivery-service | `http://localhost:5004` |
| `/api/payments` | payment-service | `http://localhost:5005` |
| `/wallet` | payment-service | `http://localhost:5005` |

---

## Middleware

Every microservice registers the same middleware stack in `src/app.js`:

| Middleware | Package | Purpose |
|---|---|---|
| `cors()` | `cors` | Allows cross-origin requests from any client |
| `express.json()` | built-in | Parses `application/json` request bodies |
| `errorHandler` | custom | Centralised error responses (see below) |

### Centralized Error Handler (`src/middleware/errorHandler.js`)

All unhandled errors propagate to a single error-handling middleware mounted last in `app.js`:

```js
const errorHandler = (err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] Error: ${err.message}`);

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: 'Validation Error', errors });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
```

**How errors are thrown from the service layer:**

```js
// Any service file — attach a statusCode to route to the right HTTP response
const error = new Error('Restaurant not found');
error.statusCode = 404;
throw error;
```

**Error cases handled automatically:**

| Condition | Detection | HTTP Status |
|---|---|---|
| Mongoose schema validation failure | `err.name === 'ValidationError'` | `400` |
| MongoDB duplicate key (e.g. duplicate email) | `err.code === 11000` | `409` |
| Business logic error with `statusCode` set | `err.statusCode` present | as set |
| Any other unhandled error | fallback | `500` |

> In `development` mode (`NODE_ENV=development`) the full stack trace is included in the response body under the `stack` key.

---

## Business Logic

### Order Tax Calculation
Every order automatically calculates:
```
subtotal    = sum(item.price × item.quantity)
tax         = subtotal × 10%
totalAmount = subtotal + tax + deliveryFee − discount
```

### Order Status Lifecycle
```
PENDING → CONFIRMED → PREPARING → READY_FOR_PICKUP → PICKED_UP → DELIVERED
                                                               ↑
                 CANCELLED ←── allowed from any state except DELIVERED
```
Invalid transitions are rejected with HTTP `422`.

### Delivery Status Lifecycle
```
ASSIGNED → PICKED_UP → ON_THE_WAY → DELIVERED
```

### Password Security
- Passwords are hashed with **bcryptjs** (10 salt rounds) before storage via a Mongoose `pre('save')` hook.
- The `password` field has `select: false` — it is never returned in any query response.
- Login explicitly fetches `+password` only to perform the `bcrypt.compare` check.

### JWT Authentication
- Successful register / login returns a **JWT token** signed with `JWT_SECRET`, valid for **7 days**.
- Token payload: `{ userId, role }`.
- Use as `Authorization: Bearer <token>` header in protected requests.

### Payment & Wallet
- Payments are auto-approved (`SUCCESS`) on creation — production systems should integrate a payment gateway here.
- Duplicate payments for the same order are blocked (HTTP `409`).
- The wallet endpoint aggregates all payments for a user: total spent, total refunded, and net wallet balance.

---

## Error Handling

All services use a centralized error-handling middleware. Errors thrown in the service layer with a `statusCode` property are forwarded directly to the response.

| Scenario | HTTP Status |
|---|---|
| Missing required fields | `400 Bad Request` |
| Invalid credentials | `401 Unauthorized` |
| Resource not found | `404 Not Found` |
| Duplicate entry (email, orderId) | `409 Conflict` |
| Invalid status transition | `422 Unprocessable Entity` |
| Mongoose validation error | `400 Bad Request` |
| Unhandled server error | `500 Internal Server Error` |

In `development` mode (`NODE_ENV=development`) the stack trace is included in the error response body.

