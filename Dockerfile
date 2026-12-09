# Stage 1: Build frontend
FROM node:20-alpine AS frontend-build
WORKDIR /app
COPY frontend/package.json ./frontend/
RUN cd frontend && npm install --frozen-lockfile
COPY frontend ./frontend
RUN cd frontend && npm run build

# Stage 2: Production image
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY backend/package.json ./backend/
RUN cd backend && npm install --omit=dev --frozen-lockfile

COPY backend ./backend
COPY --from=frontend-build /app/frontend/dist ./dist

WORKDIR /app/backend

EXPOSE 7842
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:7842/api/health || exit 1

CMD ["node", "src/server.js"]
