import { circleInArc, circlesCollide, circleNearLine } from "../collision.js";
import { Projectile } from "./Projectile.js";
import { clamp, direction, distance, pointAt } from "../utils/math.js";

export class Enemy {
  constructor(data, x, y) {
    Object.assign(this, data);
    this.x = x;
    this.y = y;
    this.maxHp = data.hp;
    this.hp = data.hp;
    this.radius = data.radius || 16;
    this.statusEffects = {};
    this.isDead = false;
    this.isExploding = false;
    this.explosionTimer = 0;
    this.contactTimer = 0;
    this.hitFlash = 0;
    this.aiTimer = Math.random();
    this.dashState = "idle";
    this.dashDirection = { x: 0, y: 0 };
    this.laserState = "cooldown";
    this.laserTimer = 1.2 + Math.random();
    this.laserAngle = 0;
    this.laserLockTimer = 0;
    this.laserHitPlayer = false;
    this.patternAction = null;
    this.zoneTimer = 1.6 + Math.random();
    this.burstCount = 0;
    this.overheated = false;
  }

  update(deltaTime, game) {
    if (this.isDead) return;
    this.hitFlash = Math.max(0, this.hitFlash - deltaTime);
    this.contactTimer = Math.max(0, this.contactTimer - deltaTime);
    game.statusEffectSystem.update(this, deltaTime, game);

    if (this.isExploding) {
      this.updateExplosion(deltaTime, game);
      return;
    }

    if (!this.isBound()) {
      if (this.behavior === "chase") this.updateChase(deltaTime, game);
      if (this.behavior === "dash") this.updateDash(deltaTime, game);
      if (this.behavior === "ranged") this.updateRanged(deltaTime, game);
      if (this.behavior === "explode_on_death") this.updateChase(deltaTime, game, 0.72);
      if (this.behavior === "laser") this.updateLaser(deltaTime, game);
      if (this.behavior === "needle_rat") this.updateNeedleRat(deltaTime, game);
      if (this.behavior === "thread_spool") this.updateThreadSpool(deltaTime, game);
      if (this.behavior === "rusty_scissor") this.updateRustyScissor(deltaTime, game);
      if (this.behavior === "sewing_turret") this.updateSewingTurret(deltaTime, game);
    }

    this.keepInsideRoom(game);
    this.tryTouchPlayer(game);
  }

  updateChase(deltaTime, game, speedMultiplier = 1) {
    const dir = direction(this, game.player);
    const speed = this.getMoveSpeed();
    this.x += dir.x * speed * speedMultiplier * deltaTime;
    this.y += dir.y * speed * speedMultiplier * deltaTime;
  }

  updateDash(deltaTime, game) {
    this.aiTimer -= deltaTime;
    if (this.dashState === "idle" && distance(this, game.player) < 330 && this.aiTimer <= 0) {
      this.dashState = "aim";
      this.aiTimer = 0.55;
      this.dashDirection = direction(this, game.player);
    }

    if (this.dashState === "aim" && this.aiTimer <= 0) {
      this.dashState = "dash";
      this.aiTimer = 0.38;
    }

    if (this.dashState === "dash") {
      const dashSpeed = 470 * (this.statusEffects.slow?.speedMultiplier ?? 1);
      this.x += this.dashDirection.x * dashSpeed * deltaTime;
      this.y += this.dashDirection.y * dashSpeed * deltaTime;
      if (this.aiTimer <= 0) {
        this.dashState = "idle";
        this.aiTimer = 1.15;
      }
    }

    if (this.dashState === "idle") {
      const dir = direction(this, game.player);
      const speed = this.getMoveSpeed();
      this.x += dir.x * speed * 0.45 * deltaTime;
      this.y += dir.y * speed * 0.45 * deltaTime;
    }
  }

  updateRanged(deltaTime, game) {
    const dist = distance(this, game.player);
    const dir = direction(this, game.player);
    if (dist < 190) {
      const speed = this.getMoveSpeed();
      this.x -= dir.x * speed * deltaTime;
      this.y -= dir.y * speed * deltaTime;
    } else if (dist > 280) {
      const speed = this.getMoveSpeed();
      this.x += dir.x * speed * deltaTime;
      this.y += dir.y * speed * deltaTime;
    }

    this.aiTimer -= deltaTime;
    if (this.aiTimer <= 0) {
      const angle = Math.atan2(game.player.y - this.y, game.player.x - this.x);
      game.enemyProjectiles.push(
        new Projectile({
          x: this.x,
          y: this.y,
          angle,
          speed: 260,
          damage: this.damage,
          radius: 6,
          owner: "enemy",
          color: "#ffb24f",
          life: 3
        })
      );
      this.aiTimer = 1.55;
    }
  }

