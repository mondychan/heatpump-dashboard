ARG BUILD_FROM=ghcr.io/hassio-addons/base:latest
FROM $BUILD_FROM as frontend-build
RUN apk add --no-cache nodejs npm
WORKDIR /app
COPY frontend/package.json ./frontend/
RUN cd frontend && npm install --frozen-lockfile
COPY frontend ./frontend
RUN cd frontend && npm run build

FROM $BUILD_FROM
RUN apk add --no-cache nodejs npm

WORKDIR /app
COPY backend/package.json ./backend/
RUN cd backend && npm install --omit=dev --frozen-lockfile
COPY backend ./backend
COPY --from=frontend-build /app/frontend/dist ./dist
COPY ha-addon/run.sh /run.sh
RUN chmod +x /run.sh

EXPOSE 7842
CMD ["/run.sh"]
