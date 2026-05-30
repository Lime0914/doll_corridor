import { circleInArc, circleNearLine } from "../collision.js";
import { enemies as enemyCatalog } from "../data/enemies.js";
import { randomBetween } from "../utils/random.js";
import { angleTo, clamp, direction, distance, normalize, pointAt } from "../utils/math.js";
import { Coin } from "./Coin.js";
import { Enemy } from "./Enemy.js";
import { Projectile } from "./Projectile.js";

const FULL_CIRCLE = Math.PI * 2;

function addTimedEffect(game, effect) {
  game.attackEffects.push({
    ...effect,
    maxTimer: effect.maxTimer ?? effect.timer
  });
}

function keepPointInsideRoom(point, radius, game) {
  const bounds = game.roomBounds;
  return {
    x: clamp(point.x, bounds.left + radius, bounds.right - radius),
    y: clamp(point.y, bounds.top + radius, bounds.bottom - radius)
  };
}

export class EncounterEnemy extends Enemy {
  constructor(data, x, y) {
    super({ ...data, behavior: "encounter" }, x, y);
    this.encounterKind = data.encounterKind;
    this.patternTimer = 1;
    this.action = null;
    this.shockwaves = [];
    this.buttonTraps = [];
    this.groundCircles = [];
    this.lineHazards = [];
    this.rectHazards = [];
    this.mirrorClones = [];
    this.throwQueue = null;
    this.lastPlayerPosition = null;
    this.playerMovingTime = 0;
    this.blindNextPattern = "clap";
    this.escapeCooldown = 0;
    this.lastBargainUsed = false;
    this.soldierBaseSpeed = this.speed;
    this.soldierSaluted = false;
    this.soldierShieldCounterCooldown = 0;
    this.actorMasks = ["smile", "cry", "broken"];
    this.actorMaskIndex = 0;
    this.actorMaskTimer = 6;
    this.actorSwapTimer = 0;
    this.needleRainCooldown = 0;
    this.mirrorTrail = [];
    this.mirrorTrailTimer = 0;
    this.mirrorBroken = false;
    this.copiedWeaponId = data.copiedWeaponId || "thread_knife";
    this.mirrorPatternIndex = 0;
    this.failed27Shifted = false;
    this.failed27TrailTimer = 0.5;
    this.madamPhaseTwo = false;
    this.madamPatternIndex = 0;
    this.madamLowSummonUsed = false;
  }

  update(deltaTime, game) {
    if (this.isDead) return;
    this.hitFlash = Math.max(0, this.hitFlash - deltaTime);
    this.contactTimer = Math.max(0, this.contactTimer - deltaTime);
    this.patternTimer = Math.max(0, this.patternTimer - deltaTime);
    this.escapeCooldown = Math.max(0, this.escapeCooldown - deltaTime);
    this.soldierShieldCounterCooldown = Math.max(0, this.soldierShieldCounterCooldown - deltaTime);
    this.actorMaskTimer = Math.max(0, this.actorMaskTimer - deltaTime);
    this.actorSwapTimer = Math.max(0, this.actorSwapTimer - deltaTime);
    this.needleRainCooldown = Math.max(0, this.needleRainCooldown - deltaTime);
    game.statusEffectSystem.update(this, deltaTime, game);

    if (this.encounterKind === "mirror_doll") this.recordMirrorTrail(deltaTime, game);
    this.updateSharedHazards(deltaTime, game);
    if (this.isBound()) {
      this.keepInsideRoom(game);
      return;
    }

    if (this.encounterKind === "blind_audience") this.updateBlindAudience(deltaTime, game);
    if (this.encounterKind === "button_trader") this.updateButtonTrader(deltaTime, game);
    if (this.encounterKind === "broken_soldier") this.updateBrokenSoldier(deltaTime, game);
    if (this.encounterKind === "failed_actor") this.updateFailedActor(deltaTime, game);
    if (this.encounterKind === "needle_sewer") this.updateNeedleSewer(deltaTime, game);
    if (this.encounterKind === "mirror_doll") this.updateMirrorDoll(deltaTime, game);
    if (this.encounterKind === "failed_27") this.updateFailed27(deltaTime, game);
    if (this.encounterKind === "madam_stitch") this.updateMadamStitch(deltaTime, game);

    this.keepInsideRoom(game);
    this.tryTouchPlayer(game);
  }

