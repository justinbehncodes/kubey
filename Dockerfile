# =============================================================================
# Stage 1: Build Frontend (runs on native build platform)
# =============================================================================
FROM --platform=$BUILDPLATFORM node:20 AS frontend-builder

WORKDIR /app/web

# Install dependencies
# Note: package-lock.json may not have linux-x64 optional deps, so we install them explicitly
COPY web/package.json web/package-lock.json ./
RUN npm ci && \
    npm install @rollup/rollup-linux-x64-gnu @tailwindcss/oxide-linux-x64-gnu lightningcss-linux-x64-gnu --save-optional

# Copy source and build (output is static files - architecture independent)
COPY web/ ./
RUN npm run build

# =============================================================================
# Stage 2: Build Backend (cross-compile for target platform)
# =============================================================================
FROM --platform=$BUILDPLATFORM golang:1.24-alpine AS backend-builder

# Target architecture passed by buildx
ARG TARGETARCH

WORKDIR /app

# Download Go dependencies
COPY api/go.mod api/go.sum ./
RUN go mod download

# Copy source and cross-compile for target architecture
COPY api/ ./
RUN CGO_ENABLED=0 GOOS=linux GOARCH=${TARGETARCH} go build -ldflags="-w -s" -o kubey-server ./cmd/api/main.go

# =============================================================================
# Stage 3: Runtime (target platform)
# =============================================================================
FROM alpine:3.19

# Install runtime dependencies
RUN apk add --no-cache ca-certificates tzdata

# Create non-root user
RUN addgroup -g 1000 kubey && \
    adduser -u 1000 -G kubey -s /bin/sh -D kubey

WORKDIR /app

# Copy built artifacts
COPY --from=backend-builder /app/kubey-server .
COPY --from=frontend-builder /app/web/dist ./static

# Create data directory for SQLite
RUN mkdir -p /data && chown -R kubey:kubey /data

# Set ownership
RUN chown -R kubey:kubey /app

USER kubey

# Environment variables with defaults
ENV ENVIRONMENT=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    AUTH_MODE=single \
    DATABASE_PATH=/data/kubey.db \
    STATIC_PATH=/app/static \
    LICENSE_KEY=""

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:${PORT}/health || exit 1

EXPOSE 8080

# Volume for persistent data (SQLite database)
VOLUME ["/data"]

ENTRYPOINT ["./kubey-server"]
