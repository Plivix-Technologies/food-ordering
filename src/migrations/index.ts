import * as migration_20261231_163953_initial from './20261231_163953_initial';

export const migrations = [
  {
    up: migration_20261231_163953_initial.up,
    down: migration_20261231_163953_initial.down,
    name: '20261231_163953_initial'
  },
];
