# SmartCampus360 API

The Express API stores campus records in MongoDB through Mongoose.

## Run

```sh
npm install
npm run dev
```

The API listens on port `5000` by default. It connects to `mongodb://127.0.0.1:27017/SmartCampus360` unless `MONGO_URI` is set in the environment or a `backend/.env` file. Copy `.env.example` to `.env` and configure `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` as needed. You can also set `PORT` and `CLIENT_ORIGIN` there.

On first local startup, the backend creates an admin account if the `admins` collection is empty. The local demo credentials are `admin@smartcampus360.com` / `Campus360@123`. Set your own `COLLEGE_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` before first startup to use different details. Passwords are stored as bcrypt hashes. Production startup requires `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` when creating the first admin.

`POST /api/auth/login` accepts `{ "email": "...", "password": "..." }` and returns an eight-hour bearer token. All other `/api` endpoints except `GET /api/health` require that token. The frontend stores it in local storage when “Remember me” is checked, and session storage otherwise.

`POST /api/auth/signup` creates an administrator account with a college name and signs it in. Local development allows registration. In production, registration is closed unless `ALLOW_PUBLIC_SIGNUP=true` is explicitly set; public registration grants full campus administrator access.

Mongoose uses plural collection names by default. Canteen menu items are stored in the `canteens` collection in the `SmartCampus360` database when using the default connection string. The API route remains `/api/canteen`.

## Endpoints

- `GET /api/health` — service and database status
- `POST /api/auth/login` — authenticate an admin and issue a bearer token
- `POST /api/auth/signup` — create an admin account and issue a bearer token
- `GET /api/dashboard` — dashboard totals, chart series, and recent alerts
- `GET /api/{classrooms|library|parking|canteen|resources|alerts}` — list records
- `POST /api/{collection}` — create a record
- `PATCH /api/{collection}/:id` — update a record
- `DELETE /api/{collection}/:id` — delete a record
