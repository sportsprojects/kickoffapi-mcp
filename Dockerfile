FROM node:22-alpine
WORKDIR /app
COPY package.json bin.js index.js ./
ENTRYPOINT ["node", "bin.js"]
