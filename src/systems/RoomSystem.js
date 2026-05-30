import { floors } from "../data/floors.js";
import { Boss } from "../entities/Boss.js";
import { EncounterEnemy } from "../entities/EncounterEnemy.js";

const roomTypeLabels = {
  normal: "일반방",
  ambush: "기습방",
  elite: "정예방",
  miniboss: "중간보스방",
  reward: "보상방",
  weapon: "무기방",
  shop: "상점방",
  encounter: "만남방",
  rest: "회복방",
  boss: "보스방"
};

export class RoomSystem {
  constructor(game) {
    this.game = game;
    this.roomIndex = 0;
    this.currentRoom = null;
    this.rewardCollected = false;
  }

  enterRoom(index) {
    this.roomIndex = index;
    const room = this.getCurrentRooms()[index];
    this.currentRoom = {
      ...room,
      cleared: false
    };
    this.rewardCollected = false;

    const game = this.game;
    game.projectiles = [];
    game.enemyProjectiles = [];
    game.drops = [];
    game.areaEffects = [];
    game.attackEffects = [];
    game.spotlights = [];
    game.threadZones = [];
    game.needleTraps = [];
    game.items = [];
    game.npcs = [];
    game.activeDialogue = null;
    game.activeUpgradeDialog = null;
    game.inventoryOpen = false;
    game.enemies = [];
    game.player.x = (game.roomBounds.left + game.roomBounds.right) / 2;
    game.player.y = game.roomBounds.bottom - 90;

    if (room.mechanic) {
      this.seedRoomMechanics(room);
    }

    if (room.type === "normal" || room.type === "ambush" || room.type === "elite") {
      const enemyCount = room.type === "ambush" ? 7 : room.type === "elite" ? 4 : null;
      game.enemies = game.enemySystem.createRoomEnemies(game, index + 1, enemyCount);
      if (room.type === "elite") {
        for (const enemy of game.enemies) {
          enemy.maxHp *= 1.25;
          enemy.hp = enemy.maxHp;
          enemy.damage += 0.5;
        }
      }
      game.message =
        room.type === "elite"
          ? "강화된 인형들이 무대 중앙에 선다."
          : room.type === "ambush"
            ? "커튼 뒤에서 인형들이 쏟아진다."
            : game.currentFloor === 2
              ? "공방의 수선된 인형들이 움직이기 시작했다."
              : "회랑의 인형들이 움직이기 시작했다.";
    }

    if (room.type === "reward") {
      const reward = game.dropSystem.getRandomItem(game);
      game.items.push(game.itemSystem.createReward(reward, game.width / 2, game.height / 2));
      game.message = "소품실 중앙에서 빛나는 물건이 기다린다.";
    }

    if (room.type === "weapon") {
      const weapon = game.dropSystem.getRandomWeapon(game.player, game);
      const reward = game.dropSystem.createWeaponReward(weapon);
      game.items.push(game.itemSystem.createReward(reward, game.width / 2, game.height / 2));
      game.message = "무기 보관실에 낯선 도구가 놓여 있다.";
    }

    if (room.type === "shop") {
      const stock = game.dropSystem.createShopStock(game);
      const spacing = 150;
      const startX = game.width / 2 - spacing;
      for (let index = 0; index < stock.length; index += 1) {
        game.items.push(
          game.itemSystem.createReward(stock[index].entry, startX + index * spacing, game.height / 2, {
            price: stock[index].price,
            roomReward: false
          })
        );
      }
      game.npcs.push(game.npcSystem.createGambleMachine(game));
      game.npcs.push(game.npcSystem.createBlacksmith(game));
      this.currentRoom.cleared = true;
      game.message = "단추 상점이다. 물건을 사고, 무기를 고칠 수 있다.";
    }

    if (room.type === "encounter") {
      game.npcs.push(game.npcSystem.createEncounterNpc(game));
      game.message = "회랑의 실이 잠시 느슨해졌다. 낯선 인형이 기다린다.";
    }

    if (room.type === "rest") {
      const reward = game.dropSystem.createHealReward(2);
      game.items.push(game.itemSystem.createReward(reward, game.width / 2, game.height / 2));
      game.message = "솜 보급품이 놓여 있다.";
    }

    if (room.type === "boss") {
      if (game.currentFloor === 2) {
        const boss = new EncounterEnemy(
          {
            id: "madam_stitch",
            encounterKind: "madam_stitch",
            name: "마담 스티치",
            hp: 680,
            speed: 64,
            damage: 2,
            radius: 44,
            color: "#b84f6b"
          },
          game.width / 2,
          game.roomBounds.top + 160
        );
        boss.dropLoot = false;
        boss.encounterReward = (game) => {
          game.player.coins += 25;
          game.items.push(game.itemSystem.createReward(game.dropSystem.createHealReward(2), boss.x - 52, boss.y + 18, { roomReward: false }));
          game.items.push(game.itemSystem.createReward(game.dropSystem.getRandomBossItem(), boss.x + 52, boss.y + 18, { roomReward: false }));
          game.message = "마담 스티치 처치. 단추 25개와 보스 보상이 떨어졌다.";
        };
        game.enemies = [boss];
      } else {
        game.enemies = [new Boss(game.width / 2, game.roomBounds.top + 160)];
      }
      game.message = game.currentFloor === 2 ? "마담 스티치가 붉은 실 사이에서 내려온다." : "막 오른 배우가 무대 위로 걸어 나온다.";
    }

    if (room.type === "miniboss") {
      const miniboss = new EncounterEnemy(
        {
          id: "failed_27",
          encounterKind: "failed_27",
          name: "실패작 27호",
          hp: 260,
          speed: 58,
          damage: 1,
          radius: 34,
          color: "#8f7d72"
        },
        game.width / 2,
        game.roomBounds.top + 170
      );
      miniboss.dropLoot = false;
      miniboss.encounterReward = (game) => {
        game.player.coins += 15 + Math.floor(Math.random() * 6);
        game.items.push(game.itemSystem.createReward(game.dropSystem.createHealReward(1), miniboss.x - 42, miniboss.y + 18, { roomReward: false }));
        if (Math.random() < 0.7) {
          game.items.push(game.itemSystem.createReward(game.dropSystem.getRandomItem(game), miniboss.x + 42, miniboss.y + 18, { roomReward: false }));
        }
        game.message = "실패작 27호가 무너지고 공방 보상이 떨어졌다.";
      };
      game.enemies = [miniboss];
      game.message = "큰 재봉틀 앞에서 실패작 27호가 비틀거리며 일어난다.";
    }

    game.applyRoomEntryEffects(room);
  }

