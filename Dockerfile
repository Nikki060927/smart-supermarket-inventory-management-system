# Multi-stage Dockerfile for Smart Stationery Inventory Management System
# Builds the React frontend and Core Java 21 backend into a minimal production image

# ========================================================
# Stage 1: Build React Frontend
# ========================================================
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# ========================================================
# Stage 2: Compile Core Java Backend
# ========================================================
FROM eclipse-temurin:21-jdk-alpine AS backend-builder
WORKDIR /app/backend

COPY backend/lib/ ./lib/
COPY backend/src/ ./src/

RUN mkdir -p bin && \
    javac -cp "lib/mysql-connector-j.jar:src" -d "bin" \
    src/model/*.java src/util/*.java src/dao/*.java src/service/*.java src/server/*.java src/*.java

# ========================================================
# Stage 3: Minimal Production Runtime
# ========================================================
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Copy compiled backend and libraries
COPY --from=backend-builder /app/backend/bin ./backend/bin
COPY --from=backend-builder /app/backend/lib ./backend/lib
COPY backend/db.properties ./backend/db.properties

# Copy schema for initial seed
COPY database/schema.sql ./database/schema.sql

# Copy built frontend assets for native static serving
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Expose unified port 8080 (serves both React SPA and REST API)
EXPOSE 8080

WORKDIR /app/backend
ENTRYPOINT ["java", "-cp", "bin:lib/mysql-connector-j.jar", "Main"]
