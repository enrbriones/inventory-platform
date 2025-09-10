import pg from 'pg';

const { Pool } = pg;


const connectionString = process.env.POSTGRES_URL || 'postgres://inventory:inventory@localhost:5432/inventory';
const pool = new Pool({
  connectionString,
  max: 10,
  idleTimeoutMillis: 10000,
});

export function query(text, params) {
  return pool.query(text, params);
}

export function getClient() {
  return pool.connect();
}

export default { query, getClient };
