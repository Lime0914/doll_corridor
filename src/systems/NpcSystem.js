import { encounterNpcs } from "../data/encounters.js";
import { items } from "../data/items.js";
import { weaponUpgrades } from "../data/weaponUpgrades.js";
import { Enemy } from "../entities/Enemy.js";
import { EncounterEnemy } from "../entities/EncounterEnemy.js";
import { Npc } from "../entities/Npc.js";
import { pick, randomBetween } from "../utils/random.js";

const commonItems = items.filter((item) => !item.encounterOnly && !item.bossOnly);
const passiveItems = commonItems.filter((item) => item.type === "passive" || item.type === "stat");
const riskyItems = commonItems.filter((item) => item.type === "passive" || item.type === "double_edge");
const secondFloorEncounterWeights = [
  { id: "needle_sewer_doll", weight: 25 },
  { id: "broken_soldier_doll", weight: 20 },
  { id: "half_sewn_assistant_doll", weight: 20 },
  { id: "rusty_sewing_keeper", weight: 15 },
  { id: "button_trader_doll", weight: 10 },
  { id: "quiet_music_box_doll", weight: 10 }
];
const firstFloorEncounterNpcs = encounterNpcs.filter((npc) => (npc.minFloor || 1) <= 1);

function pickWeightedNpc(weights) {
  const availableWeights = weights.filter((entry) => {
    const npc = encounterNpcs.find((candidate) => candidate.id === entry.id);
    return npc && (npc.minFloor || 1) <= 2;
  });
  const total = availableWeights.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = Math.random() * total;
  for (const entry of availableWeights) {
    roll -= entry.weight;
    if (roll <= 0) {
      return encounterNpcs.find((npc) => npc.id === entry.id) || pick(encounterNpcs);
    }
  }
  return pick(encounterNpcs);
}

function floorAvailable(pool, game) {
  return pool.filter((item) => (item.minFloor || 1) <= (game?.currentFloor || 1));
}

function pickFloorItem(pool, game) {
  const available = floorAvailable(pool, game);
  return pick(available.length ? available : pool.filter((item) => !item.minFloor || item.minFloor <= 1));
}

export class NpcSystem {
  createEncounterNpc(game) {
    const npc = game.currentFloor === 2 ? pickWeightedNpc(secondFloorEncounterWeights) : pick(firstFloorEncounterNpcs);
    return new Npc(
      {
        ...npc,
        kind: "encounter",
        prompt: "F 대화"
      },
      game.width / 2,
      game.height / 2
    );
  }

  createBlacksmith(game) {
    return new Npc(
      {
        id: "ashneedle_blacksmith",
        name: "잿바늘 대장장이",
        kind: "blacksmith",
        prompt: "F 강화",
        color: "#4d3f4f"
      },
      game.roomBounds.right - 150,
      game.roomBounds.top + 128
    );
  }

  createGambleMachine(game) {
    return new Npc(
      {
        id: "button_gamble_machine",
        name: "단추 도박 기계",
        kind: "gamble",
        prompt: "F 사용",
        color: "#d9b36b",
        radius: 24
      },
      game.roomBounds.left + 150,
      game.roomBounds.top + 132
    );
  }

  update(deltaTime, game) {
    for (const npc of game.npcs) {
      npc.update(deltaTime, game);
    }
  }

  openDialogue(npc, game) {
    if (npc.kind === "blacksmith") {
      this.openBlacksmithDialogue(game);
      return;
    }

    if (npc.kind === "gamble") {
      this.openGambleDialogue(game);
      return;
    }

    this.openEncounterDialogue(npc, game);
  }

  openEncounterDialogue(npc, game) {
    this.setDialogue(game, {
      speaker: npc.name,
      lines: npc.intro,
      choices: npc.choices.map((choice) => ({
        text: `${choice.text} (${choice.rewardText})`,
        disabled: choice.cost ? game.player.coins < choice.cost : false,
        action: () => this.resolveEncounterChoice(npc, choice, game)
      }))
    });
  }

