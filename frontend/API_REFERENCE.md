# API Reference - Financial API Backend

Base URL: `http://localhost:8080`

## Authentication

All endpoints except `/auth/login` and `/users/register` require a JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```


## Endpoints

### Authentication

#### Register User
```http
POST /users/register
Content-Type: application/json
```

**Request Body:**
```json
{
  "username": "john_doe",
  "password": "securepassword123",
  "passwordConfirmation": "securepassword123"
}
```

**Response (201):**
```json
{
  "id": 1,
  "username": "john_doe",
  "balance": 0.00
}
```

**Validation Rules:**
- `username`: 3-20 characters, required
- `password`: minimum 12 characters for new registrations, required
- `passwordConfirmation`: must match password, required

The minimum applies to new registrations; existing accounts can continue logging in
with their current passwords.

---

#### Login
```http
POST /auth/login
Content-Type: application/json
```

**Request Body:**
```json
{
  "username": "john_doe",
  "password": "securepassword123"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error (401):** JSON response shared by unknown usernames and incorrect passwords:
```json
{
  "message": "Usuário ou senha inválidos."
}
```

Unauthenticated requests to protected endpoints return `401 Unauthorized`.
Authenticated users without permission receive `403 Forbidden`; endpoints that
conceal another user's resource continue to return `404 Not Found`.

Login allows up to five attempts per account in a 15-minute window by default.
Successful authentication clears that account's attempt window. A throttled request
returns `429 Too Many Requests`, a generic message, and a `Retry-After` header.
The limiter is held in the API process memory, so its counters are not shared across
multiple instances and reset when an instance restarts. Keep one API instance while
using this limiter; configure a shared store before scaling to multiple instances.
The defaults can be adjusted with `api.auth.login.max-attempts`,
`api.auth.login.window-seconds`, and `api.auth.login.max-tracked-accounts`. The
tracked-account limit bounds memory use; when reached, the least-recently-used
account window is evicted.

---

### Users

#### Get Current User Details
```http
GET /users/me
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "id": 1,
  "username": "john_doe",
  "balance": 0.00
}
```

`balance` is calculated exclusively by the backend. It is not a user-provided or persisted value.
The formula is:

```text
balance = sum of sale prices
        - sum of purchase prices
        - sum of additional expenses
```

Therefore, a user with no items has a balance of `0.00`, an item bought for `300.00`
and not sold produces `-300.00`, and an item bought for `300.00` and sold for
`500.00` produces `200.00`. Additional expenses reduce the balance.

Category responses contain a lightweight user summary (`id` and `username`) and do
not include `balance`. The calculated balance is returned by the user endpoints.

#### Get Financial Summary
```http
GET /users/me/financial-summary
Authorization: ******
```

All financial values and item counts are calculated by the backend:

```json
{
  "balance": 200.00,
  "totalInvested": 320.00,
  "totalPurchases": 300.00,
  "totalExpenses": 20.00,
  "totalSales": 500.00,
  "totalProfit": 180.00,
  "totalLoss": 0.00,
  "averageMargin": 36.00,
  "inventoryValue": 0.00,
  "totalItems": 1,
  "availableItems": 0,
  "soldItems": 1
}
```

Definitions:
- `balance`: total sales minus all purchases and expenses.
- `totalInvested`: purchases plus additional expenses.
- `totalProfit`: sum of positive profits from sold items.
- `totalLoss`: sum of absolute negative profits from sold items.
- `averageMargin`: net profit divided by total sales, multiplied by 100.
- `inventoryValue`: purchase prices plus expenses for available items.

---

#### Get User by ID
```http
GET /users/{id}
Authorization: Bearer <token>
```

**Note:** Users can only view their own data.

**Response (200):**
```json
{
  "id": 1,
  "username": "john_doe",
  "balance": 0.00
}
```

---

#### Delete User
```http
DELETE /users/{id}
Authorization: Bearer <token>
```

**Note:** Users can only delete their own account.

**Response (204):** No Content

---

### Categories

#### Create Category
```http
POST /categories
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Electronics"
}
```

**Response (201):**
```json
{
  "id": 1,
  "name": "Electronics",
  "user": {
    "id": 1,
    "username": "john_doe",
    "balance": 0.00
  }
}
```

**Validation & Business Rules:**
- `name`: required, not blank
- Category name must be unique for the authenticated user (returns 422 if duplicate)

---

#### Get All Categories
```http
GET /categories
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Electronics",
    "user": {
      "id": 1,
      "username": "john_doe",
      "balance": 0.00
    }
  },
  {
    "id": 2,
    "name": "Clothing",
    "user": {
      "id": 1,
      "username": "john_doe",
      "balance": 0.00
    }
  }
]
```

---

#### Update Category
```http
PUT /categories/{id}
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "Consumer Electronics"
}
```

**Response (200):**
```json
{
  "id": 1,
  "name": "Consumer Electronics",
  "user": {
    "id": 1,
    "username": "john_doe",
    "balance": 0.00
  }
}
```

**Validation Rules:**
- `name`: required, not blank

---

#### Delete Category
```http
DELETE /categories/{id}
Authorization: Bearer <token>
```

**Business Rules:**
- Cannot delete a category that contains items (returns 422)

**Response (204):** No Content

---

### Items

#### Create Item
```http
POST /items
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "iPhone 13",
  "imgUrl": "https://example.com/iphone13.jpg",
  "buyPrice": 500.00,
  "buyDate": "2024-01-15",
  "categoryId": 1
}
```

**Response (201):**
```json
{
  "id": 1,
  "name": "iPhone 13",
  "imgUrl": "https://example.com/iphone13.jpg",
  "status": "AVAILABLE",
  "buyPrice": 500.00,
  "buyDate": "2024-01-15",
  "sellPrice": null,
  "sellDate": null,
  "profit": null,
  "margin": null,
  "category": {
    "id": 1,
    "name": "Electronics",
    "user": {
      "id": 1,
      "username": "john_doe",
      "balance": 0.00
    }
  }
}
```

**Validation Rules:**
- `name`: required, not blank
- `buyPrice`: required, must be positive
- `buyDate`: required, cannot be in the future
- `categoryId`: required, category must belong to authenticated user
- `imgUrl`: optional

**DTOs:**
- `ItemInsertDTO` is used only for creation and accepts `name`, `imgUrl`, `buyPrice`, `buyDate`, and `categoryId`.
- `ItemDTO` is returned by the API and includes the generated `id`, `status`, sale fields, `profit`, `margin`, and the complete category representation.
- Expenses are not included in `ItemDTO`; use the expense endpoints to retrieve them.

---

#### Get All Items
```http
GET /items
Authorization: Bearer <token>
```

**Optional Query Parameter:** `?categoryId={id}` to filter by category

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "iPhone 13",
    "imgUrl": "https://example.com/iphone13.jpg",
    "status": "AVAILABLE",
    "buyPrice": 500.00,
    "buyDate": "2024-01-15",
    "sellPrice": null,
    "sellDate": null,
    "profit": null,
    "margin": null,
    "category": {
      "id": 1,
      "name": "Electronics",
      "user": {
        "id": 1,
        "username": "john_doe",
        "balance": 0.00
      }
    }
  }
]
```

---

#### Get All Items by Category
```http
GET /items/category/{categoryId}
Authorization: ******
```

Returns only the items belonging to the requested category. The category must
belong to the authenticated user; otherwise the API returns `404 Not Found`.

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "iPhone 13",
    "imgUrl": "https://example.com/iphone13.jpg",
    "status": "AVAILABLE",
    "buyPrice": 500.00,
    "buyDate": "2024-01-15",
    "sellPrice": null,
    "sellDate": null,
    "profit": null,
    "margin": null,
    "category": {
      "id": 1,
      "name": "Electronics",
      "user": {
        "id": 1,
        "username": "john_doe"
      }
    }
  }
]
```

