import * as migration_20261231_163953_initial from './20261231_163953_initial';
import * as migration_20261231_165020_english_headline from './20261231_165020_english_headline';

export const migrations = [
  {
    up: migration_20261231_163953_initial.up,
    down: migration_20261231_163953_initial.down,
    name: '20261231_163953_initial',
  },
  {
    up: migration_20261231_165020_english_headline.up,
    down: migration_20261231_165020_english_headline.down,
    name: '20261231_165020_english_headline'
  },
];