  updateSharedHazards(deltaTime, game) {
    for (const wave of this.shockwaves) {
      wave.radius += wave.speed * deltaTime;
      if (!wave.hit) {
        const playerDistance = Math.hypot(game.player.x - wave.x, game.player.y - wave.y);
        if (Math.abs(playerDistance - wave.radius) <= wave.thickness + game.player.radius) {
          game.player.takeDamage(wave.damage, game, this);
          wave.hit = true;
        }
      }
    }
    this.shockwaves = this.shockwaves.filter((wave) => wave.radius <= wave.maxRadius + wave.thickness);

    for (const trap of this.buttonTraps) {
      trap.timer -= deltaTime;
      trap.pulse += deltaTime * 7;
      if (trap.armed && !trap.hit && distance(trap, game.player) <= trap.radius + game.player.radius) {
        game.player.takeDamage(trap.damage, game, this);
        game.player.applySlow?.(1, 0.62);
        trap.hit = true;
        trap.timer = Math.min(trap.timer, 0.35);
        game.addRadialEffect(trap.x, trap.y, trap.radius + 10, "#d9b36b");
      }
    }
    this.buttonTraps = this.buttonTraps.filter((trap) => trap.timer > 0);

    for (const hazard of this.groundCircles) {
      hazard.timer -= deltaTime;
      if (!hazard.hit && hazard.timer <= 0) {
        hazard.hit = true;
        const playerInside = distance(hazard, game.player) <= hazard.radius + game.player.radius;
        if (playerInside && hazard.damage > 0) game.player.takeDamage(hazard.damage, game, this);
        if (playerInside && hazard.slowDuration) game.player.applySlow?.(hazard.slowDuration, hazard.slowMultiplier ?? 0.62);
        game.addRadialEffect(hazard.x, hazard.y, hazard.radius, hazard.burstColor || hazard.color || "#ff5b6d");
      }
    }
    this.groundCircles = this.groundCircles.filter((hazard) => hazard.timer > -0.28);

    for (const hazard of this.lineHazards) {
      hazard.timer -= deltaTime;
      if (!hazard.hit && hazard.timer <= 0) {
        hazard.hit = true;
        if (circleNearLine(game.player, hazard.start, hazard.end, hazard.thickness)) {
          game.player.takeDamage(hazard.damage, game, this);
          if (hazard.slowDuration) game.player.applySlow?.(hazard.slowDuration, hazard.slowMultiplier ?? 0.65);
        }
        addTimedEffect(game, {
          type: "line",
          x: hazard.start.x,
          y: hazard.start.y,
          endX: hazard.end.x,
          endY: hazard.end.y,
          color: hazard.fireColor || hazard.color,
          timer: 0.16
        });
      }
    }
    this.lineHazards = this.lineHazards.filter((hazard) => hazard.timer > -0.2);

    for (const hazard of this.rectHazards) {
      hazard.timer -= deltaTime;
      if (!hazard.hit && hazard.timer <= 0) {
        hazard.hit = true;
        const playerInside =
          game.player.x + game.player.radius >= hazard.x &&
          game.player.x - game.player.radius <= hazard.x + hazard.width &&
          game.player.y + game.player.radius >= hazard.y &&
          game.player.y - game.player.radius <= hazard.y + hazard.height;
        if (playerInside) game.player.takeDamage(hazard.damage, game, this);
      }
    }
    this.rectHazards = this.rectHazards.filter((hazard) => hazard.timer > -0.45);

    for (const clone of this.mirrorClones) {
      clone.timer -= deltaTime;
      clone.pulse += deltaTime * 5;
      clone.fakeTimer -= deltaTime;
      if (clone.fakeTimer <= 0) {
        clone.fakeTimer = randomBetween(1.1, 1.8);
        this.groundCircles.push({
          x: clone.x + randomBetween(-70, 70),
          y: clone.y + randomBetween(-70, 70),
          radius: 38,
          timer: 0.8,
          damage: 0,
          color: "rgba(180, 124, 255, 0.12)",
          burstColor: "#b47cff"
        });
      }
    }
    this.mirrorClones = this.mirrorClones.filter((clone) => clone.timer > 0);

    if (this.throwQueue) {
      this.throwQueue.timer -= deltaTime;
      if (this.throwQueue.timer <= 0 && this.throwQueue.remaining > 0) {
        const isLast = this.throwQueue.remaining === 1;
        const angle = angleTo(this, game.player);
        game.enemyProjectiles.push(
          new Projectile({
            x: this.x,
            y: this.y,
            angle,
            speed: isLast ? 360 : 300,
            damage: this.damage,
            radius: isLast ? 7 : 6,
            owner: "enemy",
            color: "#d9b36b",
            life: 2.4
          })
        );
        this.throwQueue.remaining -= 1;
        this.throwQueue.timer = this.throwQueue.interval;
      }
      if (this.throwQueue.remaining <= 0) {
        this.throwQueue = null;
      }
    }
  }

  updateBlindAudience(deltaTime, game) {
    this.updatePlayerMovementMeter(deltaTime, game);

    if (this.action) {
      this.updateBlindAction(deltaTime, game);
      return;
    }

    this.driftNearPlayer(deltaTime, game, 150, 235, 0.35);
    if (this.patternTimer > 0) return;

    const hpRatio = this.hp / this.maxHp;
    if (hpRatio <= 0.5 && this.playerMovingTime >= 2) {
      this.startBlindQuiet(game);
      return;
    }

    if (this.blindNextPattern === "clap") {
      this.startBlindClap(game);
      this.blindNextPattern = "cheer";
    } else {
      this.startBlindCheer(game);
      this.blindNextPattern = "clap";
    }
  }

  updatePlayerMovementMeter(deltaTime, game) {
    if (!this.lastPlayerPosition) {
      this.lastPlayerPosition = { x: game.player.x, y: game.player.y };
      return;
    }

    const moved = Math.hypot(game.player.x - this.lastPlayerPosition.x, game.player.y - this.lastPlayerPosition.y);
    this.playerMovingTime = moved > 3 ? this.playerMovingTime + deltaTime : Math.max(0, this.playerMovingTime - deltaTime * 1.8);
    this.lastPlayerPosition = { x: game.player.x, y: game.player.y };
  }

  startBlindClap(game) {
    this.action = { id: "blind_clap", timer: 0.7 };
    this.patternTimer = 3;
    game.message = `${this.name}: 박수는 가까이서 들을수록 아프지.`;
    addTimedEffect(game, {
      type: "circle",
      x: this.x,
      y: this.y,
      radius: 160,
      color: "rgba(255, 214, 125, 0.16)",
      timer: 0.7
    });
  }

  startBlindCheer(game) {
    const angle = angleTo(this, game.player) + randomBetween(-Math.PI / 4, Math.PI / 4);
    this.action = { id: "blind_cheer", timer: 0.8, angle, range: 220, arc: Math.PI / 3 };
    this.patternTimer = 2.5;
    game.message = `${this.name}: 어디 있지...? 소리가 들리는데...`;
    addTimedEffect(game, {
      type: "arc",
      x: this.x,
      y: this.y,
      angle,
      range: 220,
      arc: Math.PI / 3,
      color: "rgba(158, 218, 255, 0.18)",
      timer: 0.8
    });
  }

  startBlindQuiet(game) {
    this.action = {
      id: "blind_quiet",
      timer: 0.6,
      x: game.player.x,
      y: game.player.y,
      radius: 45
    };
    this.patternTimer = 4;
    this.playerMovingTime = 0;
    game.message = `${this.name}: 너무 시끄럽구나.`;
    addTimedEffect(game, {
      type: "circle",
      x: this.action.x,
      y: this.action.y,
      radius: this.action.radius,
      color: "rgba(255, 91, 109, 0.26)",
      timer: 0.6
    });
  }

  updateBlindAction(deltaTime, game) {
    this.action.timer -= deltaTime;
    if (this.action.timer > 0) return;

    const action = this.action;
    this.action = null;
    if (action.id === "blind_clap") {
      this.shockwaves.push({
        x: this.x,
        y: this.y,
        radius: 20,
        maxRadius: 160,
        speed: 260,
        thickness: 12,
        damage: 1,
        hit: false
      });
      game.addRadialEffect(this.x, this.y, 54, "#ffd67d");
    }

    if (action.id === "blind_cheer") {
      if (circleInArc(this, game.player, action.range, action.angle, action.arc)) {
        game.player.takeDamage(1, game, this);
      }
      addTimedEffect(game, {
        type: "arc",
        x: this.x,
        y: this.y,
        angle: action.angle,
        range: action.range,
        arc: action.arc,
        color: "rgba(158, 218, 255, 0.36)",
        timer: 0.18
      });
    }

    if (action.id === "blind_quiet") {
      game.damagePlayerInCircle(action.x, action.y, action.radius, 1);
      game.addRadialEffect(action.x, action.y, action.radius + 10, "#ff5b6d");
    }
  }

