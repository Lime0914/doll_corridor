export const weapons = [
  {
    id: "thread_knife",
    name: "낡은 실칼",
    type: "melee",
    damage: 10,
    cooldown: 0.35,
    range: 64,
    arc: Math.PI * 0.72,
    statusEffect: "bleed",
    color: "#e8ded0",
    description: "짧은 거리를 빠르게 베는 근접 무기. 기본 공격이 출혈을 남긴다.",
    skill: {
      name: "실 가르기",
      cooldown: 5,
      damage: 20,
      range: 170,
      description: "조준 방향으로 긴 실 베기를 날려 선상 적에게 피해와 출혈을 준다."
    }
  },
  {
    id: "thread_bow",
    name: "실타래 활",
    type: "projectile",
    damage: 8,
    cooldown: 0.5,
    projectileSpeed: 440,
    projectileRange: 520,
    statusEffect: null,
    color: "#9adbcf",
    description: "안전거리에서 실 화살을 쏘는 원거리 무기. 기본 공격은 속박을 걸지 않는다.",
    skill: {
      name: "얽힘 화살",
      cooldown: 6,
      damage: 14,
      bindDuration: 2,
      bindRadius: 72,
      description: "특수 화살이 적중하거나 사거리 끝에서 터지며 주변 적을 속박한다."
    }
  },
  {
    id: "wax_staff",
    name: "촛농 지팡이",
    type: "magic",
    damage: 7,
    cooldown: 0.7,
    projectileSpeed: 275,
    projectileRange: 360,
    statusEffect: "burn",
    color: "#f5a65b",
    description: "느린 촛불탄으로 화상을 거는 마법 무기.",
    skill: {
      name: "촛불 장판",
      cooldown: 8,
      damagePerSecond: 8,
      duration: 4,
      radius: 78,
      description: "촛농 투사체가 착탄 지점에 불타는 장판을 남긴다."
    }
  },
  {
    id: "puppeteer_scissors",
    name: "인형사의 가위",
    type: "heavy_melee",
    damage: 18,
    cooldown: 0.82,
    range: 92,
    arc: Math.PI * 0.95,
    statusEffect: "armor_break",
    color: "#d9b36b",
    description: "느리지만 넓고 강하게 자르는 중거리 근접 무기. 방어력 감소를 건다.",
    skill: {
      name: "절단",
      cooldown: 10,
      executeThreshold: 0.2,
      bossDamage: 35,
      description: "전방 넓은 범위를 베어 체력이 낮은 일반 적을 처형하고, 보스에게는 고정 피해를 준다."
    }
  }
];
