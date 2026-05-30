import { Enemy } from "./Enemy.js";
import { enemies } from "../data/enemies.js";
import { circleInArc } from "../collision.js";
import { clamp, direction, distance, pointAt } from "../utils/math.js";

const ragDoll = enemies.find((enemy) => enemy.id === "rag_doll");
const REVIVE_DURATION = 2.25;

export class Boss extends Enemy {
  constructor(x, y) {
    super(
      {
        id: "raised_actor",
        name: "막 오른 배우",
        hp: 520,
        speed: 70,
        damage: 2,
        radius: 42,
        behavior: "boss",
        color: "#8f6fb7"
      },
      x,
      y
    );
    this.patternTimer = 1.2;
    this.pattern = "idle";
    this.patternDuration = 0;
    this.dashDirection = { x: 0, y: 0 };
    this.swingAngle = 0;
    this.swingRange = 118;
    this.swingArc = Math.PI * 1.05;
    this.swingRecoveryTime = 0.16;
    this.slamHit = false;
    this.slamRadius = 118;
    this.dashSpeed = 390;
    this.dashDuration = 0.52;
    this.enraged = false;
    this.invulnerable = false;
    this.reviveTimer = 0;
    this.lastPattern = null;
    this.swingChainRemaining = 0;
  }

  update(deltaTime, game) {
    this.hitFlash = Math.max(0, this.hitFlash - deltaTime);

    if (this.pattern === "reviving") {
      this.updateRevival(deltaTime, game);
      return;
    }

    game.statusEffectSystem.update(this, deltaTime, game);
    this.patternTimer -= deltaTime;
    this.patternDuration -= deltaTime;

    if (this.pattern === "dashWindup" && this.patternDuration <= 0) {
      this.pattern = "dash";
      this.patternDuration = this.dashDuration;
    }

    if (this.pattern === "dash") {
      const dashSpeed = this.dashSpeed * (this.statusEffects.slow?.speedMultiplier ?? 1);
      this.x += this.dashDirection.x * dashSpeed * deltaTime;
      this.y += this.dashDirection.y * dashSpeed * deltaTime;
      if (this.patternDuration <= 0) {
        this.pattern = "idle";
      }
    }

    if (this.pattern === "swing" && this.patternDuration <= this.swingRecoveryTime && !this.swingHit) {
      if (circleInArc(this, game.player, this.swingRange, this.swingAngle, this.swingArc)) {
        game.player.takeDamage(this.damage, game, this);
      }
      this.addSwingSlashEffect(game);
      this.swingHit = true;
    }

    if (this.pattern === "swing" && this.patternDuration <= 0) {
      if (this.swingChainRemaining > 0) {
        this.swingChainRemaining -= 1;
        this.startSwing(game, { chained: true });
        return;
      }
      this.pattern = "idle";
    }

    if (this.pattern === "slam" && this.patternDuration < 0.18 && !this.slamHit) {
      this.slamHit = true;
      game.damagePlayerInCircle(this.x, this.y, this.slamRadius, this.damage);
      game.addRadialEffect(this.x, this.y, this.slamRadius, "#ff5263");
    }

    if (this.pattern === "slam" && this.patternDuration <= 0) {
      this.pattern = "idle";
    }

    if (this.patternTimer <= 0 && this.pattern === "idle") {
      this.choosePattern(game);
    }

    if (this.pattern === "idle" && distance(this, game.player) > 160) {
      const dir = direction(this, game.player);
      const speed = this.getMoveSpeed();
      this.x += dir.x * speed * deltaTime;
      this.y += dir.y * speed * deltaTime;
    }

    this.keepInsideRoom(game);
    this.tryTouchPlayer(game);
  }

  updateRevival(deltaTime, game) {
    this.reviveTimer -= deltaTime;
    const progress = clamp(1 - this.reviveTimer / REVIVE_DURATION, 0, 1);
    this.hp = this.maxHp * progress;

    if (this.reviveTimer <= 0) {
      this.hp = this.maxHp;
      this.invulnerable = false;
      this.pattern = "idle";
      this.patternTimer = 0.55;
      this.speed = 88;
      this.damage = 2.5;
      this.color = "#c94f7a";
      game.message = "실이 다시 묶이며 배우가 거칠게 움직인다.";
      game.addRadialEffect(this.x, this.y, 190, "#ff5b8a");
    }
  }

  takeDamage(amount, game, statusEffect = null) {
    if (this.isDead || this.isExploding || this.invulnerable) return;
    const armorMultiplier = this.statusEffects.armor_break ? 1.25 : 1;
    const weakMarkMultiplier = this.statusEffects.weak_mark ? 1.1 : 1;
    this.hp -= amount * armorMultiplier * weakMarkMultiplier;
    this.hitFlash = 0.12;

    if (statusEffect) {
      game.statusEffectSystem.apply(this, statusEffect, { game });
    }

    if (this.hp <= 0) {
      if (!this.enraged) {
        this.startRevival(game);
      } else {
        this.die(game);
      }
    }
  }