  updateButtonTrader(deltaTime, game) {
    if (this.action) {
      this.updateButtonAction(deltaTime, game);
      return;
    }

    const dist = distance(this, game.player);
    if (dist <= 80 && this.escapeCooldown <= 0) {
      this.startButtonEscape(game);
      return;
    }

    if (this.hp / this.maxHp <= 0.3 && !this.lastBargainUsed) {
      this.startLastBargain(game);
      return;
    }

    this.driftNearPlayer(deltaTime, game, 190, 310, 0.78);
    if (this.patternTimer > 0) return;

    if (Math.random() < 0.55) this.startButtonThrow(game);
    else this.startButtonScatter(game);
  }

  startButtonScatter(game) {
    this.action = { id: "button_scatter", timer: 0.35 };
    this.patternTimer = 5;
    game.message = `${this.name}: 밟지 마. 비싼 거야!`;
  }

  startButtonThrow(game) {
    this.action = { id: "button_throw", timer: 0.25 };
    this.patternTimer = 2.5;
    game.message = `${this.name}: 이건 내 눈값이다!`;
  }

  startButtonEscape(game) {
    const away = normalize(this.x - game.player.x, this.y - game.player.y);
    const target = keepPointInsideRoom(
      {
        x: this.x + away.x * 120,
        y: this.y + away.y * 120
      },
      this.radius,
      game
    );
    this.spawnButtonTrap(this.x, this.y, true);
    this.x = target.x;
    this.y = target.y;
    this.escapeCooldown = 3;
    this.patternTimer = Math.max(this.patternTimer, 0.5);
    game.message = `${this.name}: 손대지 마!`;
  }

  startLastBargain(game) {
    this.lastBargainUsed = true;
    this.action = { id: "last_bargain", timer: 1.5 };
    this.patternTimer = 4.5;
    game.message = `${this.name}: 잠깐! 다시 거래하자!`;

    for (let index = 0; index < 12; index += 1) {
      const position = this.randomRoomPoint(game, 34);
      if (Math.random() < 0.7) {
        this.spawnButtonTrap(position.x, position.y, true, 5.2);
      } else {
        game.drops.push(new Coin(position.x, position.y, 1));
      }
    }
  }

  updateButtonAction(deltaTime, game) {
    this.action.timer -= deltaTime;
    if (this.action.timer > 0) return;

    const action = this.action;
    this.action = null;
    if (action.id === "button_scatter") {
      for (let index = 0; index < 6; index += 1) {
        const angle = (FULL_CIRCLE / 6) * index + randomBetween(-0.35, 0.35);
        const radius = randomBetween(42, 94);
        this.spawnButtonTrap(this.x + Math.cos(angle) * radius, this.y + Math.sin(angle) * radius, true);
      }
    }

    if (action.id === "button_throw") {
      this.throwQueue = { remaining: 3, timer: 0, interval: 0.25 };
    }
  }

  updateBrokenSoldier(deltaTime, game) {
    if (!this.soldierSaluted && this.hp / this.maxHp <= 0.3) {
      this.soldierSaluted = true;
      this.speed = this.soldierBaseSpeed * 1.2;
      this.patternTimer = Math.min(this.patternTimer, 0.25);
      game.message = `${this.name}: 최종 명령. 쓰러질 때까지 전진.`;
      game.addRadialEffect(this.x, this.y, 84, "#d9b36b");
    }

    if (this.action) {
      this.updateSoldierAction(deltaTime, game);
      return;
    }

    const dist = distance(this, game.player);
    this.updateChase(deltaTime, game, dist > 125 ? 0.62 : 0.18);
    if (this.patternTimer > 0) return;

    if (Math.random() < 0.2 && this.soldierShieldCounterCooldown <= 0) {
      this.startSoldierShield(game);
      return;
    }

    if (dist <= 110) this.startSoldierSlash(game);
    else this.startSoldierThrust(game);
  }

  startSoldierThrust(game) {
    const angle = angleTo(this, game.player);
    const end = keepPointInsideRoom(pointAt(this, angle, 180), this.radius, game);
    this.action = {
      id: "soldier_thrust",
      timer: 0.6,
      angle,
      startX: this.x,
      startY: this.y,
      endX: end.x,
      endY: end.y
    };
    this.patternTimer = this.soldierSaluted ? 2 : 2.5;
    game.message = `${this.name}: 명령. 전진.`;
    addTimedEffect(game, {
      type: "line",
      x: this.x,
      y: this.y,
      endX: end.x,
      endY: end.y,
      color: "rgba(255, 214, 125, 0.3)",
      timer: 0.6
    });
  }

  startSoldierSlash(game) {
    const angle = angleTo(this, game.player);
    this.action = { id: "soldier_slash", timer: 0.5, angle, range: 110, arc: (140 * Math.PI) / 180 };
    this.patternTimer = this.soldierSaluted ? 2.4 : 3;
    game.message = `${this.name}: 접근 확인.`;
    addTimedEffect(game, {
      type: "arc",
      x: this.x,
      y: this.y,
      angle,
      range: 110,
      arc: (140 * Math.PI) / 180,
      color: "rgba(255, 91, 109, 0.22)",
      timer: 0.5
    });
  }

  startSoldierShield(game) {
    this.action = { id: "soldier_shield", timer: 1.5, counterFired: false };
    this.patternTimer = 6;
    this.soldierShieldCounterCooldown = 6;
    game.message = `${this.name}: 방어 명령 실행.`;
  }

  updateSoldierAction(deltaTime, game) {
    this.action.timer -= deltaTime;
    if (this.action.id === "soldier_shield") {
      if (this.action.timer <= 0) {
        if (!this.action.counterFired) this.fireSoldierCounter(game);
        this.action = null;
      }
      return;
    }

    if (this.action.timer > 0) return;

    const action = this.action;
    this.action = null;
    if (action.id === "soldier_thrust") {
      if (circleNearLine(game.player, { x: action.startX, y: action.startY }, { x: action.endX, y: action.endY }, 18)) {
        game.player.takeDamage(1, game, this);
      }
      this.x = action.endX;
      this.y = action.endY;
      addTimedEffect(game, {
        type: "line",
        x: action.startX,
        y: action.startY,
        endX: action.endX,
        endY: action.endY,
        color: "rgba(255, 244, 207, 0.55)",
        timer: 0.16
      });
    }

    if (action.id === "soldier_slash") {
      if (circleInArc(this, game.player, action.range, action.angle, action.arc)) {
        game.player.takeDamage(1, game, this);
      }
      addTimedEffect(game, {
        type: "slashTrail",
        x: this.x,
        y: this.y,
        angle: action.angle,
        range: action.range,
        arc: action.arc,
        color: "rgba(255, 244, 207, 0.7)",
        timer: 0.18
      });
    }
  }