  updateLaser(deltaTime, game) {
    this.laserTimer -= deltaTime;
    if (this.laserState === "cooldown") {
      const dir = direction(this, game.player);
      const speed = this.getMoveSpeed();
      this.x += dir.x * speed * 0.5 * deltaTime;
      this.y += dir.y * speed * 0.5 * deltaTime;
      if (this.laserTimer <= 0) {
        this.laserState = "aim";
        this.laserTimer = 1.15;
        this.laserLockTimer = 0.45;
        this.laserAngle = Math.atan2(game.player.y - this.y, game.player.x - this.x);
      }
    } else if (this.laserState === "aim") {
      this.laserLockTimer -= deltaTime;
      if (this.laserLockTimer > 0) {
        this.laserAngle = Math.atan2(game.player.y - this.y, game.player.x - this.x);
      }
      if (this.laserTimer <= 0) {
        this.laserState = "fire";
        this.laserTimer = 0.24;
        this.laserHitPlayer = false;
      }
    } else if (this.laserState === "fire") {
      const end = pointAt(this, this.laserAngle, 900);
      if (!this.laserHitPlayer && circleNearLine(game.player, this, end, 5)) {
        game.player.takeDamage(this.damage, game, this);
        this.laserHitPlayer = true;
      }
      if (this.laserTimer <= 0) {
        this.laserState = "cooldown";
        this.laserTimer = 2.3;
      }
    }
  }

  updateNeedleRat(deltaTime, game) {
    this.aiTimer -= deltaTime;
    const dir = direction(this, game.player);
    if (this.dashState === "idle" && this.aiTimer <= 0) {
      this.dashState = "aim";
      this.aiTimer = 0.4;
      this.dashDirection = dir;
      game.attackEffects.push({
        type: "line",
        x: this.x,
        y: this.y,
        endX: this.x + dir.x * 130,
        endY: this.y + dir.y * 130,
        color: "rgba(245, 239, 228, 0.3)",
        timer: 0.4,
        maxTimer: 0.4
      });
    }

    if (this.dashState === "aim" && this.aiTimer <= 0) {
      this.dashState = "dash";
      this.aiTimer = 0.28;
    }

    if (this.dashState === "dash") {
      const speed = 460 * (this.statusEffects.slow?.speedMultiplier ?? 1);
      this.x += this.dashDirection.x * speed * deltaTime;
      this.y += this.dashDirection.y * speed * deltaTime;
      if (this.aiTimer <= 0) {
        this.dashState = "idle";
        this.aiTimer = 1.7;
      }
      return;
    }

    if (this.dashState === "idle") {
      this.x += dir.x * this.getMoveSpeed() * 0.42 * deltaTime;
      this.y += dir.y * this.getMoveSpeed() * 0.42 * deltaTime;
    }
  }

  updateThreadSpool(deltaTime, game) {
    this.aiTimer -= deltaTime;
    this.zoneTimer -= deltaTime;
    this.updateRangedPosition(deltaTime, game, 190, 310);

    if (this.aiTimer <= 0) {
      const angle = Math.atan2(game.player.y - this.y, game.player.x - this.x);
      game.enemyProjectiles.push(
        new Projectile({
          x: this.x,
          y: this.y,
          angle,
          speed: 230,
          damage: 1,
          radius: 7,
          owner: "enemy",
          statusEffect: "slow_player",
          color: "#7ef0d6",
          life: 3
        })
      );
      this.aiTimer = 3;
      game.message = `${this.name}이 묶는 실을 쏘았다.`;
    }

    if (this.zoneTimer <= 0) {
      game.spawnThreadZone(game.player.x, game.player.y, 55, 6);
      this.zoneTimer = 5;
    }
  }

  updateRustyScissor(deltaTime, game) {
    if (this.patternAction) {
      this.updateScissorAction(deltaTime, game);
      return;
    }

    const dist = distance(this, game.player);
    this.updateChase(deltaTime, game, dist > 112 ? 0.75 : 0.2);
    this.aiTimer -= deltaTime;
    if (this.aiTimer > 0) return;

    if (this.hp / this.maxHp <= 0.5 && Math.random() < 0.35) {
      this.startScissorXCut(game);
    } else {
      this.startScissorArc(game);
    }
  }

  startScissorArc(game) {
    const angle = Math.atan2(game.player.y - this.y, game.player.x - this.x);
    this.patternAction = { id: "scissor_arc", timer: 0.6, angle };
    this.aiTimer = 2.8;
    game.attackEffects.push({
      type: "arc",
      x: this.x,
      y: this.y,
      angle,
      range: 95,
      arc: (110 * Math.PI) / 180,
      color: "rgba(217, 179, 107, 0.28)",
      timer: 0.6,
      maxTimer: 0.6
    });
  }

