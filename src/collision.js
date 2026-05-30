import { distance } from "./utils/math.js";

export function circlesCollide(a, b) {
  return distance(a, b) <= a.radius + b.radius;
}

export function pointInCircle(point, circle) {
  return distance(point, circle) <= circle.radius;
}

export function circleInRange(origin, target, range) {
  return distance(origin, target) <= range + target.radius;
}

export function circleInArc(origin, target, range, facingAngle, arcRadians) {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);
  if (dist > range + target.radius) return false;
  const angle = Math.atan2(dy, dx);
  const diff = Math.atan2(Math.sin(angle - facingAngle), Math.cos(angle - facingAngle));
  return Math.abs(diff) <= arcRadians / 2;
}

export function circleNearLine(circle, start, end, thickness) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSq = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((circle.x - start.x) * dx + (circle.y - start.y) * dy) / lengthSq));
  const closest = {
    x: start.x + dx * t,
    y: start.y + dy * t
  };
  return distance(circle, closest) <= circle.radius + thickness;
}
