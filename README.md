# PlateWise

React + Vite frontend (`client/`) and Express + Prisma + PostgreSQL API (`server/`).

## Auth → onboarding → dashboard

1. **Register** creates a `User` only — no `Profile` row. `onboardingComplete` is `false`. After signup the app stores the JWT and sends the user to `/onboarding`.
2. **Login** returns the user, optional profile, and `onboardingComplete`. Complete profiles go to `/dashboard`; incomplete or missing profiles go to `/onboarding`.
3. **`GET /api/auth/me`** is the source of truth for route guards: `{ user, profile, onboardingComplete }`.
4. Profile is complete only when **all** of these are set: `heightCm`, `currentWeight`, `goalType` (`gain` | `lose` | `maintain`), `targetWeight`, `calorieTarget`, `proteinTarget`.
5. **Guards**
   - No token + `/dashboard` or `/onboarding` → `/login`
   - Token + incomplete profile + `/dashboard` → `/onboarding`
   - Token + complete profile + `/onboarding` (or `/login`) → `/dashboard`
6. Onboarding steps call `POST /api/profile/preview` for BMI / suggested goal / calories / protein, then `PUT /api/profile` to save. Estimates are **personal tracking only, not medical advice**.

## Database (Prisma)

The `Profile` model already includes age, height, weights, activity, goal, calorie/protein targets, and weekly budget (1–1 with `User`). From `server/`:

```bash
npx prisma generate
npx prisma db push
```

Use `db push` for this schema; add a migration later if you want a versioned history.

## Run locally

```bash
# server
cd server && npm run dev

# client (proxies /api → http://localhost:5000)
cd client && npm run dev
```

## Run with Docker Compose

The Compose stack is for local development only. It uses its own PostgreSQL
container and volume; the API is configured to connect to that Compose database,
not an external or production database. On startup, the API applies the checked-in
Prisma migrations to this local database.

Create a root `.env` file (ignored by Git) with local-only values:

```dotenv
POSTGRES_PASSWORD=choose-a-local-password
JWT_SECRET=choose-a-long-local-secret
```

Then start the stack:

```bash
docker compose up --build
```

Open the frontend at `http://localhost:8080`; API documentation is at
`http://localhost:8080/api/docs`. The API is also exposed at
`http://localhost:5000`. PostgreSQL is bound to loopback on port `5433` by
default. Set `GEMINI_API_KEY` in the local `.env` only if you want to use AI
insights.
