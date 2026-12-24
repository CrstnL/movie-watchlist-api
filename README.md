# Movie Watchlist API

A RESTful API for managing a personal list of movies. You can add movies, view and search the list, update the watching status and rating, and delete movies.

**The problem it solves:** People hear about movies from many places and forget which ones they wanted to watch. This API keeps them in one list, with a watching status and a rating for each movie.

**Live version:**

| Page | Link |
|---|---|
| Website | https://movie-watchlist-api-latest.onrender.com |
| API documentation | https://movie-watchlist-api-latest.onrender.com/api-docs |
| Health check | https://movie-watchlist-api-latest.onrender.com/api/v1/health |

The first visit can take about one minute, because the free server sleeps when nobody uses it.

## Contents

1. [Objectives](#objectives)
2. [Technologies used](#technologies-used)
3. [System architecture](#system-architecture)
4. [Folder structure](#folder-structure)
5. [Setup](#setup)
6. [API reference](#api-reference)
7. [Testing with Postman](#testing-with-postman)
8. [Swagger documentation](#swagger-documentation)
9. [Automated tests](#automated-tests)
10. [CI/CD pipeline](#cicd-pipeline)
11. [Website (optional)](#website-optional)
12. [Design decisions](#design-decisions)
13. [Troubleshooting](#troubleshooting)

## Objectives

- Build a REST API with complete CRUD operations (Create, Read, Update, Delete).
- Save data in an online PostgreSQL database.
- Check all input and return clear error messages.
- Test the API with Postman and with automated tests.
- Document the API so that another developer can use it without asking the author.

## Technologies used

| Technology | Purpose |
|---|---|
| Node.js | Runs JavaScript on the server |
| Express.js | Handles HTTP requests and routes |
| Supabase PostgreSQL | Stores the movies |
| Supabase JavaScript SDK | Lets the server talk to the database |
| Swagger UI / OpenAPI | Interactive API documentation |
| Jest and Supertest | Automated tests |
| Docker | Packs the API so it runs the same everywhere |
| GitHub Actions | Tests, builds and deploys the API automatically |
| Render | Hosts the live API |
| Postman | Manual API testing |
| HTML, CSS, JavaScript | Optional website |

## System architecture

```text
+--------------------------------------+
|                CLIENT                |
|  Postman, Swagger UI or the website  |
+--------------------------------------+
        |                     ^
        | HTTP request        | JSON response
        v                     |
+--------------------------------------+
|       API SERVER (Express.js)        |
|                                      |
|  Routes      -> match URL and method |
|  Middleware  -> check the input      |
|  Controllers -> do the work          |
|  Supabase SDK -> send the query      |
+--------------------------------------+
        |                     ^
        | Query               | Movie data
        v                     |
+--------------------------------------+
|               DATABASE               |
|         Supabase PostgreSQL          |
|            (movies table)            |
+--------------------------------------+
```

The client never talks to the database directly. Every request goes through the API server, which checks the input and keeps the database key private.

## Folder structure

```text
movie-watchlist-api/
├── src/
│   ├── config/supabase.js              Connects to the database
│   ├── controllers/movieController.js  Does the work for each endpoint
│   ├── controllers/healthController.js Reports if the API is working
│   ├── routes/movieRoutes.js           Matches each URL to a controller
│   ├── middleware/validateMovie.js     Checks the ID and the movie details
│   ├── middleware/errorHandler.js      Handles all errors in one format
│   ├── docs/swagger.js                 OpenAPI description of the API
│   ├── app.js                          Builds the Express app
│   └── server.js                       Starts the server
├── tests/
│   ├── unit/                           Tests for the validation rules
│   └── integration/                    Tests for the API endpoints
├── .github/workflows/ci-cd.yml         The CI/CD pipeline
├── Dockerfile                          Steps to build the Docker image
├── .dockerignore                       Files to leave out of the image
├── public/                             Optional website
│   ├── index.html                      Page content
│   ├── style.css                       Page design
│   └── script.js                       Calls the API with Fetch
├── database/schema.sql                 Creates the movies table
├── postman/                            Ready-made Postman requests
├── .env                                Private settings (never upload)
├── .env.example                        Sample settings without real values
├── .gitignore                          Files that Git must not upload
├── package.json                        Project details, commands and packages
├── package-lock.json                   Exact package versions
├── PRESENTATION.md                     Demo steps for the API
├── DEMO.md                             Demo steps for the CI/CD pipeline
└── README.md                           This guide
```

## Setup

You need [Node.js](https://nodejs.org) 22 or newer and a free [Supabase](https://supabase.com) account.

### 1. Get the code and install the packages

Clone the repository or extract the ZIP file. Open the `movie-watchlist-api` folder in VS Code, open **Terminal > New Terminal**, and run:

```bash
npm install
```

### 2. Set up the database

1. In the [Supabase dashboard](https://supabase.com/dashboard), create a new project. Keep the Data API turned on.
2. Open **SQL Editor** and start a new query.
3. Paste everything from `database/schema.sql` and click **Run**. The expected result is `Success. No rows returned`.

The `movies` table:

| Column | Type | Rules |
|---|---|---|
| `id` | UUID | Primary key, created by the database |
| `title` | VARCHAR(255) | Required |
| `genre` | VARCHAR(100) | Required |
| `release_year` | INTEGER | Required, 1888 or later |
| `director` | VARCHAR(255) | Optional |
| `description` | TEXT | Optional |
| `poster_url` | TEXT | Optional |
| `status` | VARCHAR(20) | `Plan to Watch` (default), `Watching` or `Completed` |
| `rating` | NUMERIC(2,1) | Optional, 1 to 5 |
| `created_at` | TIMESTAMPTZ | Set by the database |
| `updated_at` | TIMESTAMPTZ | Set by the database on every update |

### 3. Add the environment variables

Create a file named `.env` in the main folder. Copy the contents of `.env.example` into it and use your own values:

| Variable | Value |
|---|---|
| `PORT` | `5000` |
| `SUPABASE_URL` | The project URL. Click **Connect** in the Supabase dashboard to find it. |
| `SUPABASE_SECRET_KEY` | **Settings > API Keys > Secret keys**. It starts with `sb_secret_`. |

Keep the secret key private. It gives full access to the database. Git ignores `.env`, so the key is not uploaded.

### 4. Start the server

```bash
npm run dev
```

Expected output:

```text
Server is running at http://localhost:5000
Connected to Supabase. Movies saved: 0
```

| Address | What it shows |
|---|---|
| `http://localhost:5000/api/v1/movies` | The API |
| `http://localhost:5000/api-docs` | Swagger documentation |
| `http://localhost:5000` | The website |

`npm run dev` restarts the server when you save a file. `npm start` runs it without restarting. Press Ctrl+C to stop the server.

## API reference

Base URL: `http://localhost:5000/api/v1/movies`

| Method | Endpoint | Function | Success |
|---|---|---|---|
| POST | `/api/v1/movies` | Add a movie | 201 |
| GET | `/api/v1/movies` | Get all movies | 200 |
| GET | `/api/v1/movies/:id` | Get one movie | 200 |
| PUT | `/api/v1/movies/:id` | Update a movie | 200 |
| DELETE | `/api/v1/movies/:id` | Delete a movie | 200 |
| GET | `/api/v1/movies/stats` | Get the number of movies | 200 |
| GET | `/api/v1/health` | Check the API and its database | 200 |

### Query parameters for GET /api/v1/movies

All of them are optional and can be combined.

| Parameter | Use | Example |
|---|---|---|
| `search` | Text in the title | `?search=Interstellar` |
| `genre` | Exact genre | `?genre=Action` |
| `status` | Watching status | `?status=Completed` |
| `sort` | `title`, `release_year` or `created_at` (default) | `?sort=title` |
| `order` | `asc` or `desc` | `?sort=release_year&order=desc` |

Letter case does not matter for `search` and `genre`. Movies are sorted from newest to oldest by date added unless you choose another order.

### Movie fields

| Field | Type | Required | Rules |
|---|---|---|---|
| `title` | text | Yes | Up to 255 characters |
| `genre` | text | Yes | Up to 100 characters |
| `release_year` | whole number | Yes | From 1888 to the current year |
| `director` | text | No | Up to 255 characters |
| `description` | text | No | |
| `poster_url` | text | No | Must start with `http://` or `https://` |
| `status` | text | No | `Plan to Watch` (default), `Watching` or `Completed` |
| `rating` | number | No | 1 to 5, with up to one decimal place |

### Add a movie

`POST /api/v1/movies`

```json
{
  "title": "Interstellar",
  "genre": "Science Fiction",
  "release_year": 2014,
  "director": "Christopher Nolan"
}
```

Response, `201 Created`:

```json
{
  "success": true,
  "message": "Movie added successfully",
  "data": {
    "id": "3f2b8c1e-5d4a-4b6f-9c7d-1a2b3c4d5e6f",
    "title": "Interstellar",
    "genre": "Science Fiction",
    "release_year": 2014,
    "director": "Christopher Nolan",
    "description": null,
    "poster_url": null,
    "status": "Plan to Watch",
    "rating": null,
    "created_at": "2026-12-22T04:00:00.000000+00:00",
    "updated_at": "2026-12-22T04:00:00.000000+00:00"
  }
}
```

### Update a movie

`PUT /api/v1/movies/3f2b8c1e-5d4a-4b6f-9c7d-1a2b3c4d5e6f`

```json
{
  "title": "Interstellar",
  "genre": "Science Fiction",
  "release_year": 2014,
  "director": "Christopher Nolan",
  "status": "Completed",
  "rating": 5
}
```

PUT replaces the whole movie, so send every detail you want to keep. Optional fields that you leave out become empty, and `status` goes back to `Plan to Watch`.

The response is `200 OK` with the updated movie in `data`.

### Get all movies

The response of `GET /api/v1/movies` has the number of movies returned in `count` and a list of movies in `data`:

```json
{
  "success": true,
  "message": "Movies retrieved successfully",
  "count": 0,
  "data": []
}
```

### Get the number of movies

`GET /api/v1/movies/stats`

```json
{
  "success": true,
  "message": "Movie statistics retrieved successfully",
  "data": {
    "total": 3,
    "watched": 1,
    "unwatched": 2,
    "plan_to_watch": 1,
    "watching": 1,
    "completed": 1
  }
}
```

`watched` counts Completed movies. `unwatched` counts Plan to Watch and Watching movies.

### Errors

Every error has `success: false` and a `message`. Input errors also list each wrong field in `errors`.

| Status | When it happens | Message |
|---|---|---|
| 400 | Movie details are missing or wrong | `Invalid movie details` |
| 400 | The ID is not a UUID | `Invalid movie ID. The ID must be a UUID.` |
| 400 | A query parameter is wrong | `Invalid query parameters` |
| 400 | The body is not valid JSON | `The request body is not valid JSON.` |
| 404 | No movie has this ID | `Movie not found` |
| 404 | The URL does not exist | `Route not found: GET /example` |
| 503 | `/api/v1/health` only: the database cannot be reached | `API cannot reach the database` |
| 500 | Server or database problem | `Something went wrong on the server. Please try again later.` |

Example, `400 Bad Request`:

```json
{
  "success": false,
  "message": "Invalid movie details",
  "errors": [
    { "field": "title", "message": "Title is required." },
    { "field": "rating", "message": "Rating must be a number from 1 to 5." }
  ]
}
```

## Testing with Postman

1. Start the server with `npm run dev`.
2. In Postman, click **Import** and choose `postman/movie-watchlist-api.postman_collection.json`.
3. Open the **Movie Watchlist API** collection and send the requests from top to bottom.

**Add a movie** saves the new movie's ID, so the requests after it work without copying the ID. Each request also checks its own result. You can see this in the **Test Results** tab of the response.

To make a request yourself, choose the method, enter the URL, select **Body > raw > JSON**, and paste a sample body from this guide.

These requests use the real database.

## Swagger documentation

Start the server and open `http://localhost:5000/api-docs`. To test an endpoint, open it, click **Try it out**, fill in the values, and click **Execute**.

Swagger also uses the real database.

## Automated tests

```bash
npm test
```

| Command | What it runs |
|---|---|
| `npm test` | All tests |
| `npm run test:unit` | Unit tests only |
| `npm run test:integration` | Integration tests only |

**Unit tests** (17) call the validation functions directly. They check that good input is accepted and that each kind of wrong input is rejected.

**Integration tests** (10) send HTTP requests through the whole Express app:

| Test | What it proves |
|---|---|
| Create a valid movie | Returns 201 and saves the right details |
| Get all movies | Returns 200 with the list and count |
| Update a movie | Returns 200 with the new status and rating |
| Delete a movie | Returns 200 and deletes the right ID |
| Reject invalid input | Returns 400, and nothing reaches the database |
| Search and filter | Sends the right filters to the database |
| Movie does not exist | Returns 404 |
| Database error | Returns 500 without showing the real cause |
| Health check | Returns 200 when the database works and 503 when it does not (2 tests) |

Expected result:

```text
Test Suites: 3 passed, 3 total
Tests:       27 passed, 27 total
```

The tests use a mocked (fake) database. They do not need the internet or a `.env` file, and they never change the real data.

## CI/CD pipeline

Every push to GitHub is tested and built automatically. If everything passes on the `main` branch, the new version is deployed to the live website without any manual step.

### Chosen tools

| Purpose | Tool | Why |
|---|---|---|
| CI/CD platform | GitHub Actions | The code is already on GitHub, so no other account or server is needed |
| Build and packaging | Docker | The image that was tested is the same one that goes live |
| Image storage | GitHub Container Registry | Free for public images and works with GitHub Actions |
| Deployment target | Render | Has a free plan and can run a Docker image |
| Database | Supabase | Already used by the API |

The pipeline is defined in [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml).

### When it runs

| Event | Test | Build | Publish | Deploy |
|---|---|---|---|---|
| Push to `feature/...` | Yes | Yes | No | No |
| Pull request to `main` | Yes | Yes | No | No |
| Push to `main` | Yes | Yes | Yes | Yes |
| Manual run on `main` | Yes | Yes | Yes | Yes |

### What the pipeline does

```text
Push to main -> Run tests -> Build Docker image -> Publish image -> Deploy to Render -> Check the live API
```

1. **Trigger:** A push starts the pipeline on a new GitHub machine.
2. **Test:** It installs the packages with `npm ci`, then runs the unit tests and the integration tests. If one test fails, the pipeline stops here.
3. **Build:** It builds the Docker image and starts it once to prove that it runs.
4. **Artifact:** It saves the image as `docker-image`. You can download it from the page of the pipeline run for 7 days.
5. **Gate:** The next steps run only on `main`, and only if all the steps above passed.
6. **Publish:** It uploads the same image to GitHub Container Registry. The image tag is the Git commit ID.
7. **Deploy:** It tells Render to run that exact image.
8. **Verify:** It calls `/api/v1/health` on the live website until the API is healthy and reports the new commit ID. If this does not happen in time, the pipeline fails.

### How to run the pipeline manually

1. On GitHub, open the **Actions** tab.
2. Click **CI/CD** in the list on the left.
3. Click **Run workflow**, keep the branch as `main`, and click the green **Run workflow** button.

### Set up the deployment (only once)

The Deploy job is skipped until these steps are done.

1. **Check the image.** After the first successful run on `main`, open the repository page on GitHub and click `movie-watchlist-api` under **Packages**. If it says **Private**, open **Package settings > Change visibility** and choose **Public**. The image has no secret keys in it.
2. **Create the Render service.** Sign in to [Render](https://dashboard.render.com), click **New > Web Service**, and choose **Existing Image**. Enter the image URL and click **Connect**:

   ```text
   ghcr.io/crstnl/movie-watchlist-api:latest
   ```

3. Choose the **Free** plan. Add these environment variables, then deploy:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | Your Supabase project URL |
   | `SUPABASE_SECRET_KEY` | Your Supabase secret key |

   Do not add `PORT`, because Render sets it.
4. **Copy the deploy hook.** In the Render service, open **Settings** and copy the **Deploy Hook** URL. It is a secret, because anyone who has it can start a deployment.
5. **Connect GitHub to Render.** In the GitHub repository, open **Settings > Secrets and variables > Actions** and add:

   | Tab | Name | Value |
   |---|---|---|
   | Secrets | `RENDER_DEPLOY_HOOK_URL` | The deploy hook URL |
   | Variables | `RENDER_URL` | The address of the live website, such as `https://your-service.onrender.com` |

6. Run the pipeline manually. All four jobs should be green.

### Where the secret values are

| Value | Where it is saved |
|---|---|
| Supabase secret key | `.env` on your computer, and the environment variables on Render |
| Render deploy hook | GitHub Actions secrets |

None of them is in the code or in the Docker image. The tests use a fake database, so they need no keys.

### If the pipeline fails

Open the failed run in the **Actions** tab and click the red job to read its log.

| Failed step | What to check |
|---|---|
| Run unit tests, Run integration tests | Run `npm test` on your computer and fix the failing test |
| Check that the image starts | Read the server error in the log |
| Ask Render to deploy the new image | Check the `RENDER_DEPLOY_HOOK_URL` secret, and that the Render service uses the image URL above |
| Check the live API | Read the last response in the log. `disconnected` means that the Supabase settings on Render are wrong or the Supabase project is paused. |

The live website sleeps after 15 minutes without visitors, because it is on Render's free plan. The first visit after that takes about one minute.

## Website (optional)

Start the server and open `http://localhost:5000`. You can:

- See the number of movies for each status.
- Search, filter and sort the list.
- Add, edit and delete movies.

The website only calls the API. If you delete the `public` folder, the API still works.

## Design decisions

- **`/v1` in the URL:** A future version can use `/v2` without breaking apps that use this one.
- **Plural nouns, no actions in URLs:** The URL names the resource (`/movies`) and the HTTP method names the action. For example, `DELETE /movies/:id`, not `/deleteMovie`.
- **PUT replaces the whole movie:** This follows the HTTP standard. Sending the same PUT twice gives the same movie details.
- **UUID for the ID:** UUIDs are hard to guess and do not show how many movies are saved.
- **One response format:** Every response has `success` and `message`, so a client can handle all of them the same way.
- **Rules in both the API and the database:** The API gives clear error messages. The database is a second layer that stops bad data.
- **Separate `app.js` and `server.js`:** The tests can use the app without starting a real server.
- **Validation in its own middleware file:** The controllers stay short, and POST and PUT share the same rules.
- **Private database:** Row Level Security is on with no public policies. Only the server, which has the secret key, can use the table.
- **No login:** Authentication is outside the scope of this project. Anyone who can reach the server can change the list, including the live website, so use sample data only. A login should be the next feature.

## Troubleshooting

| What you see | What to do |
|---|---|
| `node` or `npm` is not recognized | Install Node.js, then reopen VS Code |
| `running scripts is disabled on this system` (Windows) | In the terminal's **+** menu, choose **Command Prompt**, then run the command again |
| `Cannot find module 'express'` | Run `npm install` inside the project folder |
| `EADDRINUSE: address already in use` | Another program uses the port. Stop it, or change `PORT` in `.env`. |
| `SUPABASE_URL and SUPABASE_SECRET_KEY must be set` | Fill in both values in `.env` and save the file |
| `Invalid API key` | Copy the secret key again, without spaces |
| `permission denied for table movies` | Use the key that starts with `sb_secret_`, not the publishable key |
| `Could not find the table 'public.movies'` | Run `database/schema.sql` in the Supabase SQL Editor |
| `fetch failed` | Check your internet and `SUPABASE_URL`. If the Supabase project is paused, open the dashboard and resume it. |
| Changes in `.env` do nothing | Stop the server with Ctrl+C and start it again |
| The website says it could not reach the server | Open it at `http://localhost:5000`, not by opening `index.html` directly |
