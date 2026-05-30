import { enemies } from "../data/enemies.js";
import { Enemy } from "../entities/Enemy.js";
import { randomBetween, pick } from "../utils/random.js";

export class EnemySystem {
  createEnemy(enemyData, game) {
    const bounds = game.roomBounds;
    let x = randomBetween(bounds.left + 60, bounds.right - 60);
    let y = randomBetween(bounds.top + 60, bounds.bottom - 60);

    if (Math.hypot(x - game.player.x, y - game.player.y) < 180) {
      x = bounds.left + 80 + Math.random() * (bounds.right - bounds.left - 160);
      y = bounds.top + 80;
    }

    return new Enemy(enemyData, x, y);
  }

  createButtonBug(game) {
    const bugData = enemies.find((enemy) => enemy.id === "button_bug");
    return this.createEnemy(bugData, game);
  }

  createRoomEnemies(game, roomIndex, countOverride = null) {
    const count = countOverride ?? Math.min(3 + Math.ceil(roomIndex / 2), 6);
    const result = [];
    const floor = game.currentFloor || 1;
    if (game.currentFloor === 2) {
      const pool =
        game.roomSystem.currentRoom?.type === "elite"
          ? ["auto_sewing_turret", "needle_rat_doll", "thread_spool_doll", "rusty_scissor_doll"]
          : ["needle_rat_doll", "needle_rat_doll", "thread_spool_doll", "rusty_scissor_doll", "sewing_turret"];
      for (let index = 0; index < count; index += 1) {
        const id = pick(pool);
        result.push(this.createEnemy(enemies.find((enemy) => enemy.id === id), game));
      }
      return result;
    }

    for (let index = 0; index < count; index += 1) {
      const floorPool = enemies.filter((enemy) => (enemy.minFloor || 1) <= floor);
      const available = floorPool.slice(0, Math.min(floorPool.length, 2 + Math.ceil(roomIndex / 2)));
      result.push(this.createEnemy(pick(available), game));
    }
    return result;
  }
}
