import * as migration_20261231_163953_initial from './20261231_163953_initial';
import * as migration_20261231_165020_english_headline from './20261231_165020_english_headline';
import * as migration_20261231_170549_home_promo from './20261231_170549_home_promo';
import * as migration_20261231_173153_orders from './20261231_173153_orders';
import * as migration_20261231_174203_order_desk from './20261231_174203_order_desk';
import * as migration_20261231_185318_show_on_home from './20261231_185318_show_on_home';

export const migrations = [
  {
    up: migration_20261231_163953_initial.up,
    down: migration_20261231_163953_initial.down,
    name: '20261231_163953_initial',
  },
  {
    up: migration_20261231_165020_english_headline.up,
    down: migration_20261231_165020_english_headline.down,
    name: '20261231_165020_english_headline',
  },
  {
    up: migration_20261231_170549_home_promo.up,
    down: migration_20261231_170549_home_promo.down,
    name: '20261231_170549_home_promo',
  },
  {
    up: migration_20261231_173153_orders.up,
    down: migration_20261231_173153_orders.down,
    name: '20261231_173153_orders',
  },
  {
    up: migration_20261231_174203_order_desk.up,
    down: migration_20261231_174203_order_desk.down,
    name: '20261231_174203_order_desk',
  },
  {
    up: migration_20261231_185318_show_on_home.up,
    down: migration_20261231_185318_show_on_home.down,
    name: '20261231_185318_show_on_home'
  },
];