  resolveEncounterChoice(npc, choice, game) {
    const player = game.player;
    if (choice.cost && player.coins < choice.cost) {
      game.message = `단추가 부족하다. 필요: ${choice.cost}`;
      return;
    }

    if (choice.cost) {
      player.coins -= choice.cost;
    }

    const effect = choice.effect;
    if (effect === "attack_buff") {
      player.attackMultiplier += 0.08;
      this.finishEncounter(npc, game, "눈먼 관객 인형이 작게 박수를 쳤다. 공격력 +8%.");
    }

    if (effect === "random_item") {
      const item = pickFloorItem(commonItems, game);
      item.apply(player, game);
      game.recordItemAcquired(item);
      this.finishEncounter(npc, game, `${item.name} 획득: ${item.description}`);
    }

    if (effect === "blind_fight") {
      this.startEncounterFight(npc, game, {
        id: "blind_audience_doll_hostile",
        encounterKind: "blind_audience",
        name: "눈먼 관객 인형",
        hp: 70,
        speed: 70,
        damage: 1,
        radius: 19,
        color: "#8b7f94",
        reward(game) {
          const reward = items.find((item) => item.id === "red_button_eye");
          reward.apply(game.player, game);
          game.recordItemAcquired(reward);
          game.player.coins += 12;
          game.message = "붉은 단추눈과 단추 12개를 획득했다.";
        }
      });
    }

    if (effect === "give_hp_for_passive") {
      if (player.hp <= 1) {
        game.message = "나눠줄 솜이 부족하다.";
        return;
      }
      player.hp -= 1;
      const item = this.grantItemById("small_cloth_heart", game);
      this.finishEncounter(npc, game, `${item.name} 획득: ${item.description}`);
    }

    if (effect === "max_hp_for_buttons") {
      player.maxHp += 1;
      player.hp = Math.min(player.maxHp, player.hp + 1);
      this.finishEncounter(npc, game, "어린 인형이 새 실을 묶어줬다. 최대 체력 +1.");
    }

    if (effect === "heal_one") {
      player.hp = Math.min(player.maxHp, player.hp + 1);
      this.finishEncounter(npc, game, "울지 않는 어린 인형이 잠깐 웃었다. 체력 1 회복.");
    }

    if (effect === "small_trade") {
      if (Math.random() < 0.45) {
        player.hp = Math.min(player.maxHp, player.hp + 1);
        this.finishEncounter(npc, game, "단추 장사 인형이 예비 솜을 건넸다. 체력 1 회복.");
      } else {
        const item = pickFloorItem(passiveItems, game);
        item.apply(player, game);
        game.recordItemAcquired(item);
        this.finishEncounter(npc, game, `${item.name} 획득: ${item.description}`);
      }
    }

    if (effect === "large_trade") {
      const item = pickFloorItem(riskyItems, game);
      item.apply(player, game);
      game.recordItemAcquired(item);
      this.finishEncounter(npc, game, `${item.name} 획득: ${item.description}`);
    }

    if (effect === "sell_hp") {
      if (player.hp <= 1) {
        game.message = "팔 수 있는 체력이 부족하다.";
        return;
      }
      player.hp -= 1;
      player.coins += 10;
      this.finishEncounter(npc, game, "단추 장사 인형이 웃으며 단추 10개를 건넸다.");
    }

    if (effect === "cheat_trade") {
      if (Math.random() < 0.5) {
        player.coins += 15;
        this.finishEncounter(npc, game, "속임수가 통했다. 단추 +15.");
      } else {
        this.startEncounterFight(npc, game, {
          id: "button_trader_hostile",
          encounterKind: "button_trader",
          name: "화난 단추 장사 인형",
          hp: 75,
          speed: 120,
          damage: 1,
          radius: 18,
          color: "#d7a74f",
          reward: (game) => {
            const item = this.grantItemById("suspicious_button_pouch", game);
            game.player.coins += 15;
            game.message = `${item.name} 획득. 단추 15개를 획득했다.`;
          }
        });
      }
    }

    if (effect === "soldier_guard") {
      player.guardToken = true;
      this.finishEncounter(npc, game, "끊어진 병정 인형이 짧게 경례했다. 다음 피격 1회를 막는다.");
    }

    if (effect === "soldier_fight") {
      this.startEncounterFight(npc, game, {
        id: "broken_soldier_hostile",
        encounterKind: "broken_soldier",
        name: "끊어진 병정 인형",
        hp: 95,
        speed: 92,
        damage: 1,
        radius: 20,
        color: "#9a8c78",
        reward: (game) => {
          const item = this.grantItemById("rusted_badge", game);
          game.player.coins += 10;
          if (Math.random() < 0.2) {
            game.player.guardToken = true;
            game.message = `${item.name} 획득. 단추 10개와 다음 피격 무효 효과를 얻었다.`;
          } else {
            game.message = `${item.name} 획득. 단추 10개를 얻었다.`;
          }
        }
      });
    }

    if (effect === "soldier_rest") {
      player.hp = Math.min(player.maxHp, player.hp + 1);
      this.finishEncounter(npc, game, "병정 인형이 검을 내려놓았다. 체력 1 회복.");
    }

    if (effect === "soldier_no_order") {
      player.coins += 3;
      this.finishEncounter(npc, game, "명령은 내려지지 않았다. 병정이 남긴 단추 3개를 챙겼다.");
    }

    if (effect === "actor_role") {
      player.attackMultiplier += 0.12;
      player.damageTakenMultiplier += 0.08;
      this.finishEncounter(npc, game, "배우의 역할을 대신 맡았다. 공격력 +12%, 받는 피해 +8%.");
    }

    if (effect === "repair_actor_mask") {
      const item = this.grantItemById("torn_scriptbook", game);
      this.finishEncounter(npc, game, `${item.name} 획득: ${item.description}`);
    }

    if (effect === "actor_fight") {
      this.startEncounterFight(npc, game, {
        id: "failed_actor_hostile",
        encounterKind: "failed_actor",
        name: "실패한 배우 인형",
        hp: 110,
        speed: 90,
        damage: 1,
        radius: 20,
        color: "#b47cff",
        reward: (game) => {
          const item = this.grantItemById(Math.random() < 0.55 ? "torn_scriptbook" : "broken_mask", game);
          game.player.coins += 10;
          game.message = `${item.name} 획득. 단추 10개를 획득했다.`;
        }
      });
    }

    if (effect === "actor_audience") {
      player.coins += 4;
      this.finishEncounter(npc, game, "배우 인형이 텅 빈 객석을 가리켰다. 단추 +4.");
    }

    if (effect === "sewer_heal") {
      player.hp = Math.min(player.maxHp, player.hp + 2);
      player.speed *= 0.95;
      this.finishEncounter(npc, game, "삐뚤어진 봉합으로 체력 2를 회복했다. 이동속도 -5%.");
    }

    if (effect === "sewer_weapon") {
      player.attackMultiplier += 0.07;
      this.finishEncounter(npc, game, "무기 손잡이에 바늘땀이 박혔다. 공격력 +7%.");
    }

    if (effect === "sewer_fight") {
      this.startEncounterFight(npc, game, {
        id: "needle_sewer_hostile",
        encounterKind: "needle_sewer",
        name: "바늘을 삼킨 재봉 인형",
        hp: 105,
        speed: 70,
        damage: 1,
        radius: 20,
        color: "#7ef0d6",
        reward: (game) => {
          const item = this.grantItemById("needle_thread", game);
          game.player.coins += 8;
          game.message = `${item.name} 획득. 단추 8개를 획득했다.`;
        }
      });
    }

    if (effect === "mirror_fight") {
      const currentWeapon = player.currentWeapon;
      this.startEncounterFight(npc, game, {
        id: "mirror_doll_hostile",
        encounterKind: "mirror_doll",
        copiedWeaponId: currentWeapon?.baseId || currentWeapon?.id || "thread_knife",
        name: "거울 속 인형",
        hp: 130,
        speed: 105,
        damage: 1,
        radius: 19,
        color: "#6f5f9e",
        reward: (game) => {
          const item = this.grantItemById(Math.random() < 0.55 ? "mirror_shard" : "half_shadow", game);
          game.player.coins += 18;
          game.message = `${item.name} 획득. 단추 18개를 획득했다.`;
        }
      });
    }

    if (effect === "mirror_gaze") {
      player.attackMultiplier += 0.15;
      player.damageTakenMultiplier += 0.1;
      this.finishEncounter(npc, game, "거울이 먼저 움직였다. 공격력 +15%, 받는 피해 +10%.");
    }

    if (effect === "mirror_turn") {
      player.guardToken = true;
      this.finishEncounter(npc, game, "등 뒤의 시선이 사라졌다. 다음 피격 1회를 막는다.");
    }

    if (effect === "mirror_touch") {
      player.hp = Math.min(player.maxHp, player.hp + Math.ceil(player.maxHp / 2));
      player.damageTakenMultiplier += 0.1;
      this.finishEncounter(npc, game, "거울 속 손이 솜을 채웠다. 체력 절반 회복, 받는 피해 +10%.");
    }

    if (effect === "music_box_slow_next") {
      player.nextRoomEnemySlow = 4;
      this.finishEncounter(npc, game, "태엽이 감겼다. 다음 방의 적들이 잠시 느려진다.");
    }

    if (effect === "take_old_music_box") {
      const item = this.grantItemById("old_music_box", game);
      this.finishEncounter(npc, game, `${item.name} 획득: ${item.description}`);
    }

    if (effect === "listen_music_box") {
      player.skillCooldownMultiplier *= 0.92;
      this.finishEncounter(npc, game, "노래를 끝까지 들었다. 스킬 쿨타임 8% 감소.");
    }

    if (effect === "break_music_box") {
      player.coins += 8;
      this.finishEncounter(npc, game, "오르골이 멎고 단추 8개가 굴러나왔다.");
    }

    if (effect === "assistant_heal") {
      player.hp = Math.min(player.maxHp, player.hp + 2);
      this.finishEncounter(npc, game, "반쯤 꿰맨 조수가 상처를 단단히 묶었다. 체력 2 회복.");
    }

    if (effect === "assistant_rough_stitch") {
      player.maxHp += 1;
      player.hp = Math.min(player.maxHp, player.hp + 1);
      player.speed *= 0.95;
      this.finishEncounter(npc, game, "거친 봉합선이 몸을 붙잡았다. 최대 체력 +1, 이동속도 -5%.");
    }

    if (effect === "assistant_wrap_weapon") {
      player.attackSpeedMultiplier += 0.05;
      this.finishEncounter(npc, game, "무기 손잡이에 실이 감겼다. 공격속도 +5%.");
    }

    if (effect === "assistant_chat") {
      player.coins += 2;
      this.finishEncounter(npc, game, "조수 인형이 작업대 밑의 단추 2개를 건넸다.");
    }

    if (effect === "keeper_button_insert") {
      const item = pickFloorItem(passiveItems, game);
      item.apply(player, game);
      game.recordItemAcquired(item);
      this.finishEncounter(npc, game, `${item.name} 획득: ${item.description}`);
    }

    if (effect === "keeper_hp_insert") {
      if (player.hp <= 1) {
        game.message = "넣을 체력이 부족하다.";
        return;
      }
      player.hp -= 1;
      const item = pickFloorItem(riskyItems, game);
      item.apply(player, game);
      game.recordItemAcquired(item);
      this.finishEncounter(npc, game, `${item.name} 획득: ${item.description}`);
    }

    if (effect === "keeper_convert") {
      const item = pickFloorItem(riskyItems, game);
      item.apply(player, game);
      game.recordItemAcquired(item);
      this.finishEncounter(npc, game, `재봉틀이 보상을 다시 박음질했다. ${item.name} 획득.`);
    }

    if (effect === "keeper_fight") {
      this.startEncounterFight(npc, game, {
        id: "rusty_sewing_keeper_hostile",
        name: "녹슨 재봉틀 관리인",
        behavior: "sewing_turret",
        elitePattern: true,
        hp: 120,
        speed: 0,
        damage: 1,
        radius: 24,
        color: "#8a7f75",
        reward: (game) => {
          const item = this.grantItemById("unstopping_pedal", game);
          game.player.coins += 12;
          game.message = `${item.name} 획득. 단추 12개를 얻었다.`;
        }
      });
    }

    if (effect === "none") {
      this.finishEncounter(npc, game, "낯선 인형이 조용히 고개를 끄덕였다.");
    }
  }

