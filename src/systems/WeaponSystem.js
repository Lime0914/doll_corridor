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
      const activeId = game.player.activeItem?.id;
      if (activeId === "old_music_box") this.useOldMusicBox(game);
      else if (activeId === "portable_needle_case") this.usePortableNeedleCase(game);
      else if (activeId === "tangled_thread_bomb") this.useTangledThreadBomb(game);
      else if (activeId === "overheated_handle") this.useOverheatedHandle(game);
      else {
        game.enemyProjectiles.length = 0;
        game.player.activeItemCooldown = 10;
        game.message = "검은 커튼이 잠깐 적의 투사체를 삼켰다.";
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

    if (player.itemEffects.tangledSpool) {
      if (enemy.statusEffects?.bind) damage *= 1.18;
      else if (enemy.statusEffects?.slow) damage *= 1.1;
    }

    if (player.itemEffects.oldCuttingBlade && enemy.hp / enemy.maxHp <= 0.2) {
      damage *= enemy.maxHp >= 240 || enemy.id === "raised_actor" || enemy.id === "madam_stitch" ? 1.1 : 1.25;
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

    if (weapon.id === "rusty_cutting_knife") {
      const end = pointAt(player, player.facingAngle, weapon.skill.range);
      for (const enemy of game.enemies) {
        if (circleNearLine(enemy, player, end, 20)) {
          this.applyPlayerDamage(enemy, this.rollDamage(player, weapon.skill.damage), game, "bleed");
        }
      }
      game.clearThreadZonesNear(player.x, player.y, weapon.skill.range * 0.35);
      game.attackEffects.push({
        type: "line",
        x: player.x,
        y: player.y,
        endX: end.x,
        endY: end.y,
        color: "rgba(255, 91, 109, 0.72)",
        timer: 0.2,
        maxTimer: 0.2
      });
    }

    if (weapon.id === "needle_gun") {
      const count = weapon.skill.count ?? 9;
      for (let index = 0; index < count; index += 1) {
        const offset = (index - (count - 1) / 2) * 0.14;
        game.projectiles.push(
          new Projectile({
            x: player.x,
            y: player.y,
            angle: player.facingAngle + offset,
            speed: 560 + Math.random() * 90,
            damage: this.rollDamage(player, weapon.skill.damage),
            radius: 4,
            owner: "player",
            statusEffect: "bleed",
            color: "#f5efe4",
            life: 1.25,
            maxDistance: 420
          })
        );
      }
      game.addRadialEffect(player.x, player.y, 70, "#f5efe4");
    }

    if (weapon.id === "thread_saw") {
      const end = pointAt(player, player.facingAngle, weapon.skill.range);
      for (const enemy of game.enemies) {
        if (circleNearLine(enemy, player, end, 16)) {
          this.applyPlayerDamage(enemy, this.rollDamage(player, weapon.skill.damage), game, "armor_break");
          game.statusEffectSystem.apply(enemy, "slow", {
            duration: weapon.skill.slowDuration ?? 4,
            speedMultiplier: 0.58
          });
        }
      }
      game.attackEffects.push({
        type: "line",
        x: player.x,
        y: player.y,
        endX: end.x,
        endY: end.y,
        color: "rgba(126, 240, 214, 0.78)",
        timer: 0.38,
        maxTimer: 0.38
      });
    }

    if (weapon.id === "large_rusty_needle") {
      const start = { x: player.x, y: player.y };
      const end = pointAt(player, player.facingAngle, weapon.skill.range);
      for (const enemy of game.enemies) {
        if (circleNearLine(enemy, start, end, 22)) {
          this.applyPlayerDamage(enemy, this.rollDamage(player, weapon.skill.damage), game, "bind");
        }
      }
      player.x = end.x;
      player.y = end.y;
      game.addRadialEffect(player.x, player.y, 54, "#f5efe4");
      game.attackEffects.push({
        type: "line",
        x: start.x,
        y: start.y,
        endX: end.x,
        endY: end.y,
        color: "rgba(245, 239, 228, 0.72)",
        timer: 0.18,
        maxTimer: 0.18
      });
    }

    if (weapon.id === "sewing_handle") {
      const hits = weapon.skill.hits ?? 6;
      const angle = player.facingAngle;
      for (let hit = 0; hit < hits; hit += 1) {
        for (const enemy of game.enemies) {
          if (!circleInArc(player, enemy, weapon.skill.range, angle, Math.PI * 0.82)) continue;
          this.applyPlayerDamage(enemy, this.rollDamage(player, weapon.skill.damage), game, "slow");
          if (hit === hits - 1) {
            enemy.x += Math.cos(angle) * 32;
            enemy.y += Math.sin(angle) * 32;
          }
        }
      }
      game.attackEffects.push({
        type: "arc",
        x: player.x,
        y: player.y,
        angle,
        range: weapon.skill.range,
        arc: Math.PI * 0.82,
        color: "rgba(217, 179, 107, 0.58)",
        timer: 0.28,
        maxTimer: 0.28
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

  usePortableNeedleCase(game) {
    const radius = 120;
    for (const enemy of game.enemies) {
      const dist = Math.hypot(enemy.x - game.player.x, enemy.y - game.player.y);
      if (!enemy.isDead && dist <= radius + enemy.radius) {
        this.applyPlayerDamage(enemy, 8, game, "bleed");
      }
    }
    game.player.activeItemCooldown = game.player.activeItem.cooldown;
    game.addRadialEffect(game.player.x, game.player.y, radius, "#f5efe4");
    game.message = "휴대용 바늘통이 쏟아져 주변 적에게 출혈을 남겼다.";
  }

  useTangledThreadBomb(game) {
    const target = pointAt(game.player, game.player.facingAngle, 145);
    const radius = 85;
    for (const enemy of game.enemies) {
      const dist = Math.hypot(enemy.x - target.x, enemy.y - target.y);
      if (!enemy.isDead && dist <= radius + enemy.radius) {
        this.applyPlayerDamage(enemy, 6, game);
        game.statusEffectSystem.apply(enemy, "slow", {
          duration: 5,
          speedMultiplier: 0.65
        });
      }
    }
    game.spawnThreadZone(target.x, target.y, radius, 5, {
      affectsPlayer: false,
      affectsEnemies: true,
      enemySlowMultiplier: 0.65,
      enemySlowDuration: 0.5
    });
    game.player.activeItemCooldown = game.player.activeItem.cooldown;
    game.addRadialEffect(target.x, target.y, radius, "#7ef0d6");
    game.message = "엉킨 실폭탄이 터져 적의 발을 묶었다.";
  }

  useOverheatedHandle(game) {
    game.player.activeAttackSpeedTimer = 5;
    game.player.overheatSlowPending = true;
    game.player.activeItemCooldown = game.player.activeItem.cooldown;
    game.addRadialEffect(game.player.x, game.player.y, 96, "#d9b36b");
    game.message = "과속 태엽이 감겼다. 잠시 공격속도가 크게 오른다.";
  }
}