  startScissorXCut(game) {
    this.patternAction = { id: "scissor_x", timer: 0.8, x: game.player.x, y: game.player.y };
    this.aiTimer = 5;
    for (const angle of [Math.PI / 4, -Math.PI / 4]) {
      game.attackEffects.push({
        type: "line",
        x: game.player.x - Math.cos(angle) * 150,
        y: game.player.y - Math.sin(angle) * 150,
        endX: game.player.x + Math.cos(angle) * 150,
        endY: game.player.y + Math.sin(angle) * 150,
        color: "rgba(217, 179, 107, 0.38)",
        timer: 0.8,
        maxTimer: 0.8
      });
    }
  }

  updateScissorAction(deltaTime, game) {
    this.patternAction.timer -= deltaTime;
    if (this.patternAction.timer > 0) return;

    const action = this.patternAction;
    this.patternAction = null;
    if (action.id === "scissor_arc" && circleInArc(this, game.player, 95, action.angle, (110 * Math.PI) / 180)) {
      game.player.takeDamage(1, game, this);
    }
    if (action.id === "scissor_x") {
      for (const angle of [Math.PI / 4, -Math.PI / 4]) {
        const start = { x: action.x - Math.cos(angle) * 150, y: action.y - Math.sin(angle) * 150 };
        const end = { x: action.x + Math.cos(angle) * 150, y: action.y + Math.sin(angle) * 150 };
        if (circleNearLine(game.player, start, end, 14)) {
          game.player.takeDamage(1, game, this);
          break;
        }
      }
      game.addRadialEffect(action.x, action.y, 48, "#d9b36b");
    }
  }

  updateSewingTurret(deltaTime, game) {
    if (this.patternAction) {
      this.updateTurretAction(deltaTime, game);
      return;
    }

    if (this.elitePattern && !this.overheated && this.hp / this.maxHp <= 0.5) {
      this.overheated = true;
      this.aiTimer = 0.2;
      this.zoneTimer = 5;
      game.message = `${this.name}가 과열된 박자로 떨린다.`;
    }

    this.aiTimer -= deltaTime;
    this.zoneTimer -= deltaTime;

    if (this.zoneTimer <= 0) {
      this.startTurretLine(game);
      this.zoneTimer = this.elitePattern ? 4.5 : 5;
      return;
    }

    if (this.aiTimer <= 0) {
      this.fireTurretNeedles(game);
      this.burstCount += 1;
      const interval = this.elitePattern && this.overheated ? 0.45 : 0.7;
      this.aiTimer = this.burstCount % 3 === 0 ? 1.2 : interval;
    }
  }

  fireTurretNeedles(game) {
    const baseAngle = Math.atan2(game.player.y - this.y, game.player.x - this.x);
    const angles = this.elitePattern ? [baseAngle - 0.22, baseAngle, baseAngle + 0.22] : [baseAngle];
    for (const angle of angles) {
      game.enemyProjectiles.push(
        new Projectile({
          x: this.x,
          y: this.y,
          angle,
          speed: 310,
          damage: 1,
          radius: 5,
          owner: "enemy",
          color: "#f5efe4",
          life: 3
        })
      );
    }
  }

  startTurretLine(game) {
    const count = this.elitePattern ? 2 : 1;
    this.patternAction = { id: "turret_line", timer: 0.8, lines: [] };
    for (let index = 0; index < count; index += 1) {
      const angle = Math.atan2(game.player.y - this.y, game.player.x - this.x) + (index - (count - 1) / 2) * 0.45;
      const start = { x: this.x, y: this.y };
      const end = pointAt(this, angle, 420);
      this.patternAction.lines.push({ start, end });
      game.attackEffects.push({
        type: "line",
        x: start.x,
        y: start.y,
        endX: end.x,
        endY: end.y,
        color: "rgba(245, 239, 228, 0.32)",
        timer: 0.8,
        maxTimer: 0.8
      });
    }
  }

  updateTurretAction(deltaTime, game) {
    this.patternAction.timer -= deltaTime;
    if (this.patternAction.timer > 0) return;

    for (const line of this.patternAction.lines) {
      if (circleNearLine(game.player, line.start, line.end, 12)) {
        game.player.takeDamage(1, game, this);
        break;
      }
    }
    this.patternAction = null;
  }

  updateRangedPosition(deltaTime, game, minDistance, maxDistance) {
    const dist = distance(this, game.player);
    const dir = direction(this, game.player);
    if (dist < minDistance) {
      this.x -= dir.x * this.getMoveSpeed() * deltaTime;
      this.y -= dir.y * this.getMoveSpeed() * deltaTime;
    } else if (dist > maxDistance) {
      this.x += dir.x * this.getMoveSpeed() * deltaTime;
      this.y += dir.y * this.getMoveSpeed() * deltaTime;
    }
  }

