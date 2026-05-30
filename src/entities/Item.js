import { distance } from "../utils/math.js";

const INTERACTION_RANGE = 74;

export class Item {
  constructor(item, x, y, options = {}) {
    this.item = item;
    this.x = x;
    this.y = y;
    this.price = options.price || 0;
    this.roomReward = options.roomReward ?? true;
    this.radius = 18;
    this.pulse = Math.random() * Math.PI * 2;
    this.isDead = false;
    this.isPlayerNear = false;
  }

  update(deltaTime, game) {
    this.pulse += deltaTime * 4;
    this.isPlayerNear = distance(this, game.player) <= INTERACTION_RANGE;
    if (this.isPlayerNear) {
      game.nearbyItem = this;
    }

    if (this.isPlayerNear && (game.input.wasPressed("r") || game.input.wasPressed("g"))) {
      if (this.price > 0 && game.player.coins < this.price) {
        game.message = `단추가 부족하다. 필요: ${this.price}`;
        return;
      }

      if (this.price > 0) {
        game.player.coins -= this.price;
      }

      this.item.apply(game.player, game);
      game.recordItemAcquired(this.item);
      this.isDead = true;
      game.interactionConsumed = true;
      game.message = `${this.item.name} 획득: ${this.item.description}`;
      if (this.roomReward) {
        game.roomSystem.markRewardCollected();
      }
    }
  }

  draw(ctx) {
    const style = this.getStyle();
    const size = 22 + Math.sin(this.pulse) * 2;
    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.fillStyle = style.fill;
    ctx.shadowColor = style.glow;
    ctx.shadowBlur = 20;
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = 2;

    if (style.shape === "weapon") {
      ctx.rotate(-0.65);
      ctx.fillRect(-size * 0.16, -size * 0.85, size * 0.32, size * 1.55);
      ctx.strokeRect(-size * 0.16, -size * 0.85, size * 0.32, size * 1.55);
      ctx.fillStyle = "#2a2032";
      ctx.fillRect(-size * 0.45, size * 0.38, size * 0.9, size * 0.16);
    } else if (style.shape === "heal") {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.moveTo(0, -7);
      ctx.lineTo(0, 7);
      ctx.stroke();
    } else {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-size / 2, -size / 2, size, size);
      ctx.strokeRect(-size / 2, -size / 2, size, size);
    }

    if (this.price > 0) {
      if (style.shape === "stat") ctx.rotate(-Math.PI / 4);
      if (style.shape === "weapon") ctx.rotate(0.65);
      ctx.fillStyle = "#fff0a8";
      ctx.shadowBlur = 0;
      ctx.font = "700 11px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${this.price}`, 0, size + 7);
    }
    ctx.restore();
  }

  getStyle() {
    if (this.item.type === "weapon") {
      return {
        shape: "weapon",
        fill: "#9adbcf",
        stroke: "#e5fff8",
        glow: "#7ef0d6"
      };
    }

    if (this.item.type === "heal") {
      return {
        shape: "heal",
        fill: "#d95a68",
        stroke: "#ffd4da",
        glow: "#ff7080"
      };
    }

    if (this.item.type === "active") {
      return {
        shape: "stat",
        fill: "#9edaff",
        stroke: "#e5f6ff",
        glow: "#9edaff"
      };
    }

    return {
      shape: "stat",
      fill: this.item.type === "double_edge" || this.item.type === "curse_growth" ? "#a66bd9" : "#d8b45c",
      stroke: this.item.type === "passive" ? "#7ef0d6" : "#fff0a8",
      glow: this.item.type === "double_edge" || this.item.type === "curse_growth" ? "#b47cff" : "#d8b45c"
    };
  }
}
