#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/298df8ef9ee9ed614c82ae1bbccb8f8b6dab3ad624c9a178b23ba53f8de4920b/contract';
import endContract from '../../snapshots/298df8ef9ee9ed614c82ae1bbccb8f8b6dab3ad624c9a178b23ba53f8de4920b/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/efcae4effd99cf87d1c56a27dcb98a97f893fd0c8c47c5d73ad1c3f6cfc20f36/contract';
import startContract from '../../snapshots/efcae4effd99cf87d1c56a27dcb98a97f893fd0c8c47c5d73ad1c3f6cfc20f36/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Recipe',
        column: col('difficulty', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
