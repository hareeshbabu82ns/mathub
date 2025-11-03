##################
# Server BUILDER #
##################

FROM node:22 AS builder

WORKDIR /usr/src/app

# Copy package files
COPY server/package*.json ./

# Install dependencies
RUN npm ci

# Copy server source
COPY server/ .

# Generate Prisma client and build
RUN npm run prisma:generate
RUN npm run build

##############
# UI BUILDER #
##############

FROM node:22 AS ui-builder
WORKDIR /usr/src/app

# Copy package files
COPY client/package*.json ./

# Install dependencies
RUN npm ci

# Copy client source
COPY client/ .

# Build client
RUN npm run build

#########
# FINAL #
#########

FROM node:22-alpine

ENV APP_HOME=/home/app
ENV APP_SERVER=/home/app/server
ENV APP_WEB=/home/app/client/dist
ENV DATA_DIR=/data

# Install OpenSSL for Prisma
RUN apk add --no-cache openssl

# Create data directory for SQLite database
RUN mkdir -p $DATA_DIR

EXPOSE 4000

# Create the app user (Alpine)
RUN addgroup -S app \
  && adduser -S app -G app

WORKDIR $APP_HOME

# Copy built server from builder stage
COPY --chown=app:app --from=builder /usr/src/app/dist $APP_SERVER/dist
COPY --chown=app:app --from=builder /usr/src/app/node_modules $APP_SERVER/node_modules
COPY --chown=app:app --from=builder /usr/src/app/package*.json $APP_SERVER/
COPY --chown=app:app --from=builder /usr/src/app/prisma $APP_SERVER/prisma

# Copy built client from ui-builder stage
COPY --chown=app:app --from=ui-builder /usr/src/app/dist $APP_WEB

# Change to the app user
USER app

# Set working directory to server
WORKDIR $APP_SERVER

# Set environment variable for production
ENV NODE_ENV=production
ENV DATABASE_URL="file:${DATA_DIR}/mathub.db"

# Run database migrations and start server
CMD ["sh", "-c", "npm run prisma:migrate && npm start"]