  finishEncounter(npc, game, message) {
    npc.active = false;
    game.roomSystem.currentRoom.cleared = true;
    game.roomSystem.currentRoom.encounterResolved = true;
    game.message = `${message} F 또는 Enter로 이동.`;
  }

  startEncounterFight(npc, game, enemyData) {
    npc.active = false;
    const spawn = {
      x: npc.x + randomBetween(-28, 28),
      y: npc.y + randomBetween(-28, 28)
    };
    const EnemyClass = enemyData.encounterKind ? EncounterEnemy : Enemy;
    const enemy = new EnemyClass(enemyData, spawn.x, spawn.y);
    enemy.dropLoot = false;
    enemy.encounterReward =
      enemyData.reward ??
      ((game) => {
        game.player.coins += 8;
        game.message = "전투 보상으로 단추 8개를 얻었다.";
      });
    game.enemies.push(enemy);
    game.roomSystem.currentRoom.encounterFight = true;
    game.roomSystem.currentRoom.encounterResolved = true;
    game.message = `${npc.name}이 적의를 드러냈다.`;
  }

  openBlacksmithDialogue(game) {
    const cost = this.getUpgradeCost(game);
    const weaponChoices = game.player.weaponSlots
      .map((weapon, index) => ({ weapon, index }))
      .filter(({ weapon }) => weapon)
      .map(({ weapon, index }) => {
        const baseId = weapon.baseId || weapon.id;
        const upgrade = weaponUpgrades[baseId];
        return {
          text: `${index + 1}번 ${weapon.name} 강화 - 단추 ${cost}`,
          disabled: weapon.upgraded || !upgrade || game.player.coins < cost,
          action: () => this.openUpgradeDialog(weapon, game)
        };
      });

    this.setDialogue(game, {
      speaker: "잿바늘 대장장이",
      lines:
        game.player.hp <= 2
          ? ["솜이 거의 비었군.", "무기를 고치기 전에 네 몸부터 붙잡는 게 좋을 텐데."]
          : ["어느 무기를 고칠 거냐?", "조심해라. 한 번 고친 무기는 예전 모양으로 돌아가지 않는다."],
      choices: [
        ...weaponChoices,
        {
          text: "강화 규칙을 듣는다.",
          action: () => this.openBlacksmithInfo(game)
        },
        {
          text: "그만둔다.",
          action: () => {
            game.message = "대장장이가 다시 화덕을 들여다본다.";
          }
        }
      ]
    });
    return { keepOpen: true };
  }

