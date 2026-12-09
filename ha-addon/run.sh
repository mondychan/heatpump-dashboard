#!/usr/bin/env bashio
set -e

HA_TOKEN=$(bashio::supervisor.token)
export HA_TOKEN
export HA_URL=$(bashio::config "ha_url")
export POLL_INTERVAL=$(bashio::config "poll_interval")
export PORT=7842

bashio::log.info "Starting Heat Pump Dashboard on port ${PORT}"
exec node /app/backend/src/server.js
