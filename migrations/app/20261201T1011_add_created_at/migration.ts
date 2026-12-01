#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/3847070ce0daeff10649e14abb522dbc8cfea36814f14efdb3d447069f894783/contract';
import startContract from '../../snapshots/3847070ce0daeff10649e14abb522dbc8cfea36814f14efdb3d447069f894783/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/39aab3912d2d6c51baaa2ca884f90bd789b5a4e647c38b3276c79b047c79254a/contract';
import endContract from '../../snapshots/39aab3912d2d6c51baaa2ca884f90bd789b5a4e647c38b3276c79b047c79254a/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Recipe',
        column: col('createdAt', 'timestamptz(3)', {
          notNull: true,
          default: fn(sql`now()`),
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
