const effectDefaults = {
  bleed: { duration: 3, damagePerSecond: 4, tick: 0.5 },
  burn: { duration: 4, damagePerSecond: 5, tick: 0.5 },
  bind: { duration: 1.8 },
  armor_break: { duration: 4 },
  weak_mark: { duration: 4 },
  slow: { duration: 4, speedMultiplier: 0.65 }
};

export class StatusEffectSystem {
  apply(entity, effectId, overrides = {}) {
    const defaults = effectDefaults[effectId];
    if (!defaults) return;
    const { game, ignorePlayerBonus, ...effectOverrides } = overrides;
    const effect = {
      ...defaults,
      ...effectOverrides
    };

    const bonus = ignorePlayerBonus ? null : game?.player?.statusItemBonus;
    if (bonus) {
      if (effectId === "bleed") effect.damagePerSecond *= bonus.bleedDamageMultiplier ?? 1;
      if (effectId === "burn") effect.duration *= bonus.burnDurationMultiplier ?? 1;
      if (effectId === "bind") effect.duration += bonus.bindDurationAdd ?? 0;
      if (effectId === "armor_break") effect.duration *= bonus.armorBreakDurationMultiplier ?? 1;
    }

    entity.statusEffects[effectId] = {
      ...effect,
      timer: effect.duration,
      tickTimer: effect.tick || 0
    };
  }

  update(entity, deltaTime, game) {
    for (const [effectId, effect] of Object.entries(entity.statusEffects)) {
      effect.timer -= deltaTime;

      if (effect.damagePerSecond) {
        effect.tickTimer -= deltaTime;
        if (effect.tickTimer <= 0) {
          effect.tickTimer = effect.tick;
          entity.takeDamage(effect.damagePerSecond * effect.tick, game);
        }
      }

      if (effect.timer <= 0) {
        delete entity.statusEffects[effectId];
      }
    }
  }
}
