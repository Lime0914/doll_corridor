export class Projectile {
  constructor({
    x,
    y,
    angle,
    speed,
    damage,
    radius = 5,
    owner = "player",
    statusEffect = null,
    color = "#ffffff",
    life = 2.6,
    maxDistance = null,
    impactEffect = null
  }) {
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.damage = damage;
    this.radius = radius;
    this.owner = owner;
    this.statusEffect = statusEffect;
    this.color = color;
    this.life = life;
    this.maxDistance = maxDistance;
    this.impactEffect = impactEffect;
    this.impactResolved = false;
    this.traveledDistance = 0;
    this.isDead = false;
  }

  update(deltaTime, game) {
    const dx = this.vx * deltaTime;
    const dy = this.vy * deltaTime;
    this.x += dx;
    this.y += dy;
    this.traveledDistance += Math.hypot(dx, dy);
    this.life -= deltaTime;

    const bounds = game.roomBounds;
    if (
      this.life <= 0 ||
      (this.maxDistance !== null && this.traveledDistance >= this.maxDistance) ||
      this.x < bounds.left - 80 ||
      this.x > bounds.right + 80 ||
      this.y < bounds.top - 80 ||
      this.y > bounds.bottom + 80
    ) {
      this.isDead = true;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