  fireSoldierCounter(game) {
    const angle = angleTo(this, game.player);
    game.enemyProjectiles.push(
      new Projectile({
        x: this.x,
        y: this.y,
        angle,
        speed: 340,
        damage: 1,
        radius: 6,
        owner: "enemy",
        color: "#fff4cf",
        life: 2.1
      })
    );
  }

  updateFailedActor(deltaTime, game) {
    if (this.actorSwapTimer > 0) {
      this.driftNearPlayer(deltaTime, game, 160, 250, 0.12);
      return;
    }

    const cycleTime = this.hp / this.maxHp <= 0.4 ? 4 : 6;
    if (this.actorMaskTimer <= 0) {
      this.actorMaskIndex = (this.actorMaskIndex + 1) % this.actorMasks.length;
      this.actorMaskTimer = cycleTime;
      this.actorSwapTimer = 0.8;
      this.patternTimer = Math.max(this.patternTimer, 0.8);
      const maskLines = {
        smile: "웃어. 관객이 보고 있어.",
        cry: "울어. 그래야 진짜 같아.",
        broken: "얼굴이 없으면... 역할도 없지."
      };
      game.message = `${this.name}: ${maskLines[this.currentActorMask()]}`;
      game.addRadialEffect(this.x, this.y, 72, "#b47cff");
      return;
    }

    if (this.action) {
      this.updateActorAction(deltaTime, game);
      return;
    }

    const mask = this.currentActorMask();
    const dist = distance(this, game.player);
    this.driftNearPlayer(deltaTime, game, mask === "smile" ? 105 : 180, mask === "cry" ? 330 : 245, mask === "smile" ? 0.7 : 0.38);
    if (this.patternTimer > 0) return;

    if (mask === "smile" || dist > 320) {
      this.startActorDash(game);
    } else if (mask === "cry") {
      this.startActorScript(game);
    } else {
      this.startActorCurtain(game);
    }
  }

  currentActorMask() {
    return this.actorMasks[this.actorMaskIndex] || "smile";
  }

  startActorDash(game) {
    const angle = angleTo(this, game.player);
    const end = keepPointInsideRoom(pointAt(this, angle, 260), this.radius, game);
    this.action = {
      id: "actor_dash",
      timer: 0.6,
      startX: this.x,
      startY: this.y,
      endX: end.x,
      endY: end.y
    };
    this.patternTimer = 3;
    game.message = `${this.name}: 등장!`;
    addTimedEffect(game, {
      type: "line",
      x: this.x,
      y: this.y,
      endX: end.x,
      endY: end.y,
      color: "rgba(255, 214, 125, 0.32)",
      timer: 0.6
    });
  }

  startActorScript(game) {
    this.action = { id: "actor_script", timer: 0.55 };
    this.patternTimer = 3.5;
    game.message = `${this.name}: 내 대사는... 어디 갔지?`;
    game.addRadialEffect(this.x, this.y, 58, "#9edaff");
  }

  startActorCurtain(game) {
    this.action = { id: "actor_curtain", timer: 1 };
    this.patternTimer = 5;
    game.message = `${this.name}: 막이 내려야 해.`;
    const bounds = game.roomBounds;
    const width = Math.max(84, (bounds.right - bounds.left) * (this.hp / this.maxHp <= 0.4 ? 0.26 : 0.2));
    this.rectHazards.push({
      x: bounds.left,
      y: bounds.top,
      width,
      height: bounds.bottom - bounds.top,
      timer: 1,
      damage: 1,
      color: "rgba(120, 62, 108, 0.26)",
      hit: false
    });
    this.rectHazards.push({
      x: bounds.right - width,
      y: bounds.top,
      width,
      height: bounds.bottom - bounds.top,
      timer: 1,
      damage: 1,
      color: "rgba(120, 62, 108, 0.26)",
      hit: false
    });
  }

  updateActorAction(deltaTime, game) {
    this.action.timer -= deltaTime;
    if (this.action.timer > 0) return;

    const action = this.action;
    this.action = null;
    if (action.id === "actor_dash") {
      if (circleNearLine(game.player, { x: action.startX, y: action.startY }, { x: action.endX, y: action.endY }, 20)) {
        game.player.takeDamage(1, game, this);
      }
      this.x = action.endX;
      this.y = action.endY;
      if (this.hp / this.maxHp <= 0.4) {
        this.fireSpreadProjectiles(game, 2, 0.22, 260, "#9edaff");
      }
    }

    if (action.id === "actor_script") {
      this.fireSpreadProjectiles(game, 5, 0.42, 240, "#9edaff");
    }
  }

  updateNeedleSewer(deltaTime, game) {
    if (this.action) {
      this.updateNeedleAction(deltaTime, game);
      return;
    }

    this.driftNearPlayer(deltaTime, game, 175, 290, 0.42);
    if (this.hp / this.maxHp <= 0.4 && this.needleRainCooldown <= 0) {
      this.startNeedleRain(game);
      return;
    }

    if (this.patternTimer > 0) return;

    const roll = Math.random();
    if (roll < 0.38) this.startNeedleShot(game);
    else if (roll < 0.72) this.startCrookedStitch(game);
    else this.startThreadBind(game);
  }

  startNeedleShot(game) {
    const angle = angleTo(this, game.player);
    this.action = { id: "needle_shot", timer: 0.5, angle };
    this.patternTimer = 2.8;
    game.message = `${this.name}: 말하면... 찔려.`;
    addTimedEffect(game, {
      type: "line",
      x: this.x,
      y: this.y,
      endX: this.x + Math.cos(angle) * 460,
      endY: this.y + Math.sin(angle) * 460,
      color: "rgba(245, 239, 228, 0.24)",
      timer: 0.5
    });
  }

  startCrookedStitch(game) {
    this.action = { id: "crooked_stitch", timer: 0.9 };
    this.patternTimer = 4;
    game.message = `${this.name}: 삐뚤어져도... 붙어 있으면 돼.`;
    const baseAngle = angleTo(this, game.player);
    for (let index = 0; index < 3; index += 1) {
      const offset = (index - 1) * 42;
      const start = keepPointInsideRoom({ x: this.x - Math.sin(baseAngle) * offset, y: this.y + Math.cos(baseAngle) * offset }, 12, game);
      const end = keepPointInsideRoom(pointAt(start, baseAngle + randomBetween(-0.25, 0.25), 320), 12, game);
      this.lineHazards.push({
        start,
        end,
        thickness: 12,
        timer: 0.9,
        damage: 1,
        slowDuration: 1,
        color: "rgba(126, 240, 214, 0.28)",
        fireColor: "rgba(126, 240, 214, 0.72)",
        hit: false
      });
    }
  }

