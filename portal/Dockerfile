FROM node:22-alpine AS client-builder

WORKDIR /client

COPY client/package.json client/package-lock.json* ./
RUN npm install

COPY client/ ./
RUN npm run build

FROM node:22-alpine

WORKDIR /app

COPY package.json server.js projects.json profile.json ./
COPY lib ./lib
COPY public/styles.css ./public/styles.css
COPY --from=client-builder /dist ./dist

EXPOSE 3000

CMD ["node", "server.js"]
