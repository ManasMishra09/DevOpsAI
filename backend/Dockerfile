
# Use Node.js 22 Alpine
FROM node:22-alpine

WORKDIR /app

# Update Alpine packages to receive security fixes
RUN apk upgrade --no-cache

# Copy dependency definitions
COPY package.json package-lock.json ./

# Install production dependencies
RUN npm ci --omit=dev

# Copy backend source code
COPY src ./src

# Remove npm and npx because they are not needed at runtime
RUN rm -rf /usr/local/lib/node_modules/npm \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx

# Production configuration
ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

# Run as a non-root user
USER node

# Start the backend directly with Node.js
CMD ["node", "src/server.js"]