  startRevival(game) {
    this.enraged = true;
    this.invulnerable = true;
    this.pattern = "reviving";
    this.reviveTimer = REVIVE_DURATION;
    this.patternTimer = REVIVE_DURATION;
    this.patternDuration = REVIVE_DURATION;
    this.hp = 0;
    this.statusEffects = {};
    this.swingHit = false;
    this.slamHit = false;
    game.attackEffects = [];
    game.spotlights = [];
    game.addRadialEffect(this.x, this.y, 160, "#d9b36b");
    game.message = "배우가 무대 중앙에서 멈춰 서고 실이 다시 감긴다.";
  }

  choosePattern(game) {
    const patterns = this.enraged
      ? ["swing", "doubleSwing", "dash", "dash", "spotlight", "ringSpotlight", "slam", "summon"]
      : ["swing", "doubleSwing", "dash", "spotlight", "ringSpotlight", "slam"];
    const candidates = patterns.filter((pattern) => pattern !== this.lastPattern);
    const nextPattern = candidates[Math.floor(Math.random() * candidates.length)];
    this.lastPattern = nextPattern;

    if (nextPattern === "swing") {
      this.startSwing(game);
    }

    if (nextPattern === "doubleSwing") {
      this.startSwing(game, { chain: 1 });
    }

    if (nextPattern === "dash") {
      this.startDash(game);
    }

    if (nextPattern === "summon") {
      this.pattern = "idle";
      this.patternTimer = this.enraged ? 1.1 : 1.6;
      const count = this.enraged ? 3 : 2;
      for (let index = 0; index < count; index += 1) {
        const angle = Math.random() * Math.PI * 2;
        const spawn = {
          x: clamp(this.x + Math.cos(angle) * 95, game.roomBounds.left + 30, game.roomBounds.right - 30),
          y: clamp(this.y + Math.sin(angle) * 95, game.roomBounds.top + 30, game.roomBounds.bottom - 30)
        };
        const summon = new Enemy(ragDoll, spawn.x, spawn.y);
        summon.dropTable = "boss_summon";
        game.enemies.push(summon);
      }
      game.message = "막 오른 배우가 실 끌림 인형을 불렀다.";
    }

    if (nextPattern === "slam") {
      this.startSlam(game);
    }

    if (nextPattern === "spotlight") {
      this.startSpotlight(game);
    }

    if (nextPattern === "ringSpotlight") {
      this.startRingSpotlight(game);
    }
  }

  startSwing(game, options = {}) {
    const warningTime = options.chained ? 0.3 : this.enraged ? 0.42 : 0.46;
    this.swingRecoveryTime = this.enraged ? 0.14 : 0.18;
    this.swingRange = this.enraged ? 138 : 122;
    this.swingArc = this.enraged ? Math.PI * 1.18 : Math.PI * 1.05;
    this.pattern = "swing";
    this.patternDuration = warningTime + this.swingRecoveryTime;
    this.patternTimer = this.enraged ? 0.9 : 1.2;
    this.swingHit = false;
    this.swingChainRemaining = options.chain ?? this.swingChainRemaining;
    this.swingAngle = Math.atan2(game.player.y - this.y, game.player.x - this.x);
    game.attackEffects.push({
      type: "arc",
      x: this.x,
      y: this.y,
      angle: this.swingAngle,
      range: this.swingRange,
      arc: this.swingArc,
      color: this.enraged ? "rgba(255, 70, 118, 0.42)" : "rgba(255, 82, 99, 0.35)",
      timer: warningTime,
      maxTimer: warningTime
    });
    game.attackEffects.push({
      type: "slashWindup",
      x: this.x,
      y: this.y,
      angle: this.swingAngle,
      range: this.swingRange,
      arc: this.swingArc,
      color: this.enraged ? "rgba(255, 202, 222, 0.55)" : "rgba(255, 232, 210, 0.5)",
      timer: warningTime,
      maxTimer: warningTime
    });
  }

  addSwingSlashEffect(game) {
    game.attackEffects.push({
      type: "slashTrail",
      x: this.x,
      y: this.y,
      angle: this.swingAngle,
      range: this.swingRange + 18,
      arc: this.swingArc,
      color: this.enraged ? "rgba(255, 112, 158, 0.92)" : "rgba(255, 220, 185, 0.88)",
      timer: 0.22,
      maxTimer: 0.22
    });
  }

