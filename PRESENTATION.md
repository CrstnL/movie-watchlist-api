# Presentation and demonstration guide

The demonstration takes about 5 to 7 minutes.

## Before you present

- [ ] Open the Supabase dashboard the day before. Free projects pause after about a week of low activity. If yours is paused, click **Resume project**.
- [ ] Run `npm run dev` and check for `Connected to Supabase`.
- [ ] Open three browser tabs: `http://localhost:5000`, `http://localhost:5000/api-docs`, and the **Table Editor** in Supabase.
- [ ] Import the Postman collection.
- [ ] Close `.env`, so your secret key is not on the screen.

## Script and demonstration

### 1. Introduction

> "Good day. My project is the Movie Watchlist API. People often forget the movies they want to watch. My API keeps them in one list, with a watching status and a rating for each movie. I built it with Node.js, Express and a Supabase PostgreSQL database."

### 2. Architecture

Show the diagram in `README.md`.

> "The client sends an HTTP request to my Express server. The route chooses the right function, the middleware checks the input, and the controller talks to the database. Then the API sends back JSON. The client never touches the database directly."

### 3. CRUD in Postman

Send the requests in the **1. CRUD** folder from top to bottom.

| Request | Point to | Say |
|---|---|---|
| Add a movie | `201 Created` | "POST creates a movie. The database made the ID and the dates." |
| Get all movies | `200 OK` and `count` | "GET returns the whole list." |
| Get one movie | The ID in the URL | "I can also get one movie by its ID." |
| Update a movie | `status` and `rating` | "PUT replaces the movie's details. Now it is Completed with a rating of 4.5." |
| Delete a movie | `200 OK` | "DELETE removes it. If I send this request again, I get 404." |

After **Add a movie**, refresh the Supabase Table Editor to show the new row.

### 4. Errors

Send **400: invalid movie details** and **404: movie does not exist**.

> "The API checks the input before it reaches the database. It lists every wrong field, so the user knows what to fix."

### 5. Documentation and tests

Open Swagger, try one GET request, then run `npm test`.

> "Swagger documents every endpoint and lets developers test them. I also have five automated tests. They use a fake database, so they never change my real data."

### 6. Website

Add a movie, filter by status, then delete the movie.

> "The website is an extra feature. It uses the same API with the Fetch API."

### 7. Closing

> "This project taught me how to design a REST API, connect it to a database, test it and document it. Thank you."

## Questions you may be asked

**What is a REST API?**
A way for programs to talk using HTTP. URLs name the resources, and methods such as GET and POST say what to do with them.

**What is CRUD?**
Create, Read, Update and Delete. In my API these are POST, GET, PUT and DELETE.

**What is middleware?**
A function that runs between the request and the response. Mine checks the movie details and handles errors.

**What is the difference between 400 and 404?**
400 means the request itself is wrong, such as a missing title. 404 means the request is fine, but the movie does not exist.

**What is the difference between PUT and PATCH?**
PUT replaces the whole movie. PATCH changes only the fields that are sent. I used PUT, so the client sends all the details.

**Why do you use `async` and `await`?**
The database is on the internet, so its answer takes time. `await` waits for the answer without stopping other requests.

**Why do the tests use a fake database?**
The tests stay fast, work without the internet, and never change the real data.

**How do you protect the database key?**
It is in `.env`, which Git ignores. Only the server uses it. The website never sees it.

**Is there a login?**
No. It is outside the scope of this project. It would be the next feature to add before putting the API online.

## Submission checklist

| Requirement | Where it is |
|---|---|
| Working codebase | Run `npm run dev` |
| Full CRUD on one resource | `src/routes/movieRoutes.js`, `src/controllers/movieController.js` |
| 3 to 5 tests that pass | `tests/movie.test.js`, run `npm test` |
| OpenAPI/Swagger specification | `src/docs/swagger.js`, shown at `/api-docs` |
| User guide: overview | `README.md`, first section |
| User guide: architecture diagram | `README.md`, System architecture |
| User guide: setup instructions | `README.md`, Setup |
| User guide: design choices | `README.md`, Design decisions |
| Clean, commented code | All files in `src` |

Before you submit:

- [ ] `npm test` shows `5 passed`
- [ ] All five CRUD requests work in Postman
- [ ] The submitted files do not include `.env` or `node_modules`
- [ ] You can explain each file in your own words

### Upload to GitHub

Create an empty repository on GitHub, then run these commands in the project folder. Replace the URL with your own.

```bash
git init
git add .
git status
git commit -m "Add Movie Watchlist API"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/movie-watchlist-api.git
git push -u origin main
```

Check that `.env` is not in the `git status` list before you commit.
