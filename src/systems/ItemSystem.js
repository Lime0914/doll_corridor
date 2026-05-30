import { Item } from "../entities/Item.js";

export class ItemSystem {
  createReward(item, x, y, options = {}) {
    return new Item(item, x, y, options);
  }

  update(deltaTime, game) {
    for (const item of game.items) {
      item.update(deltaTime, game);
    }
    game.items = game.items.filter((item) => !item.isDead);
  }
}
