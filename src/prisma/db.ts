import 'dotenv/config';
import postgres, { type PostgresClient } from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export const contract = contractFromJson<Contract>(contractJson);

let client: PostgresClient<Contract> | null = null;

// Lazy so a missing DATABASE_URL fails at first use (runtime), not at import
// time, where it would break `astro build` and `astro check` with no DB around.
export function getDb(): PostgresClient<Contract> {
  if (!client) {
    const url = process.env['DATABASE_URL'];
    if (!url) {
      throw new Error('DATABASE_URL is not set. Copy .env.example to .env and set it (see README).');
    }
    client = postgres({ contract, url });
  }
  return client;
}
