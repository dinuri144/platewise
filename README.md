# PlateWise

PlateWise is a full-stack nutrition and meal-planning application. It helps
people keep track of food and nutrition, organize pantry items, discover recipes,
and plan shopping around their goals and preferences.

Nutrition figures and recommendations are intended for personal tracking and
general wellness only. They are not medical advice, a diagnosis, or a substitute
for professional care.

## Table of contents

1. [Overview](#overview)
2. [Live demo](#live-demo)
3. [Features](#features)
4. [Technology stack](#technology-stack)
5. [System architecture](#system-architecture)
6. [Authentication and onboarding](#authentication-and-onboarding)
7. [Database design](#database-design)
8. [API documentation](#api-documentation)
9. [Local development](#local-development)
10. [Docker setup](#docker-setup)
11. [Testing](#testing)
12. [GitHub Actions](#github-actions--ci)
13. [Environment variables](#environment-variables)
14. [Deployment architecture](#deployment-architecture)
15. [Security](#security)
16. [Future improvements](#future-improvements)
17. [License](#license)

## Overview

Nutrition information and meal planning can be difficult to manage across
separate tools. PlateWise brings profile-based nutrition estimates, food
logging, pantry organization, recipe recommendations, and shopping lists into
one application.

The repository is a monorepo:

- [`client/`](client/) — React single-page application built with Vite.
- [`server/`](server/) — Express API written in TypeScript, with Prisma and PostgreSQL.

## Live demo

- **Frontend:** [client-roan-five-24.vercel.app](https://client-roan-five-24.vercel.app)
- **Backend API:** [platewise-production.up.railway.app](https://platewise-production.up.railway.app)
- **Interactive API docs:** [Swagger UI](https://platewise-production.up.railway.app/api/docs)
- **OpenAPI JSON:** [API specification](https://platewise-production.up.railway.app/api/docs.json)

The deployed Swagger UI and OpenAPI JSON endpoints were checked and responded
at the URLs above.




## Features

The following features are implemented in the current client and API:

- **Accounts:** register and log in with email and password; authenticated
  requests use a bearer token.
- **Nutrition onboarding:** provide age, height, weight, activity level, and a
  goal to preview BMI, suggested target weight, calorie target, and protein
  target.
- **Profile management:** save and update nutrition goals, budget, allergies,
  and supported dietary preferences; profile responses include computed BMI
  values when the required measurements are available.
- **Food search and nutrition calculations:** search global foods and a user's
  custom foods, create custom foods, and calculate nutrition for a gram amount.
- **Food logging:** record foods by meal and date, review today's totals, and
  inspect a seven-day nutrition summary.
- **Pantry:** manage pantry items, optional expiry dates, and attached foods;
  view totals for expired and soon-to-expire items.
- **Recipes:** browse active recipes and request recommendations that account
  for profile goals, allergies, dietary preferences, and pantry ingredients.
- **Shopping list:** manage manual items and generate or update list items from
  recipes, with quantity and unit handling.
- **AI nutrition insights:** request a weekly summary and general
  recommendations from the Gemini service. This feature requires a Gemini API
  key; other application features do not.
- **API health and documentation:** check API/database health and explore the
  documented endpoints through Swagger UI.

## Technology stack

| Area | Technologies used |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, React Router, Tailwind CSS, Recharts, Lucide |
| Backend | Node.js 22 (used by Docker and CI), Express 5, TypeScript |
| Database | PostgreSQL, Prisma ORM and Prisma Client |
| Authentication and validation | JWT, bcryptjs, Zod |
| AI integration | Google Gemini SDK (`@google/genai`) |
| Logging and API docs | Pino, OpenAPI 3, Swagger UI Express |
| Tests | Jest, SWC (`@swc/jest`), Supertest |
| Containers | Docker, Docker Compose, Nginx for the static frontend |
| Hosting | Vercel (frontend), Railway (backend), Neon (PostgreSQL) |

## System architecture

The hosted frontend and API are separate applications. In local Docker Compose,
the frontend's Nginx server proxies `/api/` requests to the API container, and
the API connects to the Compose-managed PostgreSQL database.

```mermaid
flowchart LR
    Browser --> Vercel["React + Vite frontend<br/>Vercel"]
    Vercel -->|"HTTPS API requests"| Railway["Express + TypeScript API<br/>Railway"]
    Railway --> Prisma["Prisma Client"]
    Prisma --> Neon["PostgreSQL<br/>Neon"]
    Railway -. "weekly AI insights (optional)" .-> Gemini["Google Gemini API"]

    subgraph Local["Local Docker Compose"]
        LocalBrowser["Browser"] --> Nginx["Nginx frontend"]
        Nginx --> ApiContainer["API container"]
        ApiContainer --> PrismaLocal["Prisma"]
        PrismaLocal --> LocalPostgres["Local PostgreSQL container"]
    end
```

Gemini is only used for AI insights. The regular API tests mock external
services, and the local Compose database is independent of the hosted Neon
database.

## Authentication and onboarding

1. Registration validates an email and password, hashes the password, creates
   the account, and returns a JWT with an incomplete onboarding state.
2. The client stores the token and sends it as
   `Authorization: Bearer <token>` for API requests.
3. Login returns the user, profile (if one exists), onboarding completion
   status, and a new token. `GET /api/auth/me` provides the current account and
   profile state for the client’s route guards.
4. A profile is considered complete when height, current weight, a valid goal
   (`gain`, `lose`, or `maintain`), target weight, calorie target, and protein
   target are all present.
5. Users without a token are redirected from protected pages to login.
   Authenticated users with an incomplete profile are directed to onboarding;
   users who have completed onboarding are directed to the dashboard.
6. Onboarding requests a nutrition preview and saves the chosen profile values.
   The estimates are for personal tracking and are not medical advice.

The API issues JWTs with a seven-day expiration. The client currently keeps the
token in browser local storage.

## Database design

The PostgreSQL schema is defined in
[`server/prisma/schema.prisma`](server/prisma/schema.prisma). Key models and
relationships include:

- **`User`** has a unique email and optional unique username. A user can have
  one **`Profile`**, and can own foods, food logs, pantry items, recipes, and
  shopping items.
- **`Profile`** stores optional demographic and nutrition targets, budget,
  allergies, and dietary preferences. It belongs to one user.
- **`Food`** stores serving size and nutrition values. A food can be global
  (`userId` is null) or a user's custom food.
- **`FoodLog`** records a user's date and meal type. It contains
  **`FoodLogItem`** records with food references, quantities, and calculated
  nutrition. A user can have at most one log per date and meal type.
- **`PantryItem`** belongs to a user and can optionally reference a food.
- **`Recipe`** stores meal, serving, nutrition, dietary-tag, and allergen data;
  **`RecipeIngredient`** rows belong to a recipe.
- **`ShoppingItem`** belongs to a user and can record its source and the recipe
  names that contributed to it.

Relations use database foreign keys and configured delete behavior; for
example, deleting a user cascades to their profile and user-owned records.
Recipes can remain when their optional user is deleted, and a pantry item's
optional food reference is set to null when that food is deleted.

## API documentation

The live API reference is available at
[Swagger UI](https://platewise-production.up.railway.app/api/docs), with the
raw [OpenAPI JSON](https://platewise-production.up.railway.app/api/docs.json).

When running locally, open:

- `http://localhost:5000/api/docs`
- `http://localhost:5000/api/docs.json`

The API is mounted under `/api`. The main route groups are:

| Route group | Implemented endpoints |
| --- | --- |
| Health | `GET /api/health` |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Profile | `GET /api/profile`, `PUT /api/profile`, `POST /api/profile/preview` |
| Food | `GET /api/food`, `POST /api/food`, `POST /api/food/calculate`, `POST /api/food/log`, `GET /api/food/log/today`, `GET /api/food/log`, `DELETE /api/food/log/item/:itemId` |
| Food logs | `GET /api/food-logs/today`, `GET /api/food-logs/weekly`, `GET /api/food-logs/foods`, `POST /api/food-logs`, `DELETE /api/food-logs/:id` |
| Pantry | `GET /api/pantry`, `GET /api/pantry/summary`, `POST /api/pantry`, `PUT /api/pantry/:id`, `DELETE /api/pantry/:id` |
| Recipes | `GET /api/recipes` (optional `mealType` and `search` filters), `GET /api/recipes/recommendations` |
| Shopping list | `GET /api/shopping-list`, `POST /api/shopping-list`, `PUT /api/shopping-list/:id`, `DELETE /api/shopping-list/:id`, `POST /api/shopping-list/generate` |
| AI insights | `POST /api/ai-insights/weekly` |

The detailed request, response, and authentication schemas are in the OpenAPI
specification; consult Swagger for the exact parameters and payloads.

## Local development

### Prerequisites

- Node.js 22 and npm.
- PostgreSQL for local API development.
- Git.
- A Gemini API key only if you want to exercise AI insights.

Docker can be used instead of installing PostgreSQL locally; see
[Docker setup](#docker-setup).

### Get the code and install dependencies

```bash
git clone https://github.com/dinuri144/platewise.git
cd platewise

cd server
npm ci
cd ../client
npm ci
cd ..
```

### Configure the backend

Create `server/.env` with values for your local PostgreSQL database and a
development JWT secret:

```dotenv
DATABASE_URL=postgresql://<user>:<password>@localhost:5432/platewise?schema=public
JWT_SECRET=<local-development-secret>
# Optional: required only for the Gemini-powered weekly insights endpoint
GEMINI_API_KEY=
# Optional: defaults to 5000
PORT=5000
# Optional: defaults to info outside tests
LOG_LEVEL=info
```

Create the `platewise` database in your local PostgreSQL instance first. From
`server/`, generate Prisma Client and apply the checked-in migrations:

```bash
npx prisma generate
npx prisma migrate deploy
```

`migrate deploy` applies the repository's existing migrations to the database
selected by `DATABASE_URL`; make sure this is your local development database.
Do not point local setup commands at a production database.

### Seed recipe data

Recipe data is a separate seed operation. `npm run seed` seeds foods only; it
does not seed recipes. The recipe command uses a dedicated
`RECIPE_SEED_DATABASE_URL`; it never falls back to `DATABASE_URL`. Set all four
target values either in the process environment or in the ignored
`server/.env.recipe-seed` file:

```dotenv
RECIPE_SEED_DATABASE_URL=postgresql://<user>:<password>@localhost:5432/platewise
RECIPE_SEED_EXPECTED_HOST=localhost
RECIPE_SEED_EXPECTED_DATABASE=platewise
RECIPE_SEED_ENVIRONMENT=local
```

Run commands from `server/`.

Inspect the configured database without writing:

```powershell
npm run seed:recipes:check
```

The check reports public and active record counts, missing names, duplicate
public names, recipe-field mismatches, and ingredient mismatches. The seeder
contains the 12 public recipes from the local dataset.

To seed the local database, configure `.env.recipe-seed` with the local
connection, `localhost`, the local database name, and `local`, then run:

```powershell
npm run seed:recipes:check
npm run seed:recipes
```

The write command updates or creates only those 12 public recipes and their
ingredient rows, in one transaction. It reactivates matching public recipes,
updates matching ingredients in place, and creates missing expected ingredients.
It never deletes ingredient rows; unexpected or duplicate existing ingredients
cause the transaction to abort for review. It also aborts without writing if
duplicate public recipe records are found. User-created recipes are excluded
from matching and left untouched. Repeated runs converge on the same recipe
dataset. The command is not run at application startup or deployment.

#### Controlled Neon seeding

Before any production write:

1. In the Neon console, confirm the project, production branch, database, and
   current backup/PITR recovery point. Create a backup or restore point first
   according to your operational policy.
2. In a trusted terminal, set `RECIPE_SEED_DATABASE_URL`,
   `RECIPE_SEED_EXPECTED_HOST`, `RECIPE_SEED_EXPECTED_DATABASE`, and
   `RECIPE_SEED_ENVIRONMENT=production`. Use the connection string for the
   intended Neon database with `sslmode=verify-full` and provide its exact host
   and database name separately. Do not put credentials in source control or
   chat.
3. Run `npm run seed:recipes:check`, review the printed target and report, and
   resolve any duplicate public names before proceeding.
4. Run `npm run seed:recipes`. The command prints only the target environment,
   host, and database, then requires typing
   `SEED PUBLIC RECIPES TO <host>/<database>` in an interactive terminal.
   The command refuses production writes without that exact confirmation.
5. Run the read-only verification query below and run
   `npm run seed:recipes:check` against the same explicitly configured Neon
   target. All 12 recipes should have one public row, one active row, and no
   recipe-field or ingredient mismatches.

The seeder uses neither `DATABASE_URL` nor a local fallback. It requires the
explicit seed URL, expected hostname, expected database name, and environment
to match before connecting, then verifies `current_database()` after connecting.
Production targets must use a Neon hostname. It does not run Prisma migrations.
Production targets also require `sslmode=verify-full` so TLS certificate and
hostname verification remain enabled.

The query reports each expected recipe’s number of public records, active
records, and ingredient rows. A complete dataset has one public row and one
active row for every name, the indicated ingredient count for each row, and no
`duplicate`, `missing`, `inactive`, or `ingredient-count-mismatch` status:

```sql
WITH expected(name, ingredient_count) AS (
    VALUES
        ('Banana Milk Smoothie', 2),
        ('Chicken Vegetable Rice', 4),
        ('Gotukola Mallum', 5),
        ('Hath Maluwa (Seven Vegetable Curry)', 12),
        ('Kiribath (Sri Lankan Milk Rice)', 4),
        ('Kola Kenda (Sri Lankan Herbal Porridge)', 5),
        ('Polos Curry (Young Jackfruit Curry)', 11),
        ('Sri Lankan Dhal Curry', 3),
        ('Sri Lankan Egg Fried Rice', 4),
        ('Sri Lankan Pittu', 4),
        ('Sri Lankan String Hoppers', 3),
        ('Vegetable Omelette', 3)
)
SELECT
    expected.name,
    expected.ingredient_count AS expected_ingredients,
    COUNT(DISTINCT recipe.id) AS public_records,
    COUNT(DISTINCT recipe.id) FILTER (WHERE recipe."isActive") AS active_records,
    COUNT(ingredient.id) AS ingredient_rows,
    CASE
        WHEN COUNT(DISTINCT recipe.id) = 0 THEN 'missing'
        WHEN COUNT(DISTINCT recipe.id) > 1 THEN 'duplicate'
        WHEN COUNT(DISTINCT recipe.id) FILTER (WHERE recipe."isActive") = 0 THEN 'inactive'
        WHEN COUNT(ingredient.id) <> expected.ingredient_count THEN 'ingredient-count-mismatch'
        ELSE 'ok'
    END AS status
FROM expected
LEFT JOIN "Recipe" recipe
    ON recipe.name = expected.name
   AND recipe."userId" IS NULL
LEFT JOIN "RecipeIngredient" ingredient
    ON ingredient."recipeId" = recipe.id
GROUP BY expected.name, expected.ingredient_count
ORDER BY expected.name;
```

### Configure and run the frontend

The Vite development server proxies `/api` requests to `http://localhost:5000`
by default, so no frontend environment file is needed for local development.
If you prefer to set an explicit API base URL, create `client/.env.local`:

```dotenv
VITE_API_URL=http://localhost:5000
```

Run the backend and frontend in separate terminals:

```bash
# Terminal 1
cd server
npm run dev
```

```bash
# Terminal 2
cd client
npm run dev
```

Vite prints the local frontend URL when it starts (normally
`http://localhost:5173`). The API listens on port `5000` by default.

## Docker setup

The root [`docker-compose.yml`](docker-compose.yml) defines a local-only stack:

- PostgreSQL 17 in its own container, with a named persistent volume.
- The backend API, which waits for the database and applies checked-in Prisma
  migrations at container startup.
- The Vite-built static frontend served by Nginx; Nginx proxies `/api/` to the
  backend container.

This database and volume are local and separate from the production Neon
database. Compose does not require production credentials.

Create a root `.env` file containing local-only values:

```dotenv
POSTGRES_PASSWORD=<local-database-password>
JWT_SECRET=<local-development-secret>
# Optional: needed only for AI insights
GEMINI_API_KEY=
```

Start the stack from the repository root:

```bash
docker compose up --build
```

Local URLs:

- Frontend and proxied Swagger UI: `http://localhost:8080` and
  `http://localhost:8080/api/docs`
- API directly: `http://localhost:5000`
- PostgreSQL: `localhost:5433` (bound to loopback)

Stop the containers with `docker compose down`. The named database volume
persists. `docker compose down -v` also removes the local database volume and
its data; use that only if you intentionally want to delete the local Compose
database.

## Testing

Backend commands run from `server/`:

```bash
npm ci
npm run test:unit
npm run test:api
npm test
npm run test:typecheck
npm run test:coverage
npm run build
```

- **Unit tests** exercise business logic and services.
- **API tests** use Jest and Supertest to exercise the Express middleware and
  routes. Prisma and external services such as Gemini are mocked, so routine
  unit/API tests do not require PostgreSQL or make real Gemini requests.
- **Test typecheck** type-checks test code separately from the production
  TypeScript build.
- **Coverage** is collected for the routine unit and API projects. No coverage
  percentage is published here because a current coverage run has not been
  verified for this README update.

Database persistence tests are separate and are not included in `npm test`.
They require a dedicated **local** PostgreSQL database. The integration runner
requires `TEST_DATABASE_URL`, checks that it targets a local PostgreSQL
database whose name includes `test`, refuses to use the application database,
and applies the checked-in Prisma migrations before running tests serially.
Never set it to a production database.

PowerShell example, from `server/` (replace the placeholders with local test
database values):

```powershell
$env:TEST_DATABASE_URL = "postgresql://<user>:<password>@localhost:5432/platewise_test?schema=public"
npm run test:integration
```

## GitHub Actions / CI

The verified workflow at
[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on pushes and pull
requests targeting `main`. It has separate frontend and backend jobs, uses
Node.js 22 with npm dependency caching, and requires no production database or
Gemini credentials.

- **Backend:** installs dependencies, generates Prisma Client using a CI-only
  placeholder database URL, runs test typecheck, unit/API tests, and the
  production TypeScript build.
- **Frontend:** installs dependencies and runs `npm run build`, which includes
  the TypeScript project build and Vite production build.

This workflow verifies code; it does not deploy the application.

## Environment variables

Do not commit real secrets. Local `.env` files are ignored by Git.

### Backend

| Variable | Required? | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes for API/database use | PostgreSQL connection used by Prisma. Use a local development database locally and the Neon connection string in the hosted backend environment. |
| `JWT_SECRET` | Yes for authentication | Signs and verifies authentication tokens. Use a strong private value. |
| `GEMINI_API_KEY` | Optional | Enables Gemini-powered weekly AI insights. |
| `PORT` | Optional | HTTP listen port; defaults to `5000`. |
| `LOG_LEVEL` | Optional | Pino log level; defaults to `info` outside tests. |
| `NODE_ENV` | Optional | Runtime mode; used to adjust logging and Prisma client behavior. |
| `TEST_DATABASE_URL` | Integration tests only | Dedicated local PostgreSQL test database; mandatory for `npm run test:integration`, never falls back to `DATABASE_URL`. |

### Frontend

| Variable | Required? | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Optional locally; needed when the deployed frontend calls a separately hosted API | API base URL. Leave unset in local Vite development to use the configured `/api` proxy; set it to the API origin for Vercel. |

### Docker Compose

The root Compose file reads its substitutions from the root `.env` file:

| Variable | Required? | Purpose |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | Yes | Password for the local Compose PostgreSQL container. |
| `JWT_SECRET` | Yes | Local API token signing secret. |
| `POSTGRES_DB` | Optional | Local database name; defaults to `platewise`. |
| `POSTGRES_USER` | Optional | Local database user; defaults to `platewise`. |
| `POSTGRES_PORT` | Optional | Host port for local PostgreSQL; defaults to `5433`. |
| `CLIENT_PORT` | Optional | Host port for the frontend; defaults to `8080`. |
| `GEMINI_API_KEY` | Optional | Enables AI insights when using the local Compose stack. |

## Deployment architecture

The deployed application uses:

- **Vercel** for the React/Vite frontend:
  [client-roan-five-24.vercel.app](https://client-roan-five-24.vercel.app)
- **Railway** for the Express API:
  [platewise-production.up.railway.app](https://platewise-production.up.railway.app)
- **Neon** for the hosted PostgreSQL database.

For these deployments, configure environment variables in the respective
provider dashboards rather than committing secrets:

- Set `VITE_API_URL` in the Vercel project to the Railway API origin.
- Set `DATABASE_URL` in Railway to the Neon PostgreSQL connection string.
- Set `JWT_SECRET` in Railway to a strong private value.
- Set `GEMINI_API_KEY` in Railway only if AI insights are to be enabled.
- Allow the API process to use Railway's `PORT` environment variable; the
  server also defaults to port `5000`.
- Apply Prisma migrations to the intended production database as a deliberate
  deployment operation. The local Compose migration command is not a production
  deployment workflow.

The repository contains a GitHub Actions CI workflow, but no provider-specific
Vercel or Railway deployment manifest or deployment workflow. Configure hosting
and deployment behavior in the providers.

## Security

Security-related behavior present in the code includes:

- Passwords are hashed with bcryptjs rather than stored as plain text.
- Protected API route groups require a valid bearer JWT; tokens expire after
  seven days.
- Zod schemas validate important request bodies and parameters.
- Food, pantry, shopping-list, and other user-owned records are scoped to the
  authenticated user in API queries.
- Centralized error handling maps validation and known Prisma failures to
  public responses without returning raw database error details.
- Pino structured logs redact configured sensitive fields, including tokens,
  passwords, API keys, and database connection strings.
- Environment files are excluded from version control by the repository's
  ignore rules.

The client currently stores its JWT in local storage, and the Express app uses
the default `cors()` middleware configuration. Review token storage and
production CORS restrictions as part of any security hardening before expanding
deployment.

## Future improvements

Potential improvements not currently implemented include:


- Add password reset and email verification flows.
- Consider an HttpOnly-cookie authentication design and additional CSRF/XSS
  protections.
- Restrict production CORS to the intended frontend origin and add API rate
  limiting.
- Add a deployment workflow with explicit migration approval and provider
  health checks.
- Add operational monitoring, alerting, and backup/restore documentation.
- Expand accessibility and end-to-end browser coverage.