  openBlacksmithInfo(game) {
    this.setDialogue(game, {
      speaker: "잿바늘 대장장이",
      lines: [
        "무기마다 한 번이다.",
        "처음은 싸다. 두 번째부터는 불도, 망치도, 내 인내심도 더 비싸진다.",
        "이미 고친 무기를 또 고치려 들지 마라. 그건 강화가 아니라 파손이다."
      ],
      choices: [
        {
          text: "무기 고르기로 돌아간다.",
          action: () => this.openBlacksmithDialogue(game)
        },
        {
          text: "그만둔다.",
          action: () => {
            game.message = "대장장이가 고개를 끄덕였다.";
          }
        }
      ]
    });
    return { keepOpen: true };
  }

  openUpgradeDialog(weapon, game) {
    const baseId = weapon.baseId || weapon.id;
    const upgrade = weaponUpgrades[baseId];
    if (!upgrade) {
      game.message = "이 무기는 손볼 수 없다.";
      return;
    }

    game.activeUpgradeDialog = {
      weapon,
      preview: this.createUpgradePreview(weapon, upgrade),
      upgrade,
      cost: this.getUpgradeCost(game),
      confirmDisabled: weapon.upgraded || game.player.coins < this.getUpgradeCost(game),
      cancelRect: null,
      confirmRect: null
    };
  }

