import { distance } from "../utils/math.js";

const INTERACTION_RANGE = 78;

export class Npc {
  constructor(config, x, y) {
    Object.assign(this, config);
    this.x = x;
    this.y = y;
    this.radius = config.radius || 22;
    this.pulse = Math.random() * Math.PI * 2;
    this.active = true;
  }

  update(deltaTime, game) {
    if (!this.active) return;

    this.pulse += deltaTime * 3.2;
    this.isPlayerNear = distance(this, game.player) <= INTERACTION_RANGE;
    if (this.isPlayerNear) {
      game.nearbyNpc = this;
    }

    if (this.isPlayerNear && game.input.wasPressed("f")) {
      game.interactionConsumed = true;
      game.npcSystem.openDialogue(this, game);
    }
  }

  draw(ctx) {
    if (!this.active) return;

    const pulse = Math.sin(this.pulse);
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.kind === "gamble") {
      this.drawGambleMachine(ctx, pulse);
    } else if (this.kind === "blacksmith") {
      this.drawBlacksmith(ctx, pulse);
    } else {
      this.drawDoll(ctx, pulse);
    }

    ctx.restore();
  }

  drawDoll(ctx, pulse) {
    ctx.strokeStyle = "#2b2435";
    ctx.lineWidth = 3;
    ctx.fillStyle = this.color || "#a99cb6";
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f3eee4";
    ctx.beginPath();
    ctx.arc(-7, -5, 4, 0, Math.PI * 2);
    ctx.arc(8, -5, 4, 0, Math.PI * 2);
    ctx.fill();

    if (this.id === "blind_audience_doll") {
      ctx.strokeStyle = "#241c2c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(4, -9);
      ctx.lineTo(12, -1);
      ctx.moveTo(12, -9);
      ctx.lineTo(4, -1);
      ctx.stroke();
    }
  }

  drawBlacksmith(ctx, pulse) {
    ctx.fillStyle = "#4d3f4f";
    ctx.strokeStyle = "#211a29";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + pulse * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ff8f4f";
    ctx.beginPath();
    ctx.arc(-16, 14, 8 + pulse * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#d9b36b";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(4, -4);
    ctx.lineTo(24, -20);
    ctx.stroke();
  }

  drawGambleMachine(ctx, pulse) {
    ctx.fillStyle = "#2d2537";
    ctx.strokeStyle = "#d9b36b";
    ctx.lineWidth = 3;
    ctx.fillRect(-20, -24, 40, 48);
    ctx.strokeRect(-20, -24, 40, 48);

    ctx.fillStyle = pulse > 0 ? "#fff0a8" : "#d9b36b";
    ctx.beginPath();
    ctx.arc(0, -6, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#f05d63";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, -12);
    ctx.lineTo(34, -22);
    ctx.stroke();
  }
}
