FROM node:22-alpine
WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .
# Jika perlu build step (misal Next.js / TypeScript):
# RUN npm run build

EXPOSE 3000
CMD ["npm", "start"]

