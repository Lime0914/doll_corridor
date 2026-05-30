import { items } from "../data/items.js";
import { weapons } from "../data/weapons.js";
import { Coin } from "../entities/Coin.js";
import { pick, randomBetween, randomInt } from "../utils/random.js";

export class DropSystem {
  isAvailableForFloor(entry, game) {
    return (entry.minFloor || 1) <= (game?.currentFloor || 1);
  }

  getRandomItem(game) {
    return pick(items.filter((item) => !item.encounterOnly && !item.bossOnly && this.isAvailableForFloor(item, game)));
  }

  getRandomBossItem() {
    return pick(items.filter((item) => item.bossOnly));
  }

  getRandomWeapon(player, game) {
    const availableWeapons = weapons.filter((weapon) => this.isAvailableForFloor(weapon, game));
    const candidates = availableWeapons.filter((weapon) => !player.hasWeapon(weapon.id));
    return pick(candidates.length > 0 ? candidates : availableWeapons);
  }

  createWeaponReward(weapon) {
    return {
      id: `weapon_${weapon.id}`,
      name: weapon.name,
      type: "weapon",
      description: `${weapon.skill.name} 사용 가능 무기`,
      apply(player, game) {
        const result = player.equipWeapon(weapon);
        game.message = `${weapon.name}: ${result}`;
      }
    };
  }

  createHealReward(amount = 2) {
    return {
      id: "thread_patch",
      name: "예비 솜",
      type: "heal",
      description: `체력 ${amount} 회복`,
      apply(player) {
        player.hp = Math.min(player.maxHp, player.hp + amount);
      }
    };
  }

  createCoinDrop(x, y, value = 1) {
    return new Coin(x + randomBetween(-16, 16), y + randomBetween(-16, 16), value);
  }

  spawnEnemyDrops(enemy, game) {
    if (enemy.id === "raised_actor") return;

    if (enemy.id === "button_bug") {
      const count = randomInt(1, 2);
      for (let index = 0; index < count; index += 1) {
        game.drops.push(this.createCoinDrop(enemy.x, enemy.y, 1));
      }
      return;
    }

    if (enemy.dropTable === "boss_summon") {
      if (Math.random() < 0.35) {
        game.items.push(
          game.itemSystem.createReward(this.createHealReward(1), enemy.x + randomBetween(-24, 24), enemy.y + randomBetween(-24, 24), {
            roomReward: false
          })
        );
      }
      return;
    }

    const coinChance = enemy.behavior === "laser" || enemy.behavior === "explode_on_death" ? 0.82 : 0.65;
    if (Math.random() < coinChance) {
      const count = randomInt(1, enemy.maxHp >= 35 ? 3 : 2);
      for (let index = 0; index < count; index += 1) {
        game.drops.push(this.createCoinDrop(enemy.x, enemy.y, Math.random() < 0.22 ? 2 : 1));
      }
    }

    const itemChance = enemy.maxHp >= 40 ? 0.08 : 0.05;
    if (Math.random() < itemChance) {
      const item = this.getRandomItem(game);
      game.items.push(game.itemSystem.createReward(item, enemy.x + randomBetween(-28, 28), enemy.y + randomBetween(-28, 28), {
        roomReward: false
      }));
    }

    const healChance = game.player.hp < game.player.maxHp ? 0.12 : 0.04;
    if (Math.random() < healChance) {
      game.items.push(
        game.itemSystem.createReward(this.createHealReward(1), enemy.x + randomBetween(-30, 30), enemy.y + randomBetween(-30, 30), {
          roomReward: false
        })
      );
    }
  }

  createShopStock(game) {
    return [
      { entry: this.getRandomItem(game), price: randomInt(5, 8) },
      { entry: this.createWeaponReward(this.getRandomWeapon(game.player, game)), price: randomInt(9, 12) },
      { entry: this.createHealReward(2), price: 4 }
    ];
  }

  update(deltaTime, game) {
    for (const drop of game.drops) {
      drop.update(deltaTime, game);
    }
    game.drops = game.drops.filter((drop) => !drop.isDead);
  }
}