  updateExplosion(deltaTime, game) {
    this.explosionTimer -= deltaTime;
    if (this.explosionTimer <= 0) {
      game.addRadialEffect(this.x, this.y, 92, "#f05d63");
      game.damagePlayerInCircle(this.x, this.y, 92, this.damage);
      for (const enemy of game.enemies) {
        if (enemy === this || enemy.isDead) continue;
        const dist = distance(this, enemy);
        if (dist <= 92 + enemy.radius) {
          enemy.takeDamage(10, game, "burn");
        }
      }
      this.die(game);
    }
  }

  keepInsideRoom(game) {
    const bounds = game.roomBounds;
    this.x = clamp(this.x, bounds.left + this.radius, bounds.right - this.radius);
    this.y = clamp(this.y, bounds.top + this.radius, bounds.bottom - this.radius);
  }

  tryTouchPlayer(game) {
    if (this.contactTimer <= 0 && !this.isExploding && circlesCollide(this, game.player)) {
      if (game.player.takeDamage(this.damage, game, this)) {
        this.contactTimer = 0.9;
      }
    }
  }

  isBound() {
    return Boolean(this.statusEffects.bind);
  }

  getMoveSpeed() {
    return this.speed * (this.statusEffects.slow?.speedMultiplier ?? 1);
  }

  takeDamage(amount, game, statusEffect = null) {
    if (this.isDead || this.isExploding) return;
    const armorMultiplier = this.statusEffects.armor_break ? 1.25 : 1;
    const weakMarkMultiplier = this.statusEffects.weak_mark ? (this.id === "raised_actor" ? 1.1 : 1.2) : 1;
    this.hp -= amount * armorMultiplier * weakMarkMultiplier;
    this.hitFlash = 0.12;

    if (statusEffect) {
      game.statusEffectSystem.apply(this, statusEffect, { game });
    }

    if (this.hp <= 0) {
      if (this.behavior === "explode_on_death") {
        this.hp = 0;
        this.isExploding = true;
        this.explosionTimer = 0.75;
      } else {
        this.die(game);
      }
    }
  }

  die(game) {
    if (this.isDead) return;
    if (this.id === "needle_rat_doll") {
      game.spawnNeedleTrap(this.x, this.y, { warningTime: 0.25, radius: 26 });
    }
    this.isDead = true;
    game.onEnemyKilled(this);
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.laserState === "aim" || this.laserState === "fire") {
      const length = 900;
      ctx.rotate(this.laserAngle);
      const locked = this.laserState === "aim" && this.laserLockTimer <= 0;
      ctx.strokeStyle =
        this.laserState === "fire"
          ? "rgba(255, 69, 89, 0.88)"
          : locked
            ? "rgba(255, 214, 125, 0.62)"
            : "rgba(255, 69, 89, 0.28)";
      ctx.lineWidth = this.laserState === "fire" ? 6 : locked ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(length, 0);
      ctx.stroke();
      ctx.rotate(-this.laserAngle);
    }

    if (this.dashState === "aim") {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(this.dashDirection.x * 82, this.dashDirection.y * 82);
      ctx.stroke();
    }

    const scale = this.isExploding ? 1 + (0.75 - this.explosionTimer) * 0.7 : 1;
    ctx.scale(scale, scale);
    ctx.fillStyle = this.hitFlash > 0 ? "#ffffff" : this.color;
    ctx.strokeStyle = this.statusEffects.bind ? "#7ef0d6" : this.statusEffects.slow ? "#9edaff" : "#272333";
    ctx.lineWidth = 3;

    if (this.behavior === "dash") {
      ctx.beginPath();
      ctx.moveTo(this.radius + 7, 0);
      ctx.lineTo(-this.radius, -this.radius * 0.8);
      ctx.lineTo(-this.radius, this.radius * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const barWidth = this.radius * 2;
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.fillRect(-barWidth / 2, -this.radius - 11, barWidth, 4);
    ctx.fillStyle = "#e3646a";
    ctx.fillRect(-barWidth / 2, -this.radius - 11, barWidth * Math.max(0, this.hp / this.maxHp), 4);

    if (this.statusEffects.bleed || this.statusEffects.burn || this.statusEffects.armor_break || this.statusEffects.slow) {
      ctx.fillStyle = this.statusEffects.slow ? "#9edaff" : this.statusEffects.burn ? "#f5a65b" : "#ff5b6d";
      ctx.beginPath();
      ctx.arc(0, this.radius + 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
