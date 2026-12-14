
# Use Node.js 22 Alpine
FROM node:22-alpine

WORKDIR /app

# Copy dependency definitions
COPY package.json package-lock.json ./

# Install production dependencies only
RUN npm ci --omit=dev

# Copy backend source code
COPY src ./src

# Production configuration
ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

# Run as a non-root user
USER node

CMD ["npm", "start"]
