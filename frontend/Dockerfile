FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files first for caching (works on both Linux and Windows Docker)
COPY package.json package-lock.json ./

# Install exactly the dependencies recorded in package-lock.json
RUN npm ci

# Copy application code
COPY . .

# Build the application
RUN npm run build

# Production stage with smaller base image
FROM node:22-alpine

WORKDIR /app

# Copy built assets and node_modules from builder (including start-dev.mjs and vite)
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/vite.config.ts ./
COPY --from=builder /app/tsconfig.json ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/start-dev.mjs ./

# Expose the frontend port
EXPOSE 3000

# Start the frontend (development mode, compatible with both platforms)
# Use npm run dev which will use the locally installed vite
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "3000"]