---

#### Get Item by ID
```http
GET /items/{itemId}
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "id": 1,
  "name": "iPhone 13",
  "imgUrl": "https://example.com/iphone13.jpg",
  "status": "AVAILABLE",
  "buyPrice": 500.00,
  "buyDate": "2024-01-15",
  "sellPrice": null,
  "sellDate": null,
  "profit": null,
  "margin": null,
  "category": {
    "id": 1,
    "name": "Electronics",
    "user": {
      "id": 1,
      "username": "john_doe",
      "balance": 0.00
    }
  }
}
```

---

#### Update Item
```http
PUT /items/{itemId}
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "iPhone 13 Pro",
  "imgUrl": "https://example.com/iphone13pro.jpg",
  "buyPrice": 550.00,
  "buyDate": "2024-01-15",
  "sellPrice": null,
  "sellDate": null,
  "categoryId": 1,
  "status": "AVAILABLE"
}
```

**Response (200):**
```json
{
  "id": 1,
  "name": "iPhone 13 Pro",
  "imgUrl": "https://example.com/iphone13pro.jpg",
  "status": "AVAILABLE",
  "buyPrice": 550.00,
  "buyDate": "2024-01-15",
  "sellPrice": null,
  "sellDate": null,
  "profit": null,
  "margin": null,
  "category": {
    "id": 1,
    "name": "Electronics",
    "user": {
      "id": 1,
      "username": "john_doe",
      "balance": 0.00
    }
  }
}
```

