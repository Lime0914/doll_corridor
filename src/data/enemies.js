export const enemies = [
  {
    id: "rag_doll",
    name: "실 끌림 인형",
    hp: 36,
    speed: 78,
    damage: 1,
    radius: 17,
    behavior: "chase",
    color: "#9a9aa8"
  },
  {
    id: "needle_rat",
    name: "바늘쥐",
    hp: 27,
    speed: 118,
    damage: 1,
    radius: 14,
    behavior: "dash",
    color: "#c6c0b8"
  },
  {
    id: "candle_head",
    name: "촛불 머리 인형",
    hp: 32,
    speed: 58,
    damage: 1,
    radius: 16,
    behavior: "ranged",
    color: "#e6b657"
  },
  {
    id: "stuffed_bomber",
    name: "부풀어 오른 솜인형",
    hp: 34,
    speed: 52,
    damage: 2,
    radius: 20,
    behavior: "explode_on_death",
    color: "#bf5156"
  },
  {
    id: "masked_clown",
    name: "가면 광대",
    hp: 44,
    speed: 48,
    damage: 2,
    radius: 18,
    behavior: "laser",
    color: "#b781d1"
  },
  {
    id: "button_bug",
    name: "단추벌레",
    hp: 12,
    speed: 135,
    damage: 1,
    radius: 11,
    behavior: "chase",
    color: "#d9b36b"
  },
  {
    id: "needle_rat_doll",
    minFloor: 2,
    name: "바늘쥐 인형",
    hp: 30,
    speed: 132,
    damage: 1,
    radius: 13,
    behavior: "needle_rat",
    color: "#c6c0b8"
  },
  {
    id: "thread_spool_doll",
    minFloor: 2,
    name: "실감개 인형",
    hp: 46,
    speed: 62,
    damage: 1,
    radius: 18,
    behavior: "thread_spool",
    color: "#7ecfc0"
  },
  {
    id: "rusty_scissor_doll",
    minFloor: 2,
    name: "녹슨 가위손 인형",
    hp: 64,
    speed: 66,
    damage: 1,
    radius: 20,
    behavior: "rusty_scissor",
    color: "#b78b62"
  },
  {
    id: "sewing_turret",
    minFloor: 2,
    name: "재봉틀 기생체",
    hp: 56,
    speed: 0,
    damage: 1,
    radius: 21,
    behavior: "sewing_turret",
    color: "#8a7f75"
  },
  {
    id: "auto_sewing_turret",
    minFloor: 2,
    name: "자동 재봉틀 기생체",
    hp: 98,
    speed: 0,
    damage: 1,
    radius: 24,
    behavior: "sewing_turret",
    elitePattern: true,
    color: "#b05f68"
  }
];
