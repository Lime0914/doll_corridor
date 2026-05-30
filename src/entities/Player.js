import { weapons } from "../data/weapons.js";
import { angleTo, clamp, normalize } from "../utils/math.js";

function cloneWeapon(weapon) {
  return {
    ...weapon,
    baseId: weapon.baseId || weapon.id,
    skill: {
      ...weapon.skill
    }
  };
}

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 16;
    this.maxHp = 10;
    this.hp = this.maxHp;
    this.speed = 220;
    this.attackMultiplier = 1;
    this.attackSpeedMultiplier = 1;
    this.skillCooldownMultiplier = 1;
    this.critChance = 0.05;
    this.critDamage = 1.6;
    this.damageTakenMultiplier = 1;
    this.bindBurstChance = 0;
    this.coins = 0;
    this.weaponSlots = [cloneWeapon(weapons[0]), null, null, null];
    this.currentWeaponIndex = 0;
    this.facingAngle = 0;
    this.dodgeCooldown = 1.2;
    this.dodgeTimer = 0;
    this.dodgeDuration = 0;
    this.dodgeVelocity = { x: 0, y: 0 };
    this.invulnerableTimer = 0;
    this.hitFlashTimer = 0;
    this.slowTimer = 0;
    this.slowMultiplier = 1;
    this.guardToken = false;
    this.roomAttackMultiplier = 1;
    this.roomSpeedMultiplier = 1;
    this.roomCritChanceBonus = 0;
    this.battleReadyTimer = 0;
    this.battleReadyFirstHit = false;
    this.battleReadyDamageReduction = false;
    this.mirrorShardCooldown = 0;
    this.activeItem = null;
    this.nextRoomEnemySlow = 0;
    this.itemEffects = {};
    this.activeItemCooldown = 0;
    this.killCount = 0;
    this.growthCurses = {};
    this.redThreadStacks = 0;
    this.weaponSwapBoostTimer = 0;
    this.activeAttackSpeedTimer = 0;
    this.overheatSlowPending = false;
    this.dashAttackBoostTimer = 0;
    this.snappedPatternCooldown = 0;
  }

  get currentWeapon() {
    return this.weaponSlots[this.currentWeaponIndex];
  }

  hasWeapon(weaponId) {
    return this.weaponSlots.some((weapon) => weapon && (weapon.id === weaponId || weapon.baseId === weaponId));
  }

  equipWeapon(weapon) {
    if (this.hasWeapon(weapon.id)) {
      return "이미 보유 중";
    }

    const nextWeapon = cloneWeapon(weapon);

    const emptyIndex = this.weaponSlots.findIndex((slot) => !slot);
    if (emptyIndex !== -1) {
      this.weaponSlots[emptyIndex] = nextWeapon;
      this.currentWeaponIndex = emptyIndex;
      return "빈 슬롯에 장착";
    }

    this.weaponSlots[this.currentWeaponIndex] = nextWeapon;
    return "현재 슬롯과 교체";
  }

  update(deltaTime, game) {
    this.facingAngle = angleTo(this, game.input.mouse);
    this.dodgeTimer = Math.max(0, this.dodgeTimer - deltaTime);
    this.dodgeDuration = Math.max(0, this.dodgeDuration - deltaTime);
    this.invulnerableTimer = Math.max(0, this.invulnerableTimer - deltaTime);
    this.hitFlashTimer = Math.max(0, this.hitFlashTimer - deltaTime);
    this.slowTimer = Math.max(0, this.slowTimer - deltaTime);
    this.battleReadyTimer = Math.max(0, this.battleReadyTimer - deltaTime);
    this.mirrorShardCooldown = Math.max(0, this.mirrorShardCooldown - deltaTime);
    this.activeItemCooldown = Math.max(0, this.activeItemCooldown - deltaTime);
    this.weaponSwapBoostTimer = Math.max(0, this.weaponSwapBoostTimer - deltaTime);
    this.dashAttackBoostTimer = Math.max(0, this.dashAttackBoostTimer - deltaTime);
    this.snappedPatternCooldown = Math.max(0, this.snappedPatternCooldown - deltaTime);
    if (this.activeAttackSpeedTimer > 0) {
      this.activeAttackSpeedTimer = Math.max(0, this.activeAttackSpeedTimer - deltaTime);
      if (this.activeAttackSpeedTimer <= 0 && this.overheatSlowPending) {
        this.overheatSlowPending = false;
        this.applySlow(3, 0.9);
      }
    }

    const previousWeaponIndex = this.currentWeaponIndex;
    for (let index = 0; index < this.weaponSlots.length; index += 1) {
      if (game.input.wasPressed(String(index + 1)) && this.weaponSlots[index]) {
        this.currentWeaponIndex = index;
      }
    }
    if (this.currentWeaponIndex !== previousWeaponIndex && this.itemEffects.boundWrist) {
      this.weaponSwapBoostTimer = 2;
    }

    const move = {
      x: (game.input.isDown("d") ? 1 : 0) - (game.input.isDown("a") ? 1 : 0),
      y: (game.input.isDown("s") ? 1 : 0) - (game.input.isDown("w") ? 1 : 0)
    };
    const normalized = normalize(move.x, move.y);

    if ((game.input.wasPressed(" ") || game.input.wasPressed("shift")) && this.dodgeTimer <= 0 && (normalized.x || normalized.y)) {
      this.dodgeTimer = this.dodgeCooldown;
      this.dodgeDuration = 0.16;
      this.invulnerableTimer = 0.24;
      this.dodgeVelocity = {
        x: normalized.x * 560,
        y: normalized.y * 560
      };
      if (this.itemEffects.sewingOil) {
        this.dashAttackBoostTimer = 1;
      }
    }

    const redThreadSpeed = 1 + (this.redThreadStacks || 0) * 0.03;
    const speedScale = (this.slowTimer > 0 ? this.slowMultiplier : 1) * this.roomSpeedMultiplier * redThreadSpeed;
    const velocity =
      this.dodgeDuration > 0
        ? this.dodgeVelocity
        : {
            x: normalized.x * this.speed * speedScale,
            y: normalized.y * this.speed * speedScale
          };

    this.x += velocity.x * deltaTime;
    this.y += velocity.y * deltaTime;

    const bounds = game.roomBounds;
    this.x = clamp(this.x, bounds.left + this.radius, bounds.right - this.radius);
    this.y = clamp(this.y, bounds.top + this.radius, bounds.bottom - this.radius);
  }

  takeDamage(amount, game = null, source = null) {
    if (this.invulnerableTimer > 0 || this.hp <= 0) return false;
    if (this.guardToken) {
      this.guardToken = false;
      this.invulnerableTimer = 0.45;
      this.hitFlashTimer = 0.12;
      return true;
    }
    let finalAmount = amount * this.damageTakenMultiplier;

    if (this.itemEffects.mirrorShard && this.mirrorShardCooldown <= 0) {
      finalAmount *= 0.5;
      this.mirrorShardCooldown = 12;
      if (game) {
        this.reflectDamage(game, source, amount);
        game.addRadialEffect(this.x, this.y, 82, "#d8ccff");
      }
    }

    if (this.itemEffects.rustedBadge && this.battleReadyTimer > 0) {
      finalAmount *= 0.8;
    }

    if (this.battleReadyDamageReduction && this.battleReadyTimer > 0) {
      finalAmount *= 0.7;
      this.battleReadyDamageReduction = false;
    }

    if (this.itemEffects.rustedThimble && Math.random() < 0.2) {
      finalAmount *= 0.5;
      game?.addRadialEffect(this.x, this.y, 46, "#f5efe4");
    }

    this.hp -= Math.max(1, finalAmount);
    if (this.itemEffects.redThreadSpool && this.redThreadStacks > 0) {
      this.redThreadStacks -= 1;
    }
    this.invulnerableTimer = 0.65;
    this.hitFlashTimer = 0.22;

    if (game && this.itemEffects.halfShadow && Math.random() < 0.2) {
      this.createShadowBurst(game);
    }

    if (game && this.itemEffects.snappedPattern && this.snappedPatternCooldown <= 0) {
      this.snappedPatternCooldown = 8;
      this.createThreadBurst(game);
    }

    return true;
  }

  applySlow(duration, multiplier = 0.65) {
    this.slowMultiplier = this.slowTimer > 0 ? Math.min(this.slowMultiplier, multiplier) : multiplier;
    this.slowTimer = Math.max(this.slowTimer, duration);
  }

  getAttackSpeedMultiplier() {
    let multiplier = this.attackSpeedMultiplier;
    multiplier *= 1 + (this.redThreadStacks || 0) * 0.04;
    if (this.weaponSwapBoostTimer > 0) multiplier *= 1.2;
    if (this.activeAttackSpeedTimer > 0) multiplier *= 1.35;
    if (this.dashAttackBoostTimer > 0) multiplier *= 1.08;
    if (this.itemEffects.smallClothHeart) {
      if (this.hp <= 1) multiplier *= 1.28;
      else if (this.hp <= 2) multiplier *= 1.18;
    }
    return multiplier;
  }

  getCritChance() {
    let chance = this.critChance + this.roomCritChanceBonus;
    if (this.itemEffects.brokenMask && this.hp <= this.maxHp * 0.5) {
      chance += 0.12;
    }
    return chance;
  }

  getDamageMultiplier() {
    return this.attackMultiplier * this.roomAttackMultiplier;
  }

  resetRoomModifiers() {
    this.roomAttackMultiplier = 1;
    this.roomSpeedMultiplier = 1;
    this.roomCritChanceBonus = 0;
  }

  reflectDamage(game, source, amount) {
    const radius = 130;
    for (const enemy of game.enemies) {
      if (enemy.isDead) continue;
      const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
      if (dist > radius + enemy.radius) continue;
      const multiplier = enemy.id === "raised_actor" ? 0.5 : 1;
      enemy.takeDamage(amount * multiplier, game);
    }
  }

  createShadowBurst(game) {
    const radius = 60;
    for (const enemy of game.enemies) {
      if (enemy.isDead) continue;
      const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
      if (dist <= radius + enemy.radius) {
        enemy.takeDamage(8, game);
      }
    }
    game.addRadialEffect(this.x, this.y, radius, "#6f5f9e");
  }

  createThreadBurst(game) {
    const radius = 75;
    for (const enemy of game.enemies) {
      if (enemy.isDead) continue;
      const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
      if (dist <= radius + enemy.radius) {
        enemy.takeDamage(8, game);
      }
    }
    game.addRadialEffect(this.x, this.y, radius, "#7ef0d6");
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.invulnerableTimer > 0 ? 0.65 : 1;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.facingAngle);

    ctx.strokeStyle = "rgba(245, 239, 228, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-5, -34);
    ctx.lineTo(0, -18);
    ctx.moveTo(5, -34);
    ctx.lineTo(0, -18);
    ctx.stroke();

    const hitAlpha = this.hitFlashTimer / 0.22;
    ctx.fillStyle = hitAlpha > 0 ? `rgba(255, ${Math.floor(238 - hitAlpha * 126)}, ${Math.floor(228 - hitAlpha * 128)}, 1)` : "#f3eee4";
    ctx.strokeStyle = "#3e3448";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#261e2f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(25, 0);
    ctx.stroke();

    if (this.hitFlashTimer > 0) {
      ctx.strokeStyle = `rgba(255, 73, 92, ${hitAlpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 9 + (1 - hitAlpha) * 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
