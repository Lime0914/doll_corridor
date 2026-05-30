import { direction, distance } from "../utils/math.js";

export class Coin {
  constructor(x, y, value = 1) {
    this.x = x;
    this.y = y;
    this.value = value;
    this.radius = value > 1 ? 9 : 7;
    this.isDead = false;
    this.pulse = Math.random() * Math.PI * 2;
  }

  update(deltaTime, game) {
    this.pulse += deltaTime * 6;
    if (game.roomSystem.currentRoom?.cleared) {
      const dir = direction(this, game.player);
      const speed = 380 + Math.min(420, distance(this, game.player) * 1.8);
      this.x += dir.x * speed * deltaTime;
      this.y += dir.y * speed * deltaTime;
    }

    if (distance(this, game.player) <= this.radius + game.player.radius + 12) {
      game.player.coins += this.value;
      this.isDead = true;
    }
  }

  draw(ctx) {
    const lift = Math.sin(this.pulse) * 1.5;
    ctx.save();
    ctx.translate(this.x, this.y + lift);
    ctx.fillStyle = "#d9b36b";
    ctx.strokeStyle = "#fff0a8";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#d9b36b";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#3a2a18";
    ctx.font = "700 10px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(this.value), 0, 0);
    ctx.restore();
  }
}
