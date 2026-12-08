import 'reflect-metadata';

import { config } from 'dotenv';
import { join } from 'node:path';
import { DataSource } from 'typeorm';

config({ path: join(process.cwd(), '.env') });

const databaseName = process.env.MIGRATION_TARGET_DB?.trim();

if (!databaseName) {
  throw new Error('MIGRATION_TARGET_DB doit etre defini pour les migrations');
}

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD,
  database: databaseName,
  schema: process.env.DB_SCHEMA ?? 'public',
  synchronize: false,
  migrationsRun: false,
  entities: [join(__dirname, '**/*.entity.{ts,js}')],
  migrations: [join(__dirname, 'migrations/*.{ts,js}')],
});

export default AppDataSource;