  startThreadBind(game) {
    this.action = { id: "thread_bind", timer: 1 };
    this.patternTimer = 5;
    game.message = `${this.name}: 움직이면 더 찢어져.`;
    this.groundCircles.push({
      x: game.player.x,
      y: game.player.y,
      radius: 90,
      timer: 1,
      damage: 1,
      slowDuration: 0.8,
      slowMultiplier: 0.45,
      color: "rgba(126, 240, 214, 0.2)",
      burstColor: "#7ef0d6",
      hit: false
    });
  }

  startNeedleRain(game) {
    this.action = { id: "needle_rain", timer: 0.8 };
    this.patternTimer = 6;
    this.needleRainCooldown = 6;
    game.message = `${this.name}: 다 꿰매야 해.`;
    for (let index = 0; index < 8; index += 1) {
      const point = this.randomRoomPoint(game, 42);
      this.groundCircles.push({
        x: point.x,
        y: point.y,
        radius: 32,
        timer: 0.65 + index * 0.09,
        damage: 1,
        slowDuration: 0.35,
        color: "rgba(255, 244, 207, 0.2)",
        burstColor: "#fff4cf",
        hit: false
      });
    }
  }

  updateNeedleAction(deltaTime, game) {
    this.action.timer -= deltaTime;
    if (this.action.timer > 0) return;

    const action = this.action;
    this.action = null;
    if (action.id === "needle_shot") {
      game.enemyProjectiles.push(
        new Projectile({
          x: this.x,
          y: this.y,
          angle: action.angle,
          speed: 520,
          damage: 1,
          radius: 5,
          owner: "enemy",
          color: "#f5efe4",
          life: 2.2
        })
      );
    }
  }

  updateFailed27(deltaTime, game) {
    if (!this.failed27Shifted && this.hp / this.maxHp <= 0.5) {
      this.failed27Shifted = true;
      this.speed *= 1.28;
      this.patternTimer = Math.min(this.patternTimer, 0.4);
      game.message = `${this.name}: 떨어졌다... 다시... 붙여...`;
      game.addRadialEffect(this.x, this.y, 96, "#d9b36b");
    }

    this.failed27TrailTimer -= deltaTime;
    if (this.failed27TrailTimer <= 0) {
      game.spawnThreadZone(this.x, this.y, this.failed27Shifted ? 48 : 38, 5);
      this.failed27TrailTimer = this.failed27Shifted ? 0.75 : 1.25;
    }

    if (this.action) {
      this.updateFailed27Action(deltaTime, game);
      return;
    }

    const dist = distance(this, game.player);
    this.driftNearPlayer(deltaTime, game, 105, 230, this.failed27Shifted ? 0.54 : 0.36);
    if (this.patternTimer > 0) return;

    if (dist <= 190 && Math.random() < 0.56) this.startFailed27Arm(game);
    else this.startFailed27Needles(game);
  }

  startFailed27Arm(game) {
    const angle = angleTo(this, game.player);
    this.action = {
      id: "failed27_arm",
      timer: 0.8,
      angle,
      range: 140,
      arc: (150 * Math.PI) / 180
    };
    this.patternTimer = this.failed27Shifted ? 3.6 : 3;
    game.message = `${this.name}: 수선... 실패...`;
    addTimedEffect(game, {
      type: "arc",
      x: this.x,
      y: this.y,
      angle,
      range: this.action.range,
      arc: this.action.arc,
      color: "rgba(217, 179, 107, 0.25)",
      timer: 0.8
    });
  }

  startFailed27Needles(game) {
    this.action = {
      id: "failed27_needles",
      timer: 0.35,
      count: this.failed27Shifted ? 5 : 3
    };
    this.patternTimer = this.failed27Shifted ? 3.2 : 4;
    game.message = `${this.name}: 다시... 꿰매...`;
    game.addRadialEffect(this.x, this.y, 54, "#f5efe4");
  }

  updateFailed27Action(deltaTime, game) {
    this.action.timer -= deltaTime;
    if (this.action.timer > 0) return;

    const action = this.action;
    this.action = null;
    if (action.id === "failed27_arm") {
      if (circleInArc(this, game.player, action.range, action.angle, action.arc)) {
        game.player.takeDamage(1, game, this);
      }
      addTimedEffect(game, {
        type: "slashTrail",
        x: this.x,
        y: this.y,
        angle: action.angle,
        range: action.range,
        arc: action.arc,
        color: "rgba(255, 244, 207, 0.78)",
        timer: 0.18
      });
    }

    if (action.id === "failed27_needles") {
      this.fireSpreadProjectiles(game, action.count, 0.16, this.failed27Shifted ? 360 : 320, "#f5efe4");
    }
  }

  updateMadamStitch(deltaTime, game) {
    if (!this.madamPhaseTwo && this.hp / this.maxHp <= 0.6) {
      this.madamPhaseTwo = true;
      this.speed *= 1.08;
      this.patternTimer = 1;
      game.message = `${this.name}: 아직 움직이는구나. 더 단단히 꿰매줄게.`;
      game.addRadialEffect(this.x, this.y, 130, "#b84f6b");
      for (let index = 0; index < 3; index += 1) {
        const point = this.randomRoomPoint(game, 70);
        game.spawnThreadZone(point.x, point.y, 58, 8);
      }
    }

    if (this.madamPhaseTwo && !this.madamLowSummonUsed && this.hp / this.maxHp <= 0.35 && !this.action) {
      this.madamLowSummonUsed = true;
      this.startMadamSummon(game, true);
      return;
    }

    if (this.action) {
      this.updateMadamAction(deltaTime, game);
      return;
    }

    this.driftNearPlayer(deltaTime, game, 155, 280, this.madamPhaseTwo ? 0.34 : 0.26);
    if (this.patternTimer > 0) return;

    const pattern = this.madamPatternIndex % (this.madamPhaseTwo ? 6 : 4);
    this.madamPatternIndex += 1;
    if (pattern === 0) this.startMadamStitchLines(game, this.madamPhaseTwo ? 5 : 3);
    if (pattern === 1) this.startMadamThreadPrison(game, this.madamPhaseTwo ? 2 : 1);
    if (pattern === 2) this.startMadamScissor(game);
    if (pattern === 3) this.startMadamSummon(game, false);
    if (pattern === 4) this.startMadamRadialNeedles(game);
    if (pattern === 5) this.startMadamCross(game);
  }

  startMadamStitchLines(game, count) {
    this.action = { id: "madam_wait", timer: 0.9 };
    this.patternTimer = this.madamPhaseTwo ? 3.4 : 4;
    game.message = `${this.name}: 움직이지 마. 삐뚤어지잖니.`;
    const baseAngle = angleTo(this, game.player);
    for (let index = 0; index < count; index += 1) {
      const offset = (index - (count - 1) / 2) * 44;
      const start = keepPointInsideRoom({ x: this.x - Math.sin(baseAngle) * offset, y: this.y + Math.cos(baseAngle) * offset }, 12, game);
      const end = keepPointInsideRoom(pointAt(start, baseAngle + randomBetween(-0.18, 0.18), 520), 12, game);
      this.lineHazards.push({
        start,
        end,
        thickness: 13,
        timer: 0.9,
        damage: 1,
        color: "rgba(255, 91, 109, 0.24)",
        fireColor: "rgba(255, 244, 207, 0.78)",
        hit: false
      });
    }
  }

