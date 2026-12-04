#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/9bc75da02454b4ff4a193288ab5dc326f8db707666e26db3a6f340e90014bd81/contract';
import endContract from '../../snapshots/9bc75da02454b4ff4a193288ab5dc326f8db707666e26db3a6f340e90014bd81/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/b84aa491763c5668c78d77ef5818bbe70f7854c1aa7a23ae7bc58dd58929e01b/contract';
import startContract from '../../snapshots/b84aa491763c5668c78d77ef5818bbe70f7854c1aa7a23ae7bc58dd58929e01b/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'MealPlan',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('entries', 'jsonb', {
            notNull: true,
            default: lit([]),
            codecRef: { codecId: 'pg/jsonb@1' },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('weekStart', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MealPlan',
        constraint: 'MealPlan_weekStart_key',
        columns: ['weekStart'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
