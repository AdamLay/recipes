#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/cddc15cbf830022fcc04d0dcb62cddb49a6d90eb28e512b1c7b3c120efa95c8d/contract';
import endContract from '../../snapshots/cddc15cbf830022fcc04d0dcb62cddb49a6d90eb28e512b1c7b3c120efa95c8d/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ec0323419578f50ad710724e205456adeb4cdfe476c967a7b539f1f0508225ea/contract';
import startContract from '../../snapshots/ec0323419578f50ad710724e205456adeb4cdfe476c967a7b539f1f0508225ea/contract.json' with { type: 'json' };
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
        table: 'BreadPreset',
        columns: [
          col('breadName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('flourGrams', 'float8', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/float8@1' },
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
