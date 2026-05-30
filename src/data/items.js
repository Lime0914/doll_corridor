export const items = [
  {
    id: "new_thread",
    name: "새 실뭉치",
    type: "stat",
    description: "최대 체력 +1. 늘어난 체력만큼 즉시 회복한다.",
    apply(player) {
      player.maxHp += 1;
      player.hp = Math.min(player.maxHp, player.hp + 1);
    }
  },
  {
    id: "polish",
    name: "광택제",
    type: "stat",
    description: "기본 공격과 무기 스킬 피해가 10% 증가한다.",
    apply(player) {
      player.attackMultiplier += 0.1;
    }
  },
  {
    id: "stage_shoes",
    name: "무대 신발",
    type: "stat",
    description: "이동속도 10% 증가. 방 이동과 회피 위치 잡기가 쉬워진다.",
    apply(player) {
      player.speed *= 1.1;
    }
  },
  {
    id: "counterweight",
    name: "균형추",
    type: "stat",
    description: "공격속도 10% 증가. 기본 공격 쿨타임이 더 짧아진다.",
    apply(player) {
      player.attackSpeedMultiplier += 0.1;
    }
  },
  {
    id: "small_gear",
    name: "작은 톱니",
    type: "stat",
    description: "모든 무기 스킬 쿨타임 10% 감소.",
    apply(player) {
      player.skillCooldownMultiplier *= 0.9;
    }
  },
  {
    id: "red_button_eye",
    name: "붉은 단추눈",
    type: "passive",
    encounterOnly: true,
    description: "적중 시 15% 확률로 4초간 약점 표식. 표식 대상은 추가 피해를 받는다.",
    apply(player) {
      player.itemEffects.redButtonEye = true;
    }
  },
  {
    id: "small_cloth_heart",
    name: "작은 헝겊 심장",
    type: "passive",
    encounterOnly: true,
    description: "체력 2 이하일 때 공격속도 +18%, 체력 1 이하일 때 +28%. 방 입장 시 체력 1 이하면 1회 보호막.",
    apply(player) {
      player.itemEffects.smallClothHeart = true;
    }
  },
  {
    id: "wound_thread",
    name: "감긴 실",
    type: "passive",
    description: "적 처치 시 일정 확률로 주변 적을 속박하는 실 폭발 발생.",
    apply(player) {
      player.bindBurstChance += 0.18;
    }
  },
  {
    id: "gold_thread",
    name: "금빛 실",
    type: "double_edge",
    description: "공격력 +26%, 최대 체력 -1. 현재 체력은 줄어든 최대치까지만 보정된다.",
    apply(player) {
      player.attackMultiplier += 0.26;
      player.maxHp = Math.max(1, player.maxHp - 1);
      player.hp = Math.min(player.hp, player.maxHp);
    }
  },
  {
    id: "broken_mask",
    name: "깨진 가면",
    type: "double_edge",
    encounterOnly: true,
    description: "공격력 +22%, 받는 피해 +10%. 체력 50% 이하일 때 치명타 확률 +12%.",
    apply(player) {
      player.attackMultiplier += 0.22;
      player.damageTakenMultiplier += 0.1;
      player.itemEffects.brokenMask = true;
    }
  },
  {
    id: "torn_scriptbook",
    name: "찢어진 대사집",
    type: "passive",
    encounterOnly: true,
    description: "방 입장마다 주연/광대/병사/악역/단역 중 하나의 역할 버프를 얻는다.",
    apply(player) {
      player.itemEffects.tornScriptbook = true;
    }
  },
  {
    id: "suspicious_button_pouch",
    name: "수상한 단추 주머니",
    type: "passive",
    encounterOnly: true,
    description: "적 처치 시 25% 확률 단추 +1, 방 클리어 시 15% 확률 단추 +3. 방 입장 시 가끔 단추벌레 출현.",
    apply(player) {
      player.itemEffects.suspiciousButtonPouch = true;
    }
  },
  {
    id: "needle_thread",
    name: "바늘 박힌 실뭉치",
    type: "passive",
    encounterOnly: true,
    description: "상태이상 강화. 출혈 피해 +20%, 화상 지속 +25%, 속박 +0.3초, 방어력 감소 지속 +30%.",
    apply(player) {
      player.itemEffects.needleThread = true;
      player.statusItemBonus = {
        bleedDamageMultiplier: 1.2,
        burnDurationMultiplier: 1.25,
        bindDurationAdd: 0.3,
        armorBreakDurationMultiplier: 1.3
      };
    }
  },
  {
    id: "rusted_badge",
    name: "녹슨 계급장",
    type: "passive",
    encounterOnly: true,
    description: "방 입장 후 첫 공격 적중 시 추가 피해 +5, 첫 피격 시 피해 30% 감소.",
    apply(player) {
      player.itemEffects.rustedBadge = true;
    }
  },
  {
    id: "half_shadow",
    name: "반쪽짜리 그림자",
    type: "double_edge",
    encounterOnly: true,
    description: "공격력 +25%, 이동속도 +8%, 대시 쿨타임 +20%. 피격 시 20% 확률로 그림자 폭발.",
    apply(player) {
      player.attackMultiplier += 0.25;
      player.speed *= 1.08;
      player.dodgeCooldown *= 1.2;
      player.itemEffects.halfShadow = true;
    }
  },
  {
    id: "mirror_shard",
    name: "거울 조각",
    type: "passive",
    encounterOnly: true,
    description: "12초마다 피격 피해를 50% 줄이고, 받은 피해를 주변 적에게 반사한다.",
    apply(player) {
      player.itemEffects.mirrorShard = true;
    }
  },
  {
    id: "old_music_box",
    name: "낡은 오르골",
    type: "active",
    encounterOnly: true,
    description: "Q 사용 시 4초 동안 적 이동속도 -35%, 적 투사체 속도 -20%. 체력 2 이하이면 5초 지속.",
    apply(player) {
      player.activeItem = {
        id: "old_music_box",
        name: "낡은 오르골",
        cooldown: 28
      };
    }
  },
  {
    id: "rusted_thimble",
    name: "녹슨 골무",
    minFloor: 2,
    type: "passive",
    description: "피격 시 20% 확률로 받는 피해를 절반으로 줄인다.",
    apply(player) {
      player.itemEffects.rustedThimble = true;
    }
  },
  {
    id: "failed_stitch",
    name: "실패한 봉합선",
    minFloor: 2,
    type: "double_edge",
    description: "최대 체력 +1, 이동속도 -7%. 튼튼하지만 몸이 조금 굳는다.",
    apply(player) {
      player.maxHp += 1;
      player.hp = Math.min(player.maxHp, player.hp + 1);
      player.speed *= 0.93;
    }
  },
  {
    id: "handful_needles",
    name: "바늘 한 줌",
    minFloor: 2,
    type: "passive",
    description: "적 처치 시 15% 확률로 주변 적에게 작은 바늘 피해를 준다.",
    apply(player) {
      player.itemEffects.handfulNeedles = true;
    }
  },
  {
    id: "bound_wrist",
    name: "감긴 손목",
    minFloor: 2,
    type: "passive",
    description: "무기 교체 후 2초간 공격속도 +20%.",
    apply(player) {
      player.itemEffects.boundWrist = true;
    }
  },
  {
    id: "tangled_spool",
    name: "엉킨 실타래",
    minFloor: 2,
    type: "passive",
    description: "둔화 상태 적에게 추가 피해 +10%, 속박 상태 적에게 추가 피해 +18%.",
    apply(player) {
      player.itemEffects.tangledSpool = true;
    }
  },
  {
    id: "sewing_oil",
    name: "재봉틀 기름",
    minFloor: 2,
    type: "passive",
    description: "공격속도 +10%. 대시 후 1초간 추가 공격속도 +8%.",
    apply(player) {
      player.attackSpeedMultiplier += 0.1;
      player.itemEffects.sewingOil = true;
    }
  },
  {
    id: "blood_pincushion",
    name: "피 묻은 바늘꽂이",
    minFloor: 2,
    type: "passive",
    description: "출혈 피해 +25%. 출혈 적 공격 시 방당 1회 체력 회복템이 생길 수 있다.",
    apply(player) {
      player.itemEffects.bloodPincushion = true;
      player.statusItemBonus = player.statusItemBonus || {};
      player.statusItemBonus.bleedDamageMultiplier = (player.statusItemBonus.bleedDamageMultiplier || 1) * 1.25;
    }
  },
  {
    id: "snapped_pattern",
    name: "끊어진 실패턴",
    minFloor: 2,
    type: "passive",
    description: "피격 시 8초마다 주변에 피해 8의 실 폭발을 일으킨다.",
    apply(player) {
      player.itemEffects.snappedPattern = true;
    }
  },
  {
    id: "old_cutting_blade",
    name: "낡은 재단도",
    minFloor: 2,
    type: "passive",
    description: "체력 20% 이하 적에게 추가 피해. 일반 적 +25%, 보스 +10%.",
    apply(player) {
      player.itemEffects.oldCuttingBlade = true;
    }
  },
  {
    id: "needle_mark_map",
    name: "바늘 자국 지도",
    minFloor: 2,
    type: "passive",
    description: "정예방 클리어 시 단추 +5. 바늘 자국을 따라 보상을 더 잘 찾는다.",
    apply(player) {
      player.itemEffects.needleMarkMap = true;
    }
  },
  {
    id: "portable_needle_case",
    name: "휴대용 바늘통",
    minFloor: 2,
    type: "active",
    description: "Q 사용 시 주변 적에게 피해 8과 출혈을 주는 바늘 흩뿌리기를 장착한다.",
    apply(player) {
      player.activeItem = {
        id: "portable_needle_case",
        name: "휴대용 바늘통",
        cooldown: 18
      };
    }
  },
  {
    id: "tangled_thread_bomb",
    name: "엉킨 실폭탄",
    minFloor: 2,
    type: "active",
    description: "Q 사용 시 전방에 피해 6의 둔화 장판을 만드는 실폭탄 투척을 장착한다.",
    apply(player) {
      player.activeItem = {
        id: "tangled_thread_bomb",
        name: "엉킨 실폭탄",
        cooldown: 22
      };
    }
  },
  {
    id: "overheated_handle",
    name: "과열 손잡이",
    minFloor: 2,
    type: "active",
    description: "Q 사용 시 5초간 공격속도 +35%, 종료 후 짧게 둔화되는 과속 태엽을 장착한다.",
    apply(player) {
      player.activeItem = {
        id: "overheated_handle",
        name: "과열 손잡이",
        cooldown: 30
      };
    }
  },
  {
    id: "unstopping_pedal",
    name: "멈추지 않는 발판",
    type: "passive",
    encounterOnly: true,
    description: "방 클리어 후 붉은 실 중첩 1개를 얻고, 무기 교체 후 공격속도 보너스를 받는다.",
    apply(player) {
      player.itemEffects.redThreadSpool = true;
      player.itemEffects.boundWrist = true;
    }
  },
  {
    id: "madam_needle",
    name: "마담의 재봉바늘",
    type: "passive",
    bossOnly: true,
    description: "공격 시 12% 확률로 추가 바늘 피해. 상태이상 적에게는 18%.",
    apply(player) {
      player.itemEffects.madamNeedle = true;
    }
  },
  {
    id: "red_thread_spool",
    name: "붉은 실타래",
    type: "passive",
    bossOnly: true,
    description: "방 클리어 시 붉은 실 중첩 +1. 중첩당 공격속도와 이동속도가 증가하고 피격 시 1중첩 감소.",
    apply(player) {
      player.itemEffects.redThreadSpool = true;
      player.redThreadStacks = Math.max(player.redThreadStacks || 0, 0);
    }
  },
  {
    id: "sewing_machine_heart",
    name: "재봉틀 심장",
    type: "double_edge",
    bossOnly: true,
    description: "공격속도 +25%, 스킬 쿨타임 -10%, 이동속도 -8%, 대시 쿨타임 +10%.",
    apply(player) {
      player.attackSpeedMultiplier += 0.25;
      player.skillCooldownMultiplier *= 0.9;
      player.speed *= 0.92;
      player.dodgeCooldown *= 1.1;
    }
  },
  {
    id: "stitched_shield_cloth",
    name: "꿰맨 방패천",
    type: "passive",
    bossOnly: true,
    description: "전투방 입장 시 1회 피해를 막는 보호막을 얻는다.",
    apply(player) {
      player.itemEffects.stitchedShieldCloth = true;
    }
  },
  {
    id: "scissor_brooch",
    name: "가위날 브로치",
    type: "passive",
    bossOnly: true,
    description: "체력이 낮은 적을 처형할 확률이 생기고, 보스 막바지 피해가 늘어난다.",
    apply(player) {
      player.itemEffects.scissorBrooch = true;
    }
  },
  {
    id: "tangled_thread",
    name: "엉킨 실뭉치",
    minFloor: 2,
    type: "curse_growth",
    description: "이동속도 -8%. 20킬 달성 후 속박 폭발 확률이 크게 증가한다.",
    apply(player) {
      player.speed *= 0.92;
      player.growthCurses.tangledThread = true;
    }
  }
];
