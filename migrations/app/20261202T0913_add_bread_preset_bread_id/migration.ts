#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/aa5fe96d6342fee7e7d9c570ec2e705f8fda32873848458ddefc2c28111765f6/contract';
import endContract from '../../snapshots/aa5fe96d6342fee7e7d9c570ec2e705f8fda32873848458ddefc2c28111765f6/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/cddc15cbf830022fcc04d0dcb62cddb49a6d90eb28e512b1c7b3c120efa95c8d/contract';
import startContract from '../../snapshots/cddc15cbf830022fcc04d0dcb62cddb49a6d90eb28e512b1c7b3c120efa95c8d/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'BreadPreset',
        column: col('breadId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
