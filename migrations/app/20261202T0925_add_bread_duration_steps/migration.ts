#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/a9a458cbc855e86a8b67d39d68c9541419dd87020e736d5ee92a47abf058ad54/contract';
import endContract from '../../snapshots/a9a458cbc855e86a8b67d39d68c9541419dd87020e736d5ee92a47abf058ad54/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/aa5fe96d6342fee7e7d9c570ec2e705f8fda32873848458ddefc2c28111765f6/contract';
import startContract from '../../snapshots/aa5fe96d6342fee7e7d9c570ec2e705f8fda32873848458ddefc2c28111765f6/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'BreadRecipe',
        column: col('duration', 'text', {
          notNull: true,
          default: lit(''),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'BreadRecipe',
        column: col('steps', 'text', {
          notNull: true,
          default: lit(''),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