  update(game) {
    if (!this.currentRoom) return;

    if (["normal", "ambush", "elite", "miniboss"].includes(this.currentRoom.type) && game.enemies.length === 0 && !this.currentRoom.cleared) {
      this.currentRoom.cleared = true;
      const itemMessage = game.applyRoomClearEffects();
      game.message = itemMessage ? `방 클리어. ${itemMessage} F 또는 Enter로 다음 방으로 이동.` : "방 클리어. F 또는 Enter로 다음 방으로 이동.";
    }

    if (["reward", "weapon", "rest"].includes(this.currentRoom.type) && this.rewardCollected && !this.currentRoom.cleared) {
      this.currentRoom.cleared = true;
      const itemMessage = game.applyRoomClearEffects();
      game.message = itemMessage ? `보상 획득. ${itemMessage} F 또는 Enter로 다음 방으로 이동.` : "보상 획득. F 또는 Enter로 다음 방으로 이동.";
    }

    if (this.currentRoom.type === "encounter" && this.currentRoom.encounterFight && game.enemies.length === 0 && !this.currentRoom.cleared) {
      this.currentRoom.cleared = true;
      const itemMessage = game.applyRoomClearEffects();
      const baseMessage = game.message || "만남이 끝났다.";
      game.message = itemMessage
        ? `${baseMessage} ${itemMessage} F 또는 Enter로 다음 방으로 이동.`
        : `${baseMessage} F 또는 Enter로 다음 방으로 이동.`;
    }

    if (this.currentRoom.type === "boss" && game.enemies.length === 0 && game.state === "playing" && !this.currentRoom.cleared) {
      if (game.currentFloor < floors.length) {
        this.currentRoom.cleared = true;
        game.message = "층 클리어. F 또는 Enter로 다음 층으로 이동.";
      } else {
        this.currentRoom.cleared = true;
        game.message = "붉은 공방의 재봉틀이 멈췄다. 보상을 챙긴 뒤 F 또는 Enter로 막을 내린다.";
      }
    }

    if (this.currentRoom.cleared && !game.interactionConsumed && (game.input.wasPressed("f") || game.input.wasPressed("enter"))) {
      this.advanceRoom();
    }
  }

  markRewardCollected() {
    if (["reward", "weapon", "rest"].includes(this.currentRoom?.type)) {
      this.rewardCollected = true;
    }
  }

  getNextRoom() {
    return this.getCurrentRooms()[this.roomIndex + 1] || null;
  }

  getRoomTypeLabel(type) {
    return roomTypeLabels[type] || "방";
  }

  advanceRoom() {
    const nextIndex = this.roomIndex + 1;
    if (nextIndex >= this.getCurrentRooms().length) {
      if (this.game.currentFloor < floors.length) {
        this.game.currentFloor += 1;
        this.enterRoom(0);
        return;
      }
      this.game.state = "victory";
      return;
    }
    this.enterRoom(nextIndex);
  }

  getCurrentFloor() {
    return floors.find((floor) => floor.id === this.game.currentFloor) || floors[0];
  }

  getCurrentRooms() {
    return this.getCurrentFloor().rooms;
  }

  getFloorName() {
    return this.getCurrentFloor().name;
  }

  seedRoomMechanics(room) {
    const game = this.game;
    const bounds = game.roomBounds;
    const addThread = (count) => {
      for (let index = 0; index < count; index += 1) {
        game.spawnThreadZone(
          bounds.left + 90 + Math.random() * (bounds.right - bounds.left - 180),
          bounds.top + 90 + Math.random() * (bounds.bottom - bounds.top - 180),
          52 + Math.random() * 18,
          9
        );
      }
    };
    const addNeedles = (count) => {
      for (let index = 0; index < count; index += 1) {
        game.spawnNeedleTrap(
          bounds.left + 80 + Math.random() * (bounds.right - bounds.left - 160),
          bounds.top + 80 + Math.random() * (bounds.bottom - bounds.top - 160),
          { warningTime: 1.2 + index * 0.18 }
        );
      }
    };

    if (room.mechanic === "thread") addThread(3);
    if (room.mechanic === "needle") addNeedles(4);
    if (room.mechanic === "mixed") {
      addThread(3);
      addNeedles(3);
    }
  }
}
