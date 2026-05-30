export const encounterNpcs = [
  {
    id: "blind_audience_doll",
    name: "눈먼 관객 인형",
    color: "#8b7f94",
    intro: [
      "아아... 막이 올랐나?",
      "나는 눈이 없어서 보지 못해. 대신 네가 어떤 인형인지 듣고 싶구나.",
      "박수를 받을 인형이냐, 실을 끊을 인형이냐?"
    ],
    choices: [
      {
        text: "나는 실을 끊으러 간다.",
        effect: "attack_buff",
        cost: 3,
        rewardText: "단추 3개를 내고 공격력 +8%"
      },
      {
        text: "나는 아직 모르겠다.",
        effect: "random_item",
        rewardText: "랜덤 아이템 획득"
      },
      {
        text: "당신의 단추눈을 가져가겠다.",
        effect: "blind_fight",
        rewardText: "전투 승리 시 붉은 단추눈과 단추 확정"
      },
      {
        text: "조용히 지나간다.",
        effect: "none",
        rewardText: "아무 일도 없음"
      }
    ]
  },
  {
    id: "tearless_child_doll",
    name: "울지 않는 어린 인형",
    color: "#d7b8a8",
    intro: ["내 솜이 자꾸 빠져나가.", "네 안에도 솜이 있어?", "조금만 나눠줄 수 있어?"],
    choices: [
      {
        text: "솜을 나눠준다.",
        effect: "give_hp_for_passive",
        rewardText: "현재 체력 -1, 패시브 아이템 획득"
      },
      {
        text: "새 실뭉치를 건넨다.",
        effect: "max_hp_for_buttons",
        cost: 5,
        rewardText: "단추 5개를 내고 최대 체력 +1"
      },
      {
        text: "위로만 해준다.",
        effect: "heal_one",
        rewardText: "체력 1 회복"
      },
      {
        text: "무시하고 지나간다.",
        effect: "none",
        rewardText: "아무 일도 없음"
      }
    ]
  },
  {
    id: "button_trader_doll",
    name: "단추 장사 인형",
    color: "#d7a74f",
    intro: [
      "단추는 눈이 되고, 돈이 되고, 약속이 되지.",
      "너는 무엇을 사고 싶어?",
      "아니면... 무엇을 팔 수 있지?"
    ],
    choices: [
      {
        text: "단추 6개로 작은 보상을 산다.",
        effect: "small_trade",
        cost: 6,
        rewardText: "일반 아이템 또는 체력 회복"
      },
      {
        text: "단추 12개로 좋은 보상을 산다.",
        effect: "large_trade",
        cost: 12,
        rewardText: "패시브 또는 양날 아이템 획득"
      },
      {
        text: "체력 1을 팔겠다.",
        effect: "sell_hp",
        rewardText: "현재 체력 -1, 단추 +10"
      },
      {
        text: "속임수를 쓴다.",
        effect: "cheat_trade",
        rewardText: "성공 시 단추 +15, 실패 전투 승리 시 보상"
      }
    ]
  },
  {
    id: "broken_soldier_doll",
    minFloor: 2,
    name: "끊어진 병정 인형",
    color: "#9a8c78",
    intro: [
      "명령을 기다린다.",
      "적을 베라는 명령도, 무릎 꿇으라는 명령도 오지 않았다.",
      "네가 명령해라."
    ],
    choices: [
      {
        text: "나를 지켜라.",
        effect: "soldier_guard",
        rewardText: "다음 피격 1회 무효"
      },
      {
        text: "나와 겨뤄라.",
        effect: "soldier_fight",
        rewardText: "1대1 전투 승리 시 단추와 보상"
      },
      {
        text: "쉬어라.",
        effect: "soldier_rest",
        rewardText: "체력 1 회복"
      },
      {
        text: "명령은 없다.",
        effect: "soldier_no_order",
        rewardText: "단추 +3"
      }
    ]
  },
  {
    id: "failed_actor_doll",
    name: "실패한 배우 인형",
    color: "#b47cff",
    intro: [
      "나는 주연이 될 수 있었어.",
      "하지만 대사는 빼앗기고, 얼굴은 갈라졌지.",
      "너는 무대 위에서 버틸 자신이 있나?"
    ],
    choices: [
      {
        text: "내가 대신 무대에 선다.",
        effect: "actor_role",
        rewardText: "공격력 +12%, 받는 피해 +8%"
      },
      {
        text: "당신의 가면을 고쳐준다.",
        effect: "repair_actor_mask",
        cost: 8,
        rewardText: "단추 8개를 내고 작은 톱니 획득"
      },
      {
        text: "당신의 역할은 끝났다.",
        effect: "actor_fight",
        rewardText: "전투 승리 시 배우 보상 확정"
      },
      {
        text: "그저 관객으로 남겠다.",
        effect: "actor_audience",
        rewardText: "단추 +4"
      }
    ]
  },
  {
    id: "needle_sewer_doll",
    minFloor: 2,
    name: "바늘을 삼킨 재봉 인형",
    color: "#7ef0d6",
    intro: [
      "쉿.",
      "말을 하면 바늘이 더 깊이 들어가.",
      "대신 꿰매줄 수는 있어. 조금 삐뚤어질 뿐이지."
    ],
    choices: [
      {
        text: "상처를 꿰맨다.",
        effect: "sewer_heal",
        rewardText: "체력 2 회복, 이동속도 소폭 감소"
      },
      {
        text: "무기를 꿰맨다.",
        effect: "sewer_weapon",
        cost: 10,
        rewardText: "단추 10개를 내고 공격력 +7%"
      },
      {
        text: "바늘을 뽑아준다.",
        effect: "sewer_fight",
        rewardText: "전투 승리 시 재봉 보상 확정"
      },
      {
        text: "그냥 지나간다.",
        effect: "none",
        rewardText: "아무 일도 없음"
      }
    ]
  },
  {
    id: "mirror_doll",
    minFloor: 3,
    name: "거울 속 인형",
    color: "#6f5f9e",
    intro: [
      "너는 네가 움직인다고 생각하지.",
      "하지만 나는 네가 움직이기 전에 이미 흔들리고 있었어.",
      "둘 중 어느 쪽이 진짜 인형일까?"
    ],
    choices: [
      {
        text: "거울을 깨뜨린다.",
        effect: "mirror_fight",
        rewardText: "전투 승리 시 거울 보상 확정"
      },
      {
        text: "거울을 들여다본다.",
        effect: "mirror_gaze",
        rewardText: "공격력 +15%, 받는 피해 +10%"
      },
      {
        text: "등을 돌린다.",
        effect: "mirror_turn",
        rewardText: "다음 피격 1회 무효"
      },
      {
        text: "손을 맞댄다.",
        effect: "mirror_touch",
        rewardText: "체력 절반 회복, 받는 피해 +10%"
      }
    ]
  },
  {
    id: "quiet_music_box_doll",
    minFloor: 2,
    name: "조용한 오르골 인형",
    color: "#9edaff",
    intro: [
      "노래가 멈추면 회랑도 잠깐 멈춰.",
      "하지만 태엽을 감으면 누군가는 다시 춤춰야 해.",
      "네가 감을래?"
    ],
    choices: [
      {
        text: "태엽을 감는다.",
        effect: "music_box_slow_next",
        rewardText: "다음 방 시작 시 적 이동속도 감소"
      },
      {
        text: "오르골을 가져간다.",
        effect: "take_old_music_box",
        rewardText: "액티브 아이템 낡은 오르골 획득"
      },
      {
        text: "노래를 끝까지 듣는다.",
        effect: "listen_music_box",
        rewardText: "스킬 쿨타임 8% 감소"
      },
      {
        text: "부숴버린다.",
        effect: "break_music_box",
        rewardText: "단추 +8"
      }
    ]
  },
  {
    id: "half_sewn_assistant_doll",
    minFloor: 2,
    name: "반쯤 꿰맨 조수 인형",
    color: "#c9a88b",
    intro: [
      "아직 다 꿰매지 못했어.",
      "팔은 붙였는데, 마음이 자꾸 떨어져.",
      "너도 조금 고쳐줄까?"
    ],
    choices: [
      {
        text: "상처를 꿰매달라.",
        effect: "assistant_heal",
        cost: 6,
        rewardText: "단추 6개를 내고 체력 2 회복"
      },
      {
        text: "거칠게 꿰매달라.",
        effect: "assistant_rough_stitch",
        rewardText: "최대 체력 +1, 이동속도 -5%"
      },
      {
        text: "무기 손잡이를 감아달라.",
        effect: "assistant_wrap_weapon",
        cost: 8,
        rewardText: "단추 8개를 내고 공격속도 +5%"
      },
      {
        text: "그냥 대화한다.",
        effect: "assistant_chat",
        rewardText: "단추 +2"
      }
    ]
  },
  {
    id: "rusty_sewing_keeper",
    minFloor: 2,
    name: "녹슨 재봉틀 관리인",
    color: "#8a7f75",
    intro: [
      "재봉틀은 멈추지 않아.",
      "천이든 솜이든 손가락이든, 들어오면 박음질하지.",
      "무언가를 넣겠나?"
    ],
    choices: [
      {
        text: "단추 10개를 넣는다.",
        effect: "keeper_button_insert",
        cost: 10,
        rewardText: "랜덤 일반 아이템 획득"
      },
      {
        text: "체력 1을 넣는다.",
        effect: "keeper_hp_insert",
        rewardText: "체력 -1, 양날 보상 확률"
      },
      {
        text: "아이템 하나를 넣는다.",
        effect: "keeper_convert",
        rewardText: "보상을 다른 아이템으로 변환"
      },
      {
        text: "재봉틀을 부순다.",
        effect: "keeper_fight",
        rewardText: "전투 승리 시 전용 보상"
      }
    ]
  }
];
