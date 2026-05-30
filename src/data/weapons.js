export const weapons = [
  {
    id: "thread_knife",
    name: "낡은 실칼",
    type: "melee",
    damage: 10,
    cooldown: 0.35,
    range: 76,
    arc: Math.PI * 0.72,
    statusEffect: "bleed",
    color: "#e8ded0",
    description: "짧은 거리를 빠르게 베는 근접 무기. 기본 공격이 출혈을 남긴다.",
    skill: {
      name: "실 가르기",
      cooldown: 5,
      damage: 20,
      range: 220,
      description: "조준 방향으로 긴 실 베기를 날려 선상 적에게 피해와 출혈을 준다."
    }
  },
  {
    id: "thread_bow",
    name: "실타래 활",
    type: "projectile",
    damage: 7,
    cooldown: 0.58,
    projectileSpeed: 400,
    projectileRange: 430,
    statusEffect: null,
    color: "#9adbcf",
    description: "안전거리에서 실 화살을 쏘는 원거리 무기. 기본 공격은 속박을 걸지 않는다.",
    skill: {
      name: "얽힘 화살",
      cooldown: 6,
      damage: 12,
      bindDuration: 2,
      bindRadius: 72,
      description: "특수 화살이 적중하거나 사거리 끝에서 터지며 주변 적을 속박한다."
    }
  },
  {
    id: "wax_staff",
    name: "촛농 지팡이",
    type: "magic",
    damage: 6,
    cooldown: 0.78,
    projectileSpeed: 245,
    projectileRange: 320,
    statusEffect: "burn",
    color: "#f5a65b",
    description: "느린 촛불탄으로 화상을 거는 마법 무기.",
    skill: {
      name: "촛불 장판",
      cooldown: 8,
      damagePerSecond: 7,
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
  },
  {
    id: "rusty_cutting_knife",
    name: "녹슨 재단칼",
    minFloor: 2,
    type: "melee",
    damage: 13,
    cooldown: 0.48,
    range: 86,
    arc: Math.PI * 0.95,
    statusEffect: "bleed",
    color: "#c58b62",
    description: "2층 바늘 공방부터 등장하는 넓은 베기 무기. 여러 적에게 출혈을 걸기 좋다.",
    skill: {
      name: "재단선",
      cooldown: 8,
      damage: 24,
      range: 280,
      description: "전방에 긴 절단선을 그어 적에게 피해와 출혈을 준다."
    }
  },
  {
    id: "needle_gun",
    name: "바늘총",
    minFloor: 2,
    type: "projectile",
    damage: 3.5,
    cooldown: 0.2,
    projectileSpeed: 560,
    projectileRange: 480,
    statusEffect: "bleed",
    color: "#f5efe4",
    description: "2층 바늘 공방부터 등장하는 빠른 연사 무기. 상태이상 아이템과 궁합이 좋다.",
    skill: {
      name: "바늘비",
      cooldown: 10,
      damage: 5,
      count: 8,
      description: "전방 넓은 범위로 바늘을 흩뿌려 여러 번 피해와 출혈을 준다."
    }
  },
  {
    id: "thread_saw",
    name: "실톱",
    minFloor: 2,
    type: "melee",
    damage: 7,
    cooldown: 0.22,
    range: 82,
    arc: Math.PI * 0.42,
    statusEffect: "armor_break",
    color: "#7ef0d6",
    description: "2층 바늘 공방부터 등장하는 중거리 지속 타격형 무기. 방어력 감소와 둔화 시너지가 좋다.",
    skill: {
      name: "팽팽한 절단실",
      cooldown: 12,
      damage: 18,
      range: 260,
      slowDuration: 4,
      description: "전방에 팽팽한 실선을 설치하듯 긋고, 맞은 적에게 피해와 둔화를 준다."
    }
  },
  {
    id: "large_rusty_needle",
    name: "녹슨 대바늘",
    minFloor: 2,
    type: "heavy_melee",
    damage: 20,
    cooldown: 0.86,
    range: 118,
    arc: Math.PI * 0.28,
    statusEffect: "bind",
    color: "#bfc0b6",
    description: "2층 바늘 공방부터 등장하는 긴 찌르기 무기. 일직선 적에게 강하다.",
    skill: {
      name: "꿰뚫는 봉합",
      cooldown: 11,
      damage: 28,
      range: 220,
      bindDuration: 0.8,
      description: "전방으로 짧게 돌진하며 경로상의 적을 찌르고 속박한다."
    }
  },
  {
    id: "sewing_handle",
    name: "재봉틀 손잡이",
    minFloor: 2,
    type: "melee",
    damage: 5,
    cooldown: 0.18,
    range: 58,
    arc: Math.PI * 0.72,
    statusEffect: "slow",
    color: "#d9b36b",
    description: "2층 바늘 공방부터 등장하는 짧은 근접 연타 무기. 맞은 적을 느리게 만든다.",
    skill: {
      name: "박음질 난타",
      cooldown: 9,
      damage: 6,
      hits: 6,
      range: 86,
      description: "전방 짧은 범위를 빠르게 연속 공격하고 마지막 타격으로 밀쳐낸다."
    }
  }
];
