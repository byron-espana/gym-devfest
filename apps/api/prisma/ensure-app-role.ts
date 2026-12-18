import 'dotenv/config';
import pg from 'pg';

/**
 * Crea (o actualiza la contraseña de) mensualia_app, el rol sin privilegios con el que corre la API.
 * Se usa en Cloud SQL, antes de las migraciones: ahí los usuarios creados desde la consola heredan
 * cloudsqlsuperuser, así que este rol se crea por SQL, sin privilegios extra, y Postgres le aplica RLS.
 * En local lo crea infra/postgres/init. Corre con el rol dueño (MIGRATION_DATABASE_URL).
 */
const password = process.env.APP_DB_PASSWORD;
if (!password || password.length < 24) {
  throw new Error('Falta APP_DB_PASSWORD (24+ caracteres)');
}

const client = new pg.Client({ connectionString: process.env.MIGRATION_DATABASE_URL });
await client.connect();
try {
  const { rowCount } = await client.query("SELECT 1 FROM pg_roles WHERE rolname = 'mensualia_app'");
  // Los atributos se fijan al crear. Al actualizar solo se cambia la contraseña: en Cloud SQL,
  // quien no es superusuario no puede tocar atributos como SUPERUSER, ni para negarlos.
  const statement = rowCount
    ? 'ALTER ROLE mensualia_app WITH PASSWORD %L'
    : 'CREATE ROLE mensualia_app WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD %L';
  // Las sentencias de roles no aceptan parámetros: format(%L) escapa la contraseña en el servidor.
  const { rows } = await client.query<{ sql: string }>('SELECT format($1::text, $2::text) AS sql', [
    statement,
    password,
  ]);
  await client.query(rows[0].sql);
  console.log(`Rol mensualia_app: ${rowCount ? 'contraseña actualizada' : 'creado'}`);
} finally {
  await client.end();
}