  createUpgradePreview(weapon, upgrade) {
    const preview = {
      ...weapon,
      name: upgrade.upgradedName,
      color: upgrade.color || weapon.color,
      upgraded: true,
      skill: {
        ...weapon.skill
      }
    };

    for (const [key, value] of Object.entries(upgrade.changes)) {
      if (key === "skill") {
        Object.assign(preview.skill, value);
      } else {
        preview[key] = value;
      }
    }

    return preview;
  }

  upgradeWeapon(weapon, game) {
    const baseId = weapon.baseId || weapon.id;
    const upgrade = weaponUpgrades[baseId];
    const cost = this.getUpgradeCost(game);

    if (!upgrade) {
      game.message = "이 무기는 손볼 수 없다.";
      return;
    }

    if (weapon.upgraded) {
      game.message = "그건 이미 손봤다. 두 번 두드리면 무기가 아니라 저주가 된다.";
      return;
    }

    if (game.player.coins < cost) {
      game.message = `단추가 부족하다. 필요: ${cost}`;
      return;
    }

    game.player.coins -= cost;
    game.weaponUpgradeCount += 1;
    weapon.name = upgrade.upgradedName;
    weapon.color = upgrade.color || weapon.color;
    weapon.upgraded = true;

    for (const [key, value] of Object.entries(upgrade.changes)) {
      if (key === "skill") {
        Object.assign(weapon.skill, value);
      } else {
        weapon[key] = value;
      }
    }

    game.message = upgrade.blacksmithLine;
  }

