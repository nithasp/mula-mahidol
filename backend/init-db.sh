#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE DATABASE mula_test;
    GRANT ALL PRIVILEGES ON DATABASE mula_test TO $POSTGRES_USER;
EOSQL
