#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/9bc75da02454b4ff4a193288ab5dc326f8db707666e26db3a6f340e90014bd81/contract';
import startContract from '../../snapshots/9bc75da02454b4ff4a193288ab5dc326f8db707666e26db3a6f340e90014bd81/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/efcae4effd99cf87d1c56a27dcb98a97f893fd0c8c47c5d73ad1c3f6cfc20f36/contract';
import endContract from '../../snapshots/efcae4effd99cf87d1c56a27dcb98a97f893fd0c8c47c5d73ad1c3f6cfc20f36/contract.json' with { type: 'json' };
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
        table: 'MealPlanPreset',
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
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