  getUpgradeCost(game) {
    return 12 + (game.weaponUpgradeCount || 0) * 10;
  }

  openGambleDialogue(game) {
    this.setDialogue(game, {
      speaker: "단추 도박 기계",
      lines: ["낡은 손잡이가 덜컥거린다.", "단추를 넣으면 무언가 돌아올지도 모른다."],
      choices: [
        {
          text: "단추 5개를 넣는다.",
          disabled: game.player.coins < 5,
          action: () => this.playGamble(game, 5, 0.48, 12)
        },
        {
          text: "단추 12개를 넣는다.",
          disabled: game.player.coins < 12,
          action: () => this.playGamble(game, 12, 0.38, 30)
        },
        {
          text: "그만둔다.",
          action: () => {
            game.message = "도박 기계가 조용해졌다.";
          }
        }
      ]
    });
  }

  playGamble(game, cost, chance, reward) {
    if (game.player.coins < cost) {
      game.message = `단추가 부족하다. 필요: ${cost}`;
      return;
    }

    game.player.coins -= cost;
    if (Math.random() < chance) {
      game.player.coins += reward;
      game.message = `기계가 단추를 토해냈다. 단추 +${reward - cost}.`;
    } else {
      game.message = "기계 안쪽에서 단추가 사라졌다.";
    }
  }

  grantItemById(itemId, game) {
    const item = items.find((entry) => entry.id === itemId) || pickFloorItem(commonItems, game);
    item.apply(game.player, game);
    game.recordItemAcquired(item);
    return item;
  }

  setDialogue(game, dialogue) {
    game.activeDialogue = {
      ...dialogue,
      lineIndex: 0,
      choiceRects: []
    };
  }
}