**Validation & Business Rules:**
- `name`: required, not blank
- `buyPrice`: optional, must be positive if provided
- `buyDate`: optional, cannot be in the future if provided
- `categoryId`: optional, category must belong to authenticated user
- `imgUrl`: optional
- `status`: optional (`AVAILABLE` or `SOLD`). When changed to `AVAILABLE`, `sellPrice`, `sellDate`, `profit`, and `margin` are automatically reset to `null`.
- `sellPrice`: optional
- `sellDate`: optional, cannot be before `buyDate` (returns 422)

**Side Effects:**
- If item status is `SOLD` and `buyPrice` or `sellPrice` is updated, profit and margin are recalculated.

---

#### Sell Item
```http
PATCH /items/{itemId}/sell
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "sellPrice": 700.00,
  "sellDate": "2024-02-20"
}
```

**Response (200):**
```json
{
  "id": 1,
  "name": "iPhone 13",
  "imgUrl": "https://example.com/iphone13.jpg",
  "status": "SOLD",
  "buyPrice": 500.00,
  "buyDate": "2024-01-15",
  "sellPrice": 700.00,
  "sellDate": "2024-02-20",
  "profit": 200.00,
  "margin": 28.57,
  "category": {
    "id": 1,
    "name": "Electronics",
    "user": {
      "id": 1,
      "username": "john_doe",
      "balance": 0.00
    }
  }
}
```

**Validation & Business Rules:**
- `sellPrice`: required, must be positive
- `sellDate`: required, cannot be in the future (`@PastOrPresent`)
- `sellDate` cannot be before `buyDate` (returns 422)
- Item cannot already be in `SOLD` status (returns 422)

**Side Effects:**
- Item status changes to `SOLD`
- Total cost is calculated as `buyPrice + sum(expense.amount)` for all expenses associated with the item
- Profit is calculated: `sellPrice - totalCost`
- Margin is calculated: `(profit / sellPrice) * 100`

---

#### Delete Item
```http
DELETE /items/{itemId}
Authorization: Bearer <token>
```

**Response (204):** No Content

---

### Expenses

Expenses belong to exactly one item. The item cannot be changed through the expense update endpoint. All expense operations verify that the authenticated user owns the item associated with the expense.

#### Create Expense
```http
POST /expense
Authorization: ******
Idempotency-Key: expense-creation-unique-key
Content-Type: application/json
```

**Request Body (`ExpenseInsertDTO`):**
```json
{
  "name": "Freight",
  "amount": 25.00,
  "itemId": 1
}
```

**Response (201):**
```json
{
  "id": 1,
  "name": "Freight",
  "amount": 25.00,
  "item": {
    "id": 1,
    "name": "iPhone 13"
  }
}
```

**Validation Rules:**
- `name`: required, not blank
- `amount`: required and positive
- `itemId`: required; the item must belong to the authenticated user
- The expense `id` is generated by the database and must not be sent when creating
- `Idempotency-Key`: required, 1-128 characters (`A-Z`, `a-z`, digits, `.`, `_`, `:`, `-`). Repeating the same key and payload returns the original expense without creating a duplicate; reusing the key with a different payload returns `409 Conflict`.

---

#### Get Expense by ID
```http
GET /expense/{expenseId}
Authorization: ******
```

