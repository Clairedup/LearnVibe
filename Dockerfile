FROM node:18-alpine

WORKDIR /usr/src/app

# Install deps
COPY package*.json ./
RUN apk add --no-cache python3 make g++ && npm ci --production

# Copy source
COPY . .

ENV NODE_ENV=production

EXPOSE 3000
CMD [ "node", "index.js" ]