  startMadamThreadPrison(game, count) {
    this.action = { id: "madam_wait", timer: 1.35 };
    this.patternTimer = this.madamPhaseTwo ? 5.2 : 6;
    game.message = `${this.name}: 도망치면 더 깊게 꿰매야 해.`;
    for (let index = 0; index < count; index += 1) {
      this.groundCircles.push({
        x: game.player.x + randomBetween(-36, 36),
        y: game.player.y + randomBetween(-36, 36),
        radius: 95,
        timer: 1 + index * 0.38,
        damage: 1,
        slowDuration: 0.7,
        slowMultiplier: 0.42,
        color: "rgba(126, 240, 214, 0.18)",
        burstColor: "#7ef0d6",
        hit: false
      });
    }
  }

  startMadamScissor(game) {
    const angle = angleTo(this, game.player);
    this.action = {
      id: "madam_scissor",
      timer: 0.7,
      angle,
      range: 130,
      arc: (130 * Math.PI) / 180
    };
    this.patternTimer = this.madamPhaseTwo ? 3 : 3.5;
    addTimedEffect(game, {
      type: "arc",
      x: this.x,
      y: this.y,
      angle,
      range: 130,
      arc: (130 * Math.PI) / 180,
      color: "rgba(217, 179, 107, 0.28)",
      timer: 0.7
    });
  }

  startMadamRadialNeedles(game) {
    this.action = { id: "madam_radial", timer: 0.8, step: 0 };
    this.patternTimer = 8;
    game.message = `${this.name}: 박자에 맞춰. 하나, 둘, 셋.`;
    game.addRadialEffect(this.x, this.y, 90, "#f5efe4");
  }

  startMadamCross(game) {
    this.action = { id: "madam_wait", timer: 1.45 };
    this.patternTimer = 9;
    game.message = `${this.name}: 틀을 잡아야 모양이 나오지.`;
    const bounds = game.roomBounds;
    const center = { x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2 };
    const length = Math.max(bounds.right - bounds.left, bounds.bottom - bounds.top) * 0.9;
    const addLine = (angle, timer) => {
      this.lineHazards.push({
        start: keepPointInsideRoom({ x: center.x - Math.cos(angle) * length, y: center.y - Math.sin(angle) * length }, 12, game),
        end: keepPointInsideRoom({ x: center.x + Math.cos(angle) * length, y: center.y + Math.sin(angle) * length }, 12, game),
        thickness: 16,
        timer,
        damage: 1,
        color: "rgba(255, 91, 109, 0.24)",
        fireColor: "rgba(255, 91, 109, 0.72)",
        hit: false
      });
    };
    for (const angle of [0, Math.PI / 2]) addLine(angle, 1);
    for (const angle of [Math.PI / 4, -Math.PI / 4]) addLine(angle, 1.35);
  }

  startMadamSummon(game, heavy) {
    this.action = {
      id: "madam_summon",
      timer: 0.55,
      heavy
    };
    this.patternTimer = heavy ? 7 : 10;
    game.message = `${this.name}: 얘들아, 손님을 붙잡아.`;
    game.addRadialEffect(this.x, this.y, 74, "#b84f6b");
  }

  updateMadamAction(deltaTime, game) {
    this.action.timer -= deltaTime;
    if (this.action.timer > 0) return;

    const action = this.action;
    if (action.id === "madam_scissor") {
      this.action = null;
      if (circleInArc(this, game.player, action.range, action.angle, action.arc)) {
        game.player.takeDamage(1, game, this);
      }
      addTimedEffect(game, {
        type: "slashTrail",
        x: this.x,
        y: this.y,
        angle: action.angle,
        range: action.range,
        arc: action.arc,
        color: "rgba(255, 214, 125, 0.78)",
        timer: 0.18
      });
      return;
    }

    if (action.id === "madam_radial") {
      this.fireRadialNeedles(game, 12, action.step * (Math.PI / 12));
      if (action.step === 0) {
        action.step = 1;
        action.timer = 0.45;
        return;
      }
      this.action = null;
      return;
    }

    if (action.id === "madam_summon") {
      const ids = action.heavy
        ? ["needle_rat_doll", "needle_rat_doll", "rusty_scissor_doll", "thread_spool_doll"]
        : ["needle_rat_doll", "needle_rat_doll", "thread_spool_doll"];
      const activeSummons = game.enemies.filter((enemy) => enemy !== this && enemy.dropTable === "boss_summon").length;
      const limit = action.heavy ? 5 : 3;
      let spawned = 0;
      for (const id of ids) {
        if (activeSummons + spawned >= limit) break;
        this.spawnCatalogEnemy(game, id);
        spawned += 1;
      }
      this.action = null;
      return;
    }

    this.action = null;
  }

  fireRadialNeedles(game, count, offset = 0) {
    for (let index = 0; index < count; index += 1) {
      game.enemyProjectiles.push(
        new Projectile({
          x: this.x,
          y: this.y,
          angle: offset + (FULL_CIRCLE / count) * index,
          speed: 285,
          damage: 1,
          radius: 5,
          owner: "enemy",
          color: "#f5efe4",
          life: 3.1
        })
      );
    }
  }

  spawnCatalogEnemy(game, id) {
    const data = enemyCatalog.find((entry) => entry.id === id);
    if (!data) return;
    const point = this.randomRoomPoint(game, 72);
    const enemy = new Enemy(data, point.x, point.y);
    enemy.dropTable = "boss_summon";
    game.enemies.push(enemy);
    game.addRadialEffect(point.x, point.y, enemy.radius + 20, "#b84f6b");
  }

  updateMirrorDoll(deltaTime, game) {
    if (!this.mirrorBroken && this.hp / this.maxHp <= 0.5) {
      this.mirrorBroken = true;
      this.speed *= 1.08;
      this.patternTimer = Math.min(this.patternTimer, 0.4);
      game.message = `${this.name}: 이제 어느 쪽을 부술래?`;
      for (let index = 0; index < 2; index += 1) {
        const point = this.randomRoomPoint(game, 64);
        this.mirrorClones.push({ x: point.x, y: point.y, timer: 8, fakeTimer: 0.5 + index * 0.4, pulse: Math.random() * FULL_CIRCLE });
      }
      game.addRadialEffect(this.x, this.y, 96, "#b47cff");
    }

    if (this.action) {
      this.updateMirrorAction(deltaTime, game);
      return;
    }

    this.driftNearPlayer(deltaTime, game, 145, 260, this.mirrorBroken ? 0.58 : 0.45);
    if (this.patternTimer > 0) return;

    const pattern = this.mirrorPatternIndex % 4;
    this.mirrorPatternIndex += 1;
    if (pattern === 0) this.startShadowStep(game);
    if (pattern === 1) this.startMirrorCracks(game);
    if (pattern === 2) this.startReflectedImages(game);
    if (pattern === 3) this.startCopiedWeaponPattern(game);
  }

