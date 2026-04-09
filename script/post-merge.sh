#!/bin/bash
set -e

npm install

PGPASSWORD=$PGPASSWORD psql -h $PGHOST -p $PGPORT -U $PGUSER -d $PGDATABASE -c "SELECT 1" > /dev/null 2>&1 && \
  echo "Database connected, pushing schema..." && \
  npx drizzle-kit push --force <<< "No" 2>&1 || true
