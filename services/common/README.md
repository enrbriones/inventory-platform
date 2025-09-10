# common

Librería compartida para conexión a Postgres y migraciones SQL.

- `db.js`: Pool de conexión y helpers
- `migrate.js`: Runner de migraciones (ejecuta todos los .sql en orden)
- `migrations/`: Archivos SQL ordenados

Uso:

```bash
npm run migrate
```

Desde cualquier servicio que tenga acceso a este directorio.
