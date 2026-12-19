#!/bin/sh
set -eu

if [ -z "${FI360_APP_USER:-}" ] || [ -z "${FI360_APP_PASSWORD:-}" ]; then
  echo "FI360 app user and password environment variables are required." >&2
  exit 1
fi

psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  --set=app_user="$FI360_APP_USER" \
  --set=app_password="$FI360_APP_PASSWORD" \
  --set=app_db="$POSTGRES_DB" <<'SQL'
CREATE ROLE :"app_user"
  LOGIN
  NOSUPERUSER
  NOCREATEDB
  NOCREATEROLE
  PASSWORD :'app_password';

GRANT ALL PRIVILEGES ON DATABASE :"app_db" TO :"app_user";
SQL

psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<SQL
GRANT USAGE, CREATE ON SCHEMA public TO "$FI360_APP_USER";
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO "$FI360_APP_USER";
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO "$FI360_APP_USER";
SQL
