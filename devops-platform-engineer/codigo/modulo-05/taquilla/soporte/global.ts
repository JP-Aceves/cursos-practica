// Una sola vez por ejecución de Vitest, antes de todos los ficheros.
// Arranca PostgreSQL 18 y Redis 8 con Testcontainers y deja una base
// «plantilla» con las migraciones aplicadas.
import { execFileSync } from 'node:child_process';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { RedisContainer } from '@testcontainers/redis';
import type { TestProject } from 'vitest/node';

// Le dice a TypeScript qué claves pasa provide() a los tests
declare module 'vitest' {
  export interface ProvidedContext {
    urlDeAdministracion: string;
    urlDeRedis: string;
  }
}

export default async function ({ provide }: TestProject) {
  const [postgres, redis] = await Promise.all([
    new PostgreSqlContainer('postgres:18')
      .withDatabase('plantilla')
      .start(),
    new RedisContainer('redis:8').start(),
  ]);
  const url = postgres.getConnectionUri();

  // Las migraciones, con el mismo script que usa Taquilla fuera de los tests
  execFileSync(process.execPath, ['scripts/migrar.ts'], {
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'pipe',
  });

  provide('urlDeAdministracion', url.replace('/plantilla', '/postgres'));
  provide('urlDeRedis', redis.getConnectionUrl());

  // Lo que devuelve esta función se ejecuta al terminar
  return async () => {
    await Promise.all([postgres.stop(), redis.stop()]);
  };
}