  recordMirrorTrail(deltaTime, game) {
    this.mirrorTrailTimer -= deltaTime;
    if (this.mirrorTrailTimer > 0) return;
    this.mirrorTrailTimer = 0.12;
    this.mirrorTrail.push({ x: game.player.x, y: game.player.y, age: 0 });
    for (const point of this.mirrorTrail) point.age += 0.12;
    this.mirrorTrail = this.mirrorTrail.filter((point) => point.age <= 1.4).slice(-14);
  }

  startShadowStep(game) {
    const target = this.mirrorTrail.find((point) => point.age >= 0.9) || this.mirrorTrail[0] || { x: game.player.x, y: game.player.y };
    this.action = { id: "shadow_step", timer: 0.4, x: target.x, y: target.y };
    this.patternTimer = this.mirrorBroken ? 3.4 : 4;
    game.message = `${this.name}: 방금 네가 있던 자리야.`;
    addTimedEffect(game, {
      type: "circle",
      x: target.x,
      y: target.y,
      radius: 55,
      color: "rgba(180, 124, 255, 0.26)",
      timer: 0.4
    });
  }

  startMirrorCracks(game) {
    this.action = { id: "mirror_cracks", timer: 0.8 };
    this.patternTimer = this.mirrorBroken ? 4.2 : 5;
    game.message = `${this.name}: 깨진 쪽이 더 많이 비추지.`;
    for (let index = 0; index < 3; index += 1) {
      const start = this.randomRoomPoint(game, 56);
      const angle = angleTo(start, game.player);
      const end = keepPointInsideRoom(pointAt(start, angle, 340), 10, game);
      this.lineHazards.push({
        start,
        end,
        thickness: 10,
        timer: 0.8,
        damage: 1,
        color: "rgba(180, 124, 255, 0.24)",
        fireColor: "rgba(225, 214, 255, 0.72)",
        hit: false
      });
    }
  }

  startReflectedImages(game) {
    this.action = { id: "reflected_images", timer: 1 };
    this.patternTimer = this.mirrorBroken ? 5 : 6;
    game.message = `${this.name}: 너는 하나가 아니야.`;
    for (let index = 0; index < 4; index += 1) {
      const angle = (FULL_CIRCLE / 4) * index + randomBetween(-0.3, 0.3);
      this.groundCircles.push({
        x: game.player.x + Math.cos(angle) * randomBetween(58, 112),
        y: game.player.y + Math.sin(angle) * randomBetween(58, 112),
        radius: 45,
        timer: 1,
        damage: 1,
        color: "rgba(180, 124, 255, 0.22)",
        burstColor: "#b47cff",
        hit: false
      });
    }
  }

  startCopiedWeaponPattern(game) {
    if (this.copiedWeaponId === "thread_bow") {
      this.action = { id: "mirror_bow", timer: 0.45 };
      this.patternTimer = 5;
      game.message = `${this.name}: 도망가는 방향까지 비쳐 보여.`;
      return;
    }
    if (this.copiedWeaponId === "wax_staff") {
      this.action = { id: "mirror_wax", timer: 0.55 };
      this.patternTimer = 6;
      game.message = `${this.name}: 불빛도 그림자를 만들지.`;
      for (let index = 0; index < 2; index += 1) {
        this.groundCircles.push({
          x: game.player.x + randomBetween(-70, 70),
          y: game.player.y + randomBetween(-70, 70),
          radius: 65,
          timer: 0.75 + index * 0.18,
          damage: 1,
          color: "rgba(50, 36, 72, 0.3)",
          burstColor: "#b47cff",
          hit: false
        });
      }
      return;
    }
    if (this.copiedWeaponId === "puppeteer_scissors") {
      this.action = { id: "mirror_scissors", timer: 1 };
      this.patternTimer = 6;
      game.message = `${this.name}: 끊는 쪽이 진짜일까?`;
      this.spawnXCut(game, game.player.x, game.player.y);
      return;
    }

    this.action = { id: "mirror_knife", timer: 0.45, step: 0 };
    this.patternTimer = 4;
    game.message = `${this.name}: 베는 법은 네게 배웠어.`;
    addTimedEffect(game, {
      type: "arc",
      x: this.x,
      y: this.y,
      angle: angleTo(this, game.player),
      range: 95,
      arc: Math.PI * 0.78,
      color: "rgba(180, 124, 255, 0.22)",
      timer: 0.45
    });
  }

  updateMirrorAction(deltaTime, game) {
    this.action.timer -= deltaTime;
    if (this.action.id === "mirror_knife" && this.action.timer <= 0 && this.action.step === 0) {
      const angle = angleTo(this, game.player);
      if (circleInArc(this, game.player, 75, angle, Math.PI * 0.66)) game.player.takeDamage(1, game, this);
      addTimedEffect(game, {
        type: "slashTrail",
        x: this.x,
        y: this.y,
        angle,
        range: 75,
        arc: Math.PI * 0.66,
        color: "rgba(180, 124, 255, 0.7)",
        timer: 0.14
      });
      this.action.step = 1;
      this.action.timer = 0.28;
      return;
    }

    if (this.action.timer > 0) return;

    const action = this.action;
    this.action = null;
    if (action.id === "shadow_step") {
      this.x = action.x;
      this.y = action.y;
      game.damagePlayerInCircle(this.x, this.y, 55, 1);
      game.addRadialEffect(this.x, this.y, 62, "#b47cff");
    }

    if (action.id === "mirror_bow") {
      for (let index = 0; index < 4; index += 1) {
        const angle = (FULL_CIRCLE / 4) * index;
        game.enemyProjectiles.push(
          new Projectile({
            x: this.x,
            y: this.y,
            angle,
            speed: 260,
            damage: 1,
            radius: 6,
            owner: "enemy",
            color: "#b47cff",
            life: 2.8
          })
        );
      }
    }

    if (action.id === "mirror_knife") {
      const angle = angleTo(this, game.player);
      if (circleInArc(this, game.player, 100, angle, Math.PI * 0.82)) game.player.takeDamage(1, game, this);
      addTimedEffect(game, {
        type: "slashTrail",
        x: this.x,
        y: this.y,
        angle,
        range: 100,
        arc: Math.PI * 0.82,
        color: "rgba(225, 214, 255, 0.8)",
        timer: 0.16
      });
    }
  }

