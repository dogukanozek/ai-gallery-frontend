# Stage 1: Base dependencies
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Stage 2: Development server (HMR)
FROM deps AS dev
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# Stage 3: Production build
FROM deps AS build
ARG VITE_API_BASE_URL=http://localhost:8000
ARG VITE_API_TIMEOUT_MS=15000
ARG VITE_UPLOAD_TIMEOUT_MS=120000
ARG VITE_UPLOAD_CONCURRENCY=3
ARG VITE_HASH_CHECK_BATCH_SIZE=200

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_API_TIMEOUT_MS=$VITE_API_TIMEOUT_MS \
    VITE_UPLOAD_TIMEOUT_MS=$VITE_UPLOAD_TIMEOUT_MS \
    VITE_UPLOAD_CONCURRENCY=$VITE_UPLOAD_CONCURRENCY \
    VITE_HASH_CHECK_BATCH_SIZE=$VITE_HASH_CHECK_BATCH_SIZE

COPY . .
RUN npm run build

# Stage 4: Production Nginx image
FROM nginx:alpine AS prod
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
