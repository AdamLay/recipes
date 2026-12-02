#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/a9a458cbc855e86a8b67d39d68c9541419dd87020e736d5ee92a47abf058ad54/contract';
import startContract from '../../snapshots/a9a458cbc855e86a8b67d39d68c9541419dd87020e736d5ee92a47abf058ad54/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/b84aa491763c5668c78d77ef5818bbe70f7854c1aa7a23ae7bc58dd58929e01b/contract';
import endContract from '../../snapshots/b84aa491763c5668c78d77ef5818bbe70f7854c1aa7a23ae7bc58dd58929e01b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Recipe',
        column: col('labels', 'jsonb', {
          notNull: true,
          default: lit([]),
          codecRef: { codecId: 'pg/jsonb@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