  startDash(game) {
    const windup = this.enraged ? 0.34 : 0.42;
    this.dashSpeed = this.enraged ? 470 : 390;
    this.dashDuration = this.enraged ? 0.56 : 0.52;
    this.pattern = "dashWindup";
    this.patternDuration = windup;
    this.patternTimer = this.enraged ? 1.0 : 1.45;
    this.dashDirection = direction(this, game.player);
    const angle = Math.atan2(this.dashDirection.y, this.dashDirection.x);
    const end = pointAt(this, angle, this.enraged ? 330 : 260);
    game.attackEffects.push({
      type: "line",
      x: this.x,
      y: this.y,
      endX: end.x,
      endY: end.y,
      color: this.enraged ? "rgba(255, 118, 155, 0.62)" : "rgba(255, 214, 125, 0.55)",
      timer: windup,
      maxTimer: windup
    });
  }

  startSlam(game) {
    const warningTime = this.enraged ? 0.42 : 0.5;
    this.slamRadius = this.enraged ? 148 : 118;
    this.pattern = "slam";
    this.patternDuration = warningTime + 0.12;
    this.patternTimer = this.enraged ? 1.05 : 1.45;
    this.slamHit = false;
    game.attackEffects.push({
      type: "circle",
      x: this.x,
      y: this.y,
      radius: this.slamRadius,
      color: this.enraged ? "rgba(255, 70, 118, 0.34)" : "rgba(255, 82, 99, 0.28)",
      timer: warningTime,
      maxTimer: warningTime
    });
    game.message = this.enraged ? "배우가 더 넓은 무대를 내려찍으려 한다." : "막 오른 배우가 무대를 내려찍으려 한다.";
  }

  startSpotlight(game) {
    this.pattern = "idle";
    this.patternTimer = this.enraged ? 1.05 : 1.45;

    if (this.enraged) {
      this.createSpotlightSweep(game);
      game.message = "조명이 오른쪽부터 무대를 훑는다.";
      return;
    }

    for (let index = 0; index < 4; index += 1) {
      const offset = index === 0 ? 0 : 120;
      const angle = Math.random() * Math.PI * 2;
      game.spotlights.push({
        x: clamp(game.player.x + Math.cos(angle) * offset, game.roomBounds.left + 50, game.roomBounds.right - 50),
        y: clamp(game.player.y + Math.sin(angle) * offset, game.roomBounds.top + 50, game.roomBounds.bottom - 50),
        radius: 48,
        timer: 1.05,
        warningTime: 1.05,
        damage: 2,
        hit: false
      });
    }
    game.message = "무대 조명이 흔들린다.";
  }

  startRingSpotlight(game) {
    this.pattern = "idle";
    this.patternTimer = this.enraged ? 1.0 : 1.35;
    const count = this.enraged ? 10 : 7;
    const radius = this.enraged ? 150 : 125;
    const safeIndex = Math.floor(Math.random() * count);

    for (let index = 0; index < count; index += 1) {
      if (index === safeIndex) continue;
      const angle = (Math.PI * 2 * index) / count;
      game.spotlights.push({
        x: clamp(game.player.x + Math.cos(angle) * radius, game.roomBounds.left + 50, game.roomBounds.right - 50),
        y: clamp(game.player.y + Math.sin(angle) * radius, game.roomBounds.top + 50, game.roomBounds.bottom - 50),
        radius: this.enraged ? 52 : 46,
        timer: this.enraged ? 0.82 : 1.0,
        warningTime: this.enraged ? 0.82 : 1.0,
        damage: 2,
        hit: false
      });
    }
    game.message = "조명이 원형으로 배우의 무대를 좁힌다.";
  }

  createSpotlightSweep(game) {
    const bounds = game.roomBounds;
    const columns = 8;
    const rows = 4;
    const left = bounds.left + 60;
    const right = bounds.right - 60;
    const top = bounds.top + 72;
    const bottom = bounds.bottom - 72;

    for (let column = 0; column < columns; column += 1) {
      const x = right - ((right - left) / (columns - 1)) * column;
      for (let row = 0; row < rows; row += 1) {
        const y = top + ((bottom - top) / (rows - 1)) * row + (column % 2 === 0 ? 0 : 16);
        const timer = 0.74 + column * 0.17 + row * 0.025;
        game.spotlights.push({
          x,
          y: clamp(y, bounds.top + 50, bounds.bottom - 50),
          radius: 50,
          timer,
          warningTime: timer,
          damage: 2,
          hit: false,
          sweep: true
        });
      }
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.invulnerable) {
      ctx.globalAlpha = 0.72 + Math.sin(this.reviveTimer * 18) * 0.12;
    }
    ctx.fillStyle = this.hitFlash > 0 ? "#ffffff" : this.color;
    ctx.strokeStyle = "#20192c";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f3eee4";
    ctx.beginPath();
    ctx.ellipse(-12, -5, 7, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(12, -5, 7, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#342a41";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 11, 16, 0.1, Math.PI - 0.1);
    ctx.stroke();

    if (this.enraged || this.invulnerable) {
      ctx.strokeStyle = this.invulnerable ? "#d9b36b" : "#ff7aa5";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
