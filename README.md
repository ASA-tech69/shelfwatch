# ShelfWatch
ESOF401 final assignment - Abdulkarim Alsadek (20232022005)

A small library book loan API, packaged with Docker, built and tested by GitHub Actions,
monitored with Prometheus and Grafana, with logs in Loki.

## Run
    cp .env.example .env
    docker compose up -d --build
    node scripts/traffic.js 180

| Service | Address |
|---|---|
| API | http://localhost:3000/health |
| Prometheus | http://localhost:9090 |
| Grafana (user: admin, password from .env) | http://localhost:3001 |

## Test (Node 22)
    npm ci
    npm test

## Stop
    docker compose down