  spawnXCut(game, x, y) {
    const length = 360;
    for (const angle of [Math.PI / 4, -Math.PI / 4]) {
      this.lineHazards.push({
        start: keepPointInsideRoom({ x: x - Math.cos(angle) * length / 2, y: y - Math.sin(angle) * length / 2 }, 10, game),
        end: keepPointInsideRoom({ x: x + Math.cos(angle) * length / 2, y: y + Math.sin(angle) * length / 2 }, 10, game),
        thickness: 15,
        timer: 1,
        damage: 1,
        color: "rgba(180, 124, 255, 0.25)",
        fireColor: "rgba(225, 214, 255, 0.78)",
        hit: false
      });
    }
  }

  fireSpreadProjectiles(game, count, spread, speed, color) {
    const center = angleTo(this, game.player);
    for (let index = 0; index < count; index += 1) {
      const offset = (index - (count - 1) / 2) * spread;
      game.enemyProjectiles.push(
        new Projectile({
          x: this.x,
          y: this.y,
          angle: center + offset,
          speed,
          damage: 1,
          radius: 6,
          owner: "enemy",
          color,
          life: 2.7
        })
      );
    }
  }

  takeDamage(amount, game, statusEffect = null) {
    const shielded = this.encounterKind === "broken_soldier" && this.action?.id === "soldier_shield";
    super.takeDamage(shielded ? amount * 0.5 : amount, game, statusEffect);
    if (shielded && !this.isDead && this.action && !this.action.counterFired) {
      this.fireSoldierCounter(game);
      this.action.counterFired = true;
    }
  }

  driftNearPlayer(deltaTime, game, minDistance, maxDistance, speedMultiplier) {
    const dist = distance(this, game.player);
    const dir = direction(this, game.player);
    const side = { x: -dir.y, y: dir.x };
    const speed = this.getMoveSpeed();
    if (dist < minDistance) {
      this.x -= dir.x * speed * speedMultiplier * deltaTime;
      this.y -= dir.y * speed * speedMultiplier * deltaTime;
      return;
    }
    if (dist > maxDistance) {
      this.x += dir.x * speed * speedMultiplier * deltaTime;
      this.y += dir.y * speed * speedMultiplier * deltaTime;
      return;
    }
    this.x += side.x * speed * 0.16 * deltaTime;
    this.y += side.y * speed * 0.16 * deltaTime;
  }

  spawnButtonTrap(x, y, armed = true, timer = 4) {
    this.buttonTraps.push({
      x,
      y,
      radius: 15,
      timer,
      pulse: Math.random() * FULL_CIRCLE,
      armed,
      hit: false,
      damage: 1
    });
  }

  randomRoomPoint(game, margin) {
    const bounds = game.roomBounds;
    return {
      x: randomBetween(bounds.left + margin, bounds.right - margin),
      y: randomBetween(bounds.top + margin, bounds.bottom - margin)
    };
  }

  draw(ctx) {
    this.drawEncounterHazards(ctx);
    super.draw(ctx);
    if (this.encounterKind === "broken_soldier" && this.action?.id === "soldier_shield") {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.strokeStyle = "rgba(255, 244, 207, 0.76)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 9, -Math.PI * 0.7, Math.PI * 0.7);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawEncounterHazards(ctx) {
    ctx.save();
    for (const wave of this.shockwaves) {
      const alpha = Math.max(0, 1 - wave.radius / wave.maxRadius);
      ctx.strokeStyle = `rgba(255, 214, 125, ${0.25 + alpha * 0.45})`;
      ctx.lineWidth = wave.thickness;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, FULL_CIRCLE);
      ctx.stroke();
    }

    for (const trap of this.buttonTraps) {
      const alpha = trap.hit ? 0.3 : 0.9;
      const lift = Math.sin(trap.pulse) * 1.5;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = trap.armed ? "#d9b36b" : "#8f849c";
      ctx.strokeStyle = trap.armed ? "#fff0a8" : "#bdb2c8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(trap.x, trap.y + lift, trap.radius, 0, FULL_CIRCLE);
      ctx.fill();
      ctx.stroke();
      if (trap.armed && !trap.hit) {
        ctx.strokeStyle = "rgba(255, 91, 109, 0.42)";
        ctx.beginPath();
        ctx.arc(trap.x, trap.y + lift, trap.radius + 6, 0, FULL_CIRCLE);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    for (const hazard of this.groundCircles) {
      const armed = hazard.timer > 0;
      const alpha = armed ? 0.2 : 0.34;
      ctx.fillStyle = hazard.color || `rgba(255, 91, 109, ${alpha})`;
      ctx.strokeStyle = armed ? "rgba(255, 244, 207, 0.52)" : hazard.burstColor || "#ff5b6d";
      ctx.lineWidth = armed ? 2 : 4;
      ctx.beginPath();
      ctx.arc(hazard.x, hazard.y, hazard.radius, 0, FULL_CIRCLE);
      ctx.fill();
      ctx.stroke();
      if (armed) {
        const progress = Math.max(0, Math.min(1, hazard.timer));
        ctx.strokeStyle = "rgba(245, 239, 228, 0.45)";
        ctx.beginPath();
        ctx.arc(hazard.x, hazard.y, hazard.radius * (1 - progress * 0.55), 0, FULL_CIRCLE);
        ctx.stroke();
      }
    }

    for (const hazard of this.lineHazards) {
      ctx.strokeStyle = hazard.timer > 0 ? hazard.color : hazard.fireColor || hazard.color;
      ctx.lineWidth = hazard.timer > 0 ? Math.max(3, hazard.thickness / 2) : hazard.thickness;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hazard.start.x, hazard.start.y);
      ctx.lineTo(hazard.end.x, hazard.end.y);
      ctx.stroke();
    }

    for (const hazard of this.rectHazards) {
      ctx.fillStyle = hazard.timer > 0 ? hazard.color : "rgba(255, 91, 109, 0.3)";
      ctx.strokeStyle = hazard.timer > 0 ? "rgba(217, 179, 107, 0.5)" : "rgba(255, 244, 207, 0.62)";
      ctx.lineWidth = 2;
      ctx.fillRect(hazard.x, hazard.y, hazard.width, hazard.height);
      ctx.strokeRect(hazard.x, hazard.y, hazard.width, hazard.height);
    }

    for (const clone of this.mirrorClones) {
      const alpha = Math.max(0.18, clone.timer / 8);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#6f5f9e";
      ctx.strokeStyle = "#d8ccff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(clone.x, clone.y + Math.sin(clone.pulse) * 3, this.radius * 0.9, 0, FULL_CIRCLE);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}
