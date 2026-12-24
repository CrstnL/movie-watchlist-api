# CI/CD demonstration guide

This demonstration shows a small change going live automatically. It takes about 10 minutes.

## Before the demo

- [ ] Finish **Set up the deployment** in `README.md`. The last run on `main` must have four green jobs.
- [ ] Check that your Supabase project is not paused.
- [ ] Open the live website a few minutes early. It sleeps after 15 minutes without visitors, and waking it takes about one minute.
- [ ] Open three browser tabs: the live website, the repository, and its **Actions** tab.

## Part 1: Explain the pipeline

> "When I push code to GitHub, GitHub Actions runs my tests, builds a Docker image, and publishes it. Then it deploys the image to Render and checks that the live API is healthy. If a test fails, nothing is deployed."

## Part 2: Deploy a small change

1. Show the live website. Point to the heading **Dashboard**.
2. On GitHub, open `public/index.html` and click the pencil icon to edit it.
3. Find `<h1>Dashboard</h1>` and change it to:

   ```html
   <h1>My Movie Dashboard</h1>
   ```

4. Click **Commit changes**, choose **Commit directly to the main branch**, and confirm.
5. Open the **Actions** tab and click the newest run. The jobs start one after another.

While you wait, explain each job:

| Job | Say |
|---|---|
| Run tests | "It runs my unit and integration tests. If one fails, the pipeline stops." |
| Build Docker image | "It builds the image, starts it to prove that it works, and saves it as the artifact." |
| Publish Docker image | "This runs only on main. It uploads the same image to GitHub's registry." |
| Deploy to Render | "It tells Render to use the new image. Then it calls the health check until the new version answers." |

6. When all jobs are green, refresh the live website. The heading is now **My Movie Dashboard**.
7. Open `/api/v1/health` on the live website. The `version` is the same as the commit ID on GitHub.

> "I did not deploy anything by hand. The pipeline did it after my tests passed."

## Part 3: Show that a failing test stops the pipeline

1. On GitHub, open `tests/integration/movie.test.js` and click the pencil icon.
2. In the first test, change `toBe(201)` to `toBe(999)`.
3. Click **Commit changes**, choose **Create a new branch**, and name it `feature/failing-test`. Click **Propose changes**. You do not need to create a pull request.
4. In the **Actions** tab, the new run turns red at **Run tests**. The other jobs are skipped.

> "The code is broken, so the pipeline stopped. The live website is not affected."

Afterwards, delete the `feature/failing-test` branch on GitHub.

## Questions you may be asked

**What is the difference between CI and CD?**
CI (Continuous Integration) tests and builds every change. CD (Continuous Deployment) releases the change automatically after it passes.

**What is the artifact?**
The Docker image. It contains my code, Node.js and the packages that the API needs.

**What is the gate?**
The rule that decides what can be deployed. In my pipeline, only the `main` branch is deployed, and only after the tests and build pass.

**What is the difference between a unit test and an integration test?**
A unit test checks one function by itself, such as the validation. An integration test sends a request through the whole app and checks the response.

**Why do you check the commit ID after deploying?**
The old version may still answer while the new one is starting. The commit ID proves that the new version is live.

**Where are your secret keys?**
The Supabase key is in Render's environment variables. The deploy hook is in GitHub Actions secrets. They are not in the code or in the Docker image.

**What happens if the new version does not work?**
The health check fails and the pipeline turns red, so I know at once. I can revert the commit, and the pipeline deploys the working version again.
