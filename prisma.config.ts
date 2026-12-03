import { defineConfig } from 'prisma/config';
import { createDatabaseUrl } from './src/db/database-url';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  // La generación del cliente también se puede hacer sin conexión ni .env.
  ...(process.env.PGDATABASE && process.env.PGPASSWORD
    ? { datasource: { url: createDatabaseUrl() } }
    : {})
});
