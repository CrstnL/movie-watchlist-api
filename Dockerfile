# Dockerfile
# Instructions for packing the API into a Docker image.
# The same image is tested, saved and deployed.

FROM node:24-alpine

WORKDIR /app

# Copy the package files first. Docker can then reuse the installed
# packages when only the source code has changed.
COPY package.json package-lock.json ./

# Install only the packages that the API needs to run, not Jest or nodemon.
RUN npm ci --omit=dev

COPY src ./src
COPY public ./public

# The pipeline passes the Git commit here. The health check shows it.
ARG APP_VERSION=local
ENV APP_VERSION=$APP_VERSION

# Run as a normal user, not as the administrator (root).
USER node

EXPOSE 5000

CMD ["node", "src/server.js"]
