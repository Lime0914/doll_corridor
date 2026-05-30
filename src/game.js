import { circlesCollide } from "./collision.js";
import { Player } from "./entities/Player.js";
import { DropSystem } from "./systems/DropSystem.js";
import { EnemySystem } from "./systems/EnemySystem.js";
import { ItemSystem } from "./systems/ItemSystem.js";
import { NpcSystem } from "./systems/NpcSystem.js";
import { RoomSystem } from "./systems/RoomSystem.js";
import { StatusEffectSystem } from "./systems/StatusEffectSystem.js";
import { WeaponSystem } from "./systems/WeaponSystem.js";
import { Renderer } from "./renderer.js";

export class Game {
  constructor(canvas, ctx, input) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.input = input;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.roomBounds = this.createRoomBounds();
    this.weaponSystem = new WeaponSystem();
    this.statusEffectSystem = new StatusEffectSystem();
    this.enemySystem = new EnemySystem();
    this.itemSystem = new ItemSystem();
    this.npcSystem = new NpcSystem();
    this.dropSystem = new DropSystem();
    this.roomSystem = new RoomSystem(this);
    this.renderer = new Renderer();
    this.state = "title";
    this.startNewRun(false);
  }

  createRoomBounds() {
    return {
      left: 64,
      top: 78,
      right: Math.max(640, this.width - 64),
      bottom: Math.max(420, this.height - 86)
    };
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.roomBounds = this.createRoomBounds();
  }

  startNewRun(playing = true) {
    this.player = new Player(this.width / 2, this.height / 2);
    this.currentFloor = 1;
    this.enemies = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.items = [];
    this.npcs = [];
    this.drops = [];
    this.areaEffects = [];
    this.attackEffects = [];
    this.radialEffects = [];
    this.spotlights = [];
    this.threadZones = [];
    this.needleTraps = [];
    this.nearbyNpc = null;
    this.activeDialogue = null;
    this.activeUpgradeDialog = null;
    this.inventoryOpen = false;
    this.bagButtonRect = null;
    this.bagCloseRect = null;
    this.acquiredItems = [];
    this.weaponUpgradeCount = 0;
    this.message = "실이 끊어진 인형이 눈을 떴다.";
    this.roomSystem.enterRoom(0);
    this.state = playing ? "playing" : "title";
  }

  update(deltaTime) {
    if (this.state === "title") {
      if (this.input.wasPressed("enter") || this.input.mouse.leftPressed) {
        this.startNewRun(true);
      }
      return;
    }

    if (this.state === "gameOver" || this.state === "victory") {
      if (this.input.wasPressed("r") || this.input.mouse.leftPressed) {
        this.startNewRun(true);
      }
      return;
    }

    if (this.state === "playing" && this.inventoryOpen) {
      this.updateInventory();
      return;
    }

    if (this.state === "playing" && this.activeUpgradeDialog) {
      this.updateUpgradeDialog();
      return;
    }

    if (this.state === "playing" && this.activeDialogue) {
      this.updateDialogue();
      return;
    }

    if (this.input.wasPressed("escape")) {
      this.state = this.state === "paused" ? "playing" : "paused";
    }

    if (this.state === "paused") return;
    if (this.state !== "playing") return;

    if (this.input.mouse.leftPressed && this.isMouseInside(this.bagButtonRect)) {
      this.inventoryOpen = true;
      return;
    }

    this.nearbyItem = null;
    this.nearbyNpc = null;
    this.interactionConsumed = false;
    this.player.update(deltaTime, this);
    this.weaponSystem.update(deltaTime, this);

    for (const enemy of this.enemies) {
      enemy.update(deltaTime, this);
    }

    this.updateProjectiles(deltaTime);
    this.updateAreaEffects(deltaTime);
    this.updateFloorHazards(deltaTime);
    this.updateSpotlights(deltaTime);
    this.dropSystem.update(deltaTime, this);
    this.itemSystem.update(deltaTime, this);
    this.npcSystem.update(deltaTime, this);
    this.updateVisualEffects(deltaTime);

    this.enemies = this.enemies.filter((enemy) => !enemy.isDead);
    this.projectiles = this.projectiles.filter((projectile) => !projectile.isDead);
    this.enemyProjectiles = this.enemyProjectiles.filter((projectile) => !projectile.isDead);

    this.roomSystem.update(this);

    if (this.player.hp <= 0) {
      this.state = "gameOver";
      this.message = "보이지 않는 실이 다시 몸을 잡아당겼다.";
    }
  }

  updateDialogue() {
    if (this.input.wasPressed("escape")) {
      this.activeDialogue = null;
      this.message = "대화를 끝냈다.";
      return;
    }

    const dialogue = this.activeDialogue;
    const lastLineIndex = Math.max(0, dialogue.lines.length - 1);
    dialogue.lineIndex = Math.min(dialogue.lineIndex ?? 0, lastLineIndex);

    if (this.input.wasPressed("z") && dialogue.lineIndex < lastLineIndex) {
      dialogue.lineIndex += 1;
      return;
    }

    if (!this.input.mouse.leftPressed || dialogue.lineIndex < lastLineIndex) {
      return;
    }

    for (let index = 0; index < dialogue.choices.length; index += 1) {
      const rect = dialogue.choiceRects?.[index];
      if (!rect) continue;
      const inside =
        this.input.mouse.x >= rect.x &&
        this.input.mouse.x <= rect.x + rect.width &&
        this.input.mouse.y >= rect.y &&
        this.input.mouse.y <= rect.y + rect.height;
      if (!inside) continue;

      const choice = dialogue.choices[index];
      if (choice.disabled) {
        this.message = "조건이 맞지 않는다.";
        return;
      }

      const result = choice.action?.(this);
      if (!result?.keepOpen) {
        this.activeDialogue = null;
      }
      return;
    }
  }

  updateInventory() {
    if (this.input.wasPressed("escape")) {
      this.inventoryOpen = false;
      return;
    }

    if (this.input.mouse.leftPressed && this.isMouseInside(this.bagCloseRect)) {
      this.inventoryOpen = false;
    }
  }

  isMouseInside(rect) {
    return (
      rect &&
      this.input.mouse.x >= rect.x &&
      this.input.mouse.x <= rect.x + rect.width &&
      this.input.mouse.y >= rect.y &&
      this.input.mouse.y <= rect.y + rect.height
    );
  }

  updateUpgradeDialog() {
    const dialog = this.activeUpgradeDialog;
    if (this.input.wasPressed("escape")) {
      this.activeUpgradeDialog = null;
      this.npcSystem.openBlacksmithDialogue(this);
      return;
    }

    if (!this.input.mouse.leftPressed) return;

    const clicked = (rect) => {
      return (
        rect &&
        this.input.mouse.x >= rect.x &&
        this.input.mouse.x <= rect.x + rect.width &&
        this.input.mouse.y >= rect.y &&
        this.input.mouse.y <= rect.y + rect.height
      );
    };

    if (clicked(dialog.cancelRect)) {
      this.activeUpgradeDialog = null;
      this.npcSystem.openBlacksmithDialogue(this);
      return;
    }

    if (clicked(dialog.confirmRect) && !dialog.confirmDisabled) {
      this.activeUpgradeDialog = null;
      this.npcSystem.upgradeWeapon(dialog.weapon, this);
    }
  }

  updateProjectiles(deltaTime) {
    for (const projectile of this.projectiles) {
      projectile.update(deltaTime, this);
      if (projectile.isDead) {
        this.resolveProjectileImpact(projectile);
        continue;
      }
      for (const enemy of this.enemies) {
        if (!projectile.isDead && !enemy.isDead && circlesCollide(projectile, enemy)) {
          this.weaponSystem.applyPlayerDamage(enemy, projectile.damage, this, projectile.statusEffect);
          this.resolveProjectileImpact(projectile);
          projectile.isDead = true;
        }
      }
    }

    for (const projectile of this.enemyProjectiles) {
      projectile.update(deltaTime, this);
      if (!projectile.isDead && circlesCollide(projectile, this.player)) {
        this.player.takeDamage(projectile.damage, this, projectile);
        if (projectile.statusEffect === "slow_player") {
          this.player.applySlow(1.5, 0.65);
        }
        projectile.isDead = true;
      }
    }
  }

  resolveProjectileImpact(projectile) {
    if (projectile.impactResolved || !projectile.impactEffect) return;

    projectile.impactResolved = true;
    const effect = projectile.impactEffect;

    if (effect.type === "bindBurst") {
      for (const enemy of this.enemies) {
        const dist = Math.hypot(enemy.x - projectile.x, enemy.y - projectile.y);
        if (!enemy.isDead && dist <= effect.radius + enemy.radius) {
          this.statusEffectSystem.apply(enemy, "bind", { duration: effect.duration, game: this });
        }
      }
      this.addRadialEffect(projectile.x, projectile.y, effect.radius, "#7ef0d6");
    }

    if (effect.type === "fireArea") {
      this.areaEffects.push({
        x: projectile.x,
        y: projectile.y,
        radius: effect.radius,
        timer: effect.duration,
        tickTimer: 0,
        damagePerSecond: effect.damagePerSecond,
        color: "rgba(245, 119, 61, 0.24)"
      });
      this.clearThreadZonesNear(projectile.x, projectile.y, effect.radius);
      this.addRadialEffect(projectile.x, projectile.y, effect.radius, "#f5a65b");
    }
  }

  updateAreaEffects(deltaTime) {
    for (const area of this.areaEffects) {
      area.timer -= deltaTime;
      area.tickTimer -= deltaTime;
      if (area.tickTimer <= 0) {
        area.tickTimer = 0.35;
        for (const enemy of this.enemies) {
          const dist = Math.hypot(enemy.x - area.x, enemy.y - area.y);
          if (dist <= area.radius + enemy.radius) {
            enemy.takeDamage(area.damagePerSecond * 0.35, this, "burn");
          }
        }
      }
    }
    this.areaEffects = this.areaEffects.filter((area) => area.timer > 0);
  }

  updateSpotlights(deltaTime) {
    for (const spotlight of this.spotlights) {
      spotlight.timer -= deltaTime;
      if (!spotlight.hit && spotlight.timer <= 0) {
        spotlight.hit = true;
        this.damagePlayerInCircle(spotlight.x, spotlight.y, spotlight.radius, spotlight.damage ?? 2);
        this.addRadialEffect(spotlight.x, spotlight.y, spotlight.radius, "#ffe6a0");
      }
    }
    this.spotlights = this.spotlights.filter((spotlight) => spotlight.timer > -0.22);
  }

  updateFloorHazards(deltaTime) {
    for (const zone of this.threadZones) {
      zone.timer -= deltaTime;
      zone.pulse = (zone.pulse || 0) + deltaTime * 4;
      const dist = Math.hypot(this.player.x - zone.x, this.player.y - zone.y);
      if (zone.affectsPlayer !== false && dist <= zone.radius + this.player.radius) {
        this.player.applySlow(0.2, zone.slowMultiplier ?? 0.75);
      }
      if (zone.affectsEnemies) {
        zone.tickTimer = (zone.tickTimer ?? 0) - deltaTime;
        const canTick = zone.tickTimer <= 0;
        if (canTick) zone.tickTimer = zone.tickInterval ?? 0.45;
        for (const enemy of this.enemies) {
          if (enemy.isDead) continue;
          const enemyDistance = Math.hypot(enemy.x - zone.x, enemy.y - zone.y);
          if (enemyDistance > zone.radius + enemy.radius) continue;
          this.statusEffectSystem.apply(enemy, "slow", {
            duration: zone.enemySlowDuration ?? 0.35,
            speedMultiplier: zone.enemySlowMultiplier ?? 0.65
          });
          if (canTick && zone.damagePerTick) {
            enemy.takeDamage(zone.damagePerTick, this);
          }
        }
      }
    }
    this.threadZones = this.threadZones.filter((zone) => zone.timer > 0);

    for (const trap of this.needleTraps) {
      trap.timer -= deltaTime;
      if (!trap.hit && trap.timer <= 0) {
        trap.hit = true;
        this.damagePlayerInCircle(trap.x, trap.y, trap.radius, trap.damage ?? 1);
        this.addRadialEffect(trap.x, trap.y, trap.radius + 12, "#f5efe4");
      }
    }
    this.needleTraps = this.needleTraps.filter((trap) => trap.timer > -0.22);
  }

  spawnThreadZone(x, y, radius = 55, timer = 8, options = {}) {
    this.threadZones.push({
      x,
      y,
      radius,
      timer,
      slowMultiplier: options.slowMultiplier ?? 0.75,
      affectsPlayer: options.affectsPlayer ?? true,
      affectsEnemies: options.affectsEnemies ?? false,
      enemySlowMultiplier: options.enemySlowMultiplier ?? 0.65,
      enemySlowDuration: options.enemySlowDuration ?? 0.35,
      damagePerTick: options.damagePerTick ?? 0,
      tickInterval: options.tickInterval ?? 0.45,
      tickTimer: options.tickInterval ?? 0.45,
      pulse: Math.random() * Math.PI * 2
    });
  }

  spawnNeedleTrap(x, y, options = {}) {
    this.needleTraps.push({
      x,
      y,
      radius: options.radius ?? 28,
      timer: options.warningTime ?? 0.7,
      damage: options.damage ?? 1,
      hit: false
    });
  }

  clearThreadZonesNear(x, y, radius) {
    this.threadZones = this.threadZones.filter((zone) => Math.hypot(zone.x - x, zone.y - y) > zone.radius + radius);
  }

  updateVisualEffects(deltaTime) {
    for (const effect of this.attackEffects) effect.timer -= deltaTime;
    for (const effect of this.radialEffects) effect.timer -= deltaTime;
    this.attackEffects = this.attackEffects.filter((effect) => effect.timer > 0);
    this.radialEffects = this.radialEffects.filter((effect) => effect.timer > 0);
  }

  damagePlayerInCircle(x, y, radius, damage) {
    const dist = Math.hypot(this.player.x - x, this.player.y - y);
    if (dist <= radius + this.player.radius) {
      this.player.takeDamage(damage, this);
    }
  }

  applyPlayerOnHitEffects(enemy) {
    if (!enemy || enemy.isDead) return;

    if (this.player.itemEffects.redButtonEye && Math.random() < 0.15) {
      this.statusEffectSystem.apply(enemy, "weak_mark");
      this.addRadialEffect(enemy.x, enemy.y, enemy.radius + 14, "#ff5b6d");
    }

    const hasStatus = Object.keys(enemy.statusEffects || {}).some((effectId) => effectId !== "weak_mark");
    if (this.player.itemEffects.needleThread && hasStatus && Math.random() < 0.1) {
      enemy.takeDamage(3, this);
      this.addRadialEffect(enemy.x, enemy.y, 34, "#f5efe4");
    }

    if (this.player.itemEffects.madamNeedle && Math.random() < (hasStatus ? 0.18 : 0.12)) {
      enemy.takeDamage(6, this);
      this.addRadialEffect(enemy.x, enemy.y, 38, "#f5efe4");
    }

    if (this.player.itemEffects.bloodPincushion && enemy.statusEffects?.bleed && !this.roomSystem.currentRoom?.bloodPincushionUsed && Math.random() < 0.1) {
      this.roomSystem.currentRoom.bloodPincushionUsed = true;
      this.items.push(this.itemSystem.createReward(this.dropSystem.createHealReward(1), enemy.x, enemy.y, { roomReward: false }));
    }

    if (this.player.itemEffects.scissorBrooch && enemy.hp / enemy.maxHp <= 0.15) {
      const isBossLike = enemy.maxHp >= 240 || enemy.id === "raised_actor" || enemy.id === "madam_stitch";
      if (isBossLike) {
        enemy.takeDamage(4, this);
      } else if (Math.random() < 0.2) {
        enemy.takeDamage(enemy.hp + 1, this);
      }
    }
  }

  applyRoomEntryEffects(room) {
    const player = this.player;
    player.resetRoomModifiers();

    if (player.itemEffects.smallClothHeart && player.hp <= 1) {
      player.guardToken = true;
    }

    if (player.itemEffects.tornScriptbook) {
      const roles = [
        { id: "lead", name: "주연", apply: () => (player.roomAttackMultiplier = 1.15) },
        { id: "clown", name: "광대", apply: () => (player.roomSpeedMultiplier = 1.12) },
        { id: "soldier", name: "병사", apply: () => (player.guardToken = true) },
        { id: "villain", name: "악역", apply: () => (player.roomCritChanceBonus = 0.1) },
        { id: "extra", name: "단역", apply: () => (player.coins += 2) }
      ];
      const role = roles[Math.floor(Math.random() * roles.length)];
      role.apply();
      player.currentScriptRole = role.name;
      this.message = `찢어진 대사집: 이번 방의 역할은 ${role.name}.`;
    }

    if (player.itemEffects.rustedBadge && room?.type !== "shop") {
      player.battleReadyTimer = 5;
      player.battleReadyFirstHit = true;
      player.battleReadyDamageReduction = true;
    }

    if (player.itemEffects.stitchedShieldCloth && ["normal", "ambush", "elite", "miniboss", "boss"].includes(room?.type)) {
      player.guardToken = true;
    }

    if (player.nextRoomEnemySlow > 0) {
      for (const enemy of this.enemies) {
        this.statusEffectSystem.apply(enemy, "slow", {
          duration: player.nextRoomEnemySlow,
          speedMultiplier: 0.8
        });
      }
      player.nextRoomEnemySlow = 0;
      this.message = "오르골 태엽 소리가 다음 방의 움직임을 늦췄다.";
    }

    if (player.itemEffects.suspiciousButtonPouch && ["normal", "ambush", "elite", "boss"].includes(room?.type) && Math.random() < 0.05) {
      const bug = this.enemySystem.createButtonBug(this);
      this.enemies.push(bug);
      this.message = "수상한 단추 주머니에서 단추벌레가 기어 나왔다.";
    }
  }

  applyRoomClearEffects() {
    const room = this.roomSystem.currentRoom;
    if (!room || room.roomClearEffectsApplied) return "";
    room.roomClearEffectsApplied = true;
    const messages = [];

    if (this.player.itemEffects.suspiciousButtonPouch && Math.random() < 0.15) {
      this.player.coins += 3;
      messages.push("수상한 주머니에서 단추 3개가 더 나왔다.");
    }

    if (this.player.itemEffects.redThreadSpool) {
      this.player.redThreadStacks = Math.min(3, (this.player.redThreadStacks || 0) + 1);
      messages.push(`붉은 실 중첩 ${this.player.redThreadStacks}/3.`);
    }

    if (this.player.itemEffects.needleMarkMap && room.type === "elite") {
      this.player.coins += 5;
      messages.push("바늘 자국 지도: 단추 +5.");
    }
    return messages.join(" ");
  }

  addRadialEffect(x, y, radius, color) {
    this.radialEffects.push({
      x,
      y,
      radius,
      color,
      timer: 0.32,
      maxTimer: 0.32
    });
  }

  recordItemAcquired(item) {
    if (!item) return;
    this.acquiredItems.unshift({
      name: item.name,
      description: item.description,
      type: item.type || "item"
    });
  }

  onEnemyKilled(enemy) {
    this.player.killCount += 1;
    if (enemy.dropLoot !== false) {
      this.dropSystem.spawnEnemyDrops(enemy, this);
    }
    enemy.encounterReward?.(this);

    if (this.player.itemEffects.suspiciousButtonPouch && Math.random() < 0.25) {
      this.player.coins += 1;
    }

    if (this.player.itemEffects.handfulNeedles && Math.random() < 0.18) {
      for (const other of this.enemies) {
        if (other === enemy || other.isDead) continue;
        const dist = Math.hypot(other.x - enemy.x, other.y - enemy.y);
        if (dist <= 90 + other.radius) {
          other.takeDamage(6, this);
        }
      }
      this.addRadialEffect(enemy.x, enemy.y, 90, "#f5efe4");
    }

    if (this.player.growthCurses.tangledThread && !this.player.growthCurses.tangledThreadComplete && this.player.killCount >= 20) {
      this.player.growthCurses.tangledThreadComplete = true;
      this.player.bindBurstChance += 0.2;
      this.message = "엉킨 실뭉치가 풀리며 속박의 힘을 얻었다.";
    }

    if (this.player.bindBurstChance > 0 && Math.random() < this.player.bindBurstChance) {
      for (const other of this.enemies) {
        const dist = Math.hypot(other.x - enemy.x, other.y - enemy.y);
        if (other !== enemy && dist < 120) {
          this.statusEffectSystem.apply(other, "bind", { game: this });
        }
      }
      this.addRadialEffect(enemy.x, enemy.y, 120, "#7ef0d6");
    }
  }

  draw() {
    this.renderer.draw(this.ctx, this);
  }
}
