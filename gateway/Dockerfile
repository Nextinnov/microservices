# syntax=docker/dockerfile:1
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Install dependencies first (leverage Docker layer caching)
COPY package*.json ./
RUN npm ci || npm install

# Copy the rest of the source
COPY . .

# Set default port env (can be overridden at runtime)
ENV PORT=5010
EXPOSE 5010

# Start the gateway
CMD ["npm", "start"]
