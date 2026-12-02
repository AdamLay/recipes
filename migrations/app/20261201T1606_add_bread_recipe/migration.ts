#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/39aab3912d2d6c51baaa2ca884f90bd789b5a4e647c38b3276c79b047c79254a/contract';
import startContract from '../../snapshots/39aab3912d2d6c51baaa2ca884f90bd789b5a4e647c38b3276c79b047c79254a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ec0323419578f50ad710724e205456adeb4cdfe476c967a7b539f1f0508225ea/contract';
import endContract from '../../snapshots/ec0323419578f50ad710724e205456adeb4cdfe476c967a7b539f1f0508225ea/contract.json' with { type: 'json' };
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
        table: 'BreadRecipe',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('ingredients', 'jsonb', {
            notNull: true,
            default: lit([]),
            codecRef: { codecId: 'pg/jsonb@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
