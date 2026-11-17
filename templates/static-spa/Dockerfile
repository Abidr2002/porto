# Stage 1: Build frontend (React / Vite / Vue / Astro static)
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve static files via Nginx Alpine (~5-10 MB RAM)
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
# Ubah /app/dist ke /app/build jika pakai Create React App
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