**Response (200):**
```json
{
  "id": 1,
  "name": "Freight",
  "amount": 25.00,
  "item": {
    "id": 1,
    "name": "iPhone 13"
  }
}
```

**Access Rule:**
- Returns `404 Not Found` when the expense does not exist or belongs to an item owned by another user.

---

#### Get All Expenses by Item
```http
GET /expense/item/{itemId}
Authorization: ******
```

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Freight",
    "amount": 25.00,
    "item": {
      "id": 1,
      "name": "iPhone 13"
    }
  },
  {
    "id": 2,
    "name": "Packaging",
    "amount": 10.00,
    "item": {
      "id": 1,
      "name": "iPhone 13"
    }
  }
]
```

**Access Rule:**
- Returns only expenses associated with the requested item.
- The item must belong to the authenticated user.

---

#### Update Expense
```http
PATCH /expense/{expenseId}
Authorization: ******
Content-Type: application/json
```

**Request Body (`ExpenseUpdateDTO`):**
```json
{
  "name": "Updated freight",
  "amount": 35.50
}
```

**Response (200):**
```json
{
  "id": 1,
  "name": "Updated freight",
  "amount": 35.50,
  "item": {
    "id": 1,
    "name": "iPhone 13"
  }
}
```

**Validation & Business Rules:**
- `name`: required, not blank
- `amount`: optional and positive when provided
- `itemId` and `item` are not accepted for editing
- The expense remains associated with its original item

---

#### Delete Expense
```http
DELETE /expense/{expenseId}
Authorization: ******
```

**Response (204):** No Content

**Access Rule:**
- An expense can be deleted only by the owner of its associated item.

---

## Data Models

### ItemStatus Enum
- `AVAILABLE`: Item is in stock and available for sale
- `SOLD`: Item has been sold

### Expense DTOs

`ExpenseInsertDTO`:

```json
{
  "name": "Freight",
  "amount": 25.00,
  "itemId": 1
}
```

`ExpenseUpdateDTO`:

```json
{
  "name": "Updated freight",
  "amount": 35.50
}
```

`ExpenseDTO`:

```json
{
  "id": 1,
  "name": "Freight",
  "amount": 25.00,
  "item": {
    "id": 1,
    "name": "iPhone 13"
  }
}
```

The `item` field in `ExpenseDTO` is an `ItemSummaryDTO` and contains only the item's `id` and `name`. The complete `ItemDTO` is not nested in expense responses.

---

## HTTP Status Codes

- `200 OK`: Request successful
- `201 Created`: Resource created successfully
- `204 No Content`: Successful deletion
- `400 Bad Request`: Validation error, malformed JSON, or database integrity violation
- `401 Unauthorized`: Missing/invalid authentication or invalid login credentials
- `403 Forbidden`: Authenticated request is not permitted
- `429 Too Many Requests`: Login attempt limit reached
- `404 Not Found`: Resource not found
- `409 Conflict`: Idempotency key already used with a different payload or the original expense is no longer available
- `422 Unprocessable Entity`: Business rule violation (e.g., selling already sold item, sell date before buy date, duplicate category name, deleting category with items)
- `500 Internal Server Error`: Server error

---

## Error Response Format

```json
{
  "timestamp": "2024-01-15T10:30:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "The request could not be completed because it conflicts with stored data.",
  "path": "/categories",
  "errorId": "a correlation identifier for server-side logs"
}
```

---

## Notes

- All monetary values use `BigDecimal` format (e.g., `500.00`)
- `balance`, `profit`, and `margin` are calculated by the backend; the frontend must display the returned values and must not calculate them independently
- Dates use ISO 8601 format (e.g., `2024-01-15`)
- Users can only access their own data (categories, items, user profile)
- JWT tokens expire after 24 hours (86,400,000 ms)
- Production requires `PROD_JWT_SECRET` with at least 32 UTF-8 bytes; the development key is rejected in the `prod` profile
- CORS is profile-scoped: local Vite origins in development and the published Vercel origin in production
- `/ping` is the public health endpoint used by Render. H2 Console is enabled only in the `dev` profile, and Swagger/OpenAPI is public only in `dev`; both are disabled or protected in production.
- Passwords are hashed with BCrypt
