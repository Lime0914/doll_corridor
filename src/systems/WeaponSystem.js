import { circleInArc, circleNearLine } from "../collision.js";
import { Projectile } from "../entities/Projectile.js";
import { pointAt } from "../utils/math.js";

export class WeaponSystem {
  constructor() {
    this.attackCooldown = 0;
    this.skillCooldowns = new Map();
  }

  update(deltaTime, game) {
    this.attackCooldown = Math.max(0, this.attackCooldown - deltaTime);
    for (const [id, value] of this.skillCooldowns.entries()) {
      this.skillCooldowns.set(id, Math.max(0, value - deltaTime));
    }

    const weapon = game.player.currentWeapon;

    if (weapon && game.input.mouse.leftDown && this.attackCooldown <= 0) {
      this.basicAttack(game);
    }

    if (weapon && (game.input.mouse.rightPressed || game.input.wasPressed("e")) && this.getSkillCooldown(weapon) <= 0) {
      this.useSkill(game);
    }

    if (game.input.wasPressed("q") && game.player.activeItemCooldown <= 0) {
      game.enemyProjectiles.length = 0;
      if (game.player.activeItem?.id === "old_music_box") {
        this.useOldMusicBox(game);
      } else {
        game.enemyProjectiles.length = 0;
        game.player.activeItemCooldown = 10;
        game.message = "검은 커튼이 적 탄환을 삼켰다.";
      }
    }
  }

  getSkillCooldown(weapon) {
    if (!weapon) return 0;
    return this.skillCooldowns.get(weapon.id) || 0;
  }

  setSkillCooldown(player, weapon) {
    this.skillCooldowns.set(weapon.id, weapon.skill.cooldown * player.skillCooldownMultiplier);
  }

  rollDamage(player, baseDamage) {
    let damage = baseDamage * player.getDamageMultiplier();
    if (Math.random() < player.getCritChance()) {
      damage *= player.critDamage;
    }
    return damage;
  }

  applyPlayerDamage(enemy, baseDamage, game, statusEffect = null) {
    const player = game.player;
    let damage = baseDamage;
    if (player.battleReadyFirstHit) {
      damage += 5;
      player.battleReadyFirstHit = false;
      game.addRadialEffect(enemy.x, enemy.y, 54, "#d9b36b");
    }

    enemy.takeDamage(damage, game, statusEffect);
    game.applyPlayerOnHitEffects(enemy);
  }

  basicAttack(game) {
    const { player } = game;
    const weapon = player.currentWeapon;
    if (!weapon) return;
    this.attackCooldown = weapon.cooldown / player.getAttackSpeedMultiplier();

    if (weapon.type === "melee" || weapon.type === "heavy_melee") {
      const damage = this.rollDamage(player, weapon.damage);
      for (const enemy of game.enemies) {
        if (circleInArc(player, enemy, weapon.range, player.facingAngle, weapon.arc)) {
          this.applyPlayerDamage(enemy, damage, game, weapon.statusEffect);
        }
      }
      if ((weapon.baseId || weapon.id) === "puppeteer_scissors") {
        game.clearThreadZonesNear(player.x, player.y, weapon.range);
      }
      game.attackEffects.push({
        type: "arc",
        x: player.x,
        y: player.y,
        angle: player.facingAngle,
        range: weapon.range,
        arc: weapon.arc,
        color: weapon.type === "heavy_melee" ? "rgba(217, 179, 107, 0.45)" : "rgba(232, 222, 208, 0.42)",
        timer: 0.13,
        maxTimer: 0.13
      });
      return;
    }

    const radius = weapon.type === "magic" ? 8 : 5;
    game.projectiles.push(
      new Projectile({
        x: player.x + Math.cos(player.facingAngle) * 22,
        y: player.y + Math.sin(player.facingAngle) * 22,
        angle: player.facingAngle,
        speed: weapon.projectileSpeed,
        damage: this.rollDamage(player, weapon.damage),
        radius,
        owner: "player",
        statusEffect: weapon.statusEffect || null,
        color: weapon.color,
        maxDistance: weapon.projectileRange ?? null
      })
    );
  }

  useSkill(game) {
    const { player } = game;
    const weapon = player.currentWeapon;
    if (!weapon) return;
    this.setSkillCooldown(player, weapon);

    if (weapon.id === "thread_knife") {
      const end = pointAt(player, player.facingAngle, weapon.skill.range);
      for (const enemy of game.enemies) {
        if (circleNearLine(enemy, player, end, 18)) {
          this.applyPlayerDamage(enemy, this.rollDamage(player, weapon.skill.damage), game, "bleed");
        }
      }
      game.attackEffects.push({
        type: "line",
        x: player.x,
        y: player.y,
        endX: end.x,
        endY: end.y,
        color: "rgba(245, 239, 228, 0.75)",
        timer: 0.16,
        maxTimer: 0.16
      });
    }

    if (weapon.id === "thread_bow") {
      game.projectiles.push(
        new Projectile({
          x: player.x,
          y: player.y,
          angle: player.facingAngle,
          speed: 600,
          damage: this.rollDamage(player, weapon.skill.damage),
          radius: 8,
          owner: "player",
          statusEffect: null,
          color: "#7ef0d6",
          life: 2,
          maxDistance: 650,
          impactEffect: {
            type: "bindBurst",
            radius: weapon.skill.bindRadius ?? 72,
            duration: weapon.skill.bindDuration ?? 2
          }
        })
      );
    }

    if (weapon.id === "wax_staff") {
      game.projectiles.push(
        new Projectile({
          x: player.x,
          y: player.y,
          angle: player.facingAngle,
          speed: 360,
          damage: this.rollDamage(player, weapon.damage),
          radius: 10,
          owner: "player",
          statusEffect: "burn",
          color: weapon.color,
          life: 2,
          maxDistance: 460,
          impactEffect: {
            type: "fireArea",
            radius: weapon.skill.radius,
            duration: weapon.skill.duration,
            damagePerSecond: weapon.skill.damagePerSecond * player.attackMultiplier
          }
        })
      );
    }

    if (weapon.id === "puppeteer_scissors") {
      for (const enemy of game.enemies) {
        if (!circleInArc(player, enemy, 125, player.facingAngle, Math.PI * 1.15)) continue;
        const canExecute = enemy.hp / enemy.maxHp <= weapon.skill.executeThreshold && enemy.id !== "raised_actor";
        this.applyPlayerDamage(enemy, canExecute ? enemy.hp + 1 : weapon.skill.bossDamage, game, "armor_break");
      }
      game.clearThreadZonesNear(player.x, player.y, 125);
      game.attackEffects.push({
        type: "arc",
        x: player.x,
        y: player.y,
        angle: player.facingAngle,
        range: 125,
        arc: Math.PI * 1.15,
        color: "rgba(255, 214, 125, 0.5)",
        timer: 0.22,
        maxTimer: 0.22
      });
    }
  }

  useOldMusicBox(game) {
    const duration = game.player.hp <= 2 ? 5 : 4;
    for (const enemy of game.enemies) {
      game.statusEffectSystem.apply(enemy, "slow", {
        duration,
        speedMultiplier: 0.65
      });
    }
    for (const projectile of game.enemyProjectiles) {
      projectile.vx *= 0.8;
      projectile.vy *= 0.8;
    }
    game.player.activeItemCooldown = 28;
    game.addRadialEffect(game.player.x, game.player.y, 150, "#9edaff");
    game.message = `낡은 오르골이 ${duration}초 동안 회랑의 박자를 늦췄다.`;
  }
}
