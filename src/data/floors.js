export const firstFloorRooms = [
  { type: "normal", name: "낡은 무대 I" },
  { type: "normal", name: "낡은 무대 II" },
  { type: "reward", name: "찢어진 소품실" },
  { type: "ambush", name: "흔들리는 커튼" },
  { type: "weapon", name: "무기 보관실" },
  { type: "encounter", name: "막간의 방" },
  { type: "normal", name: "바늘 자국 복도" },
  { type: "shop", name: "단추 상점" },
  { type: "elite", name: "가면 연습실" },
  { type: "rest", name: "솜 보급실" },
  { type: "normal", name: "커튼 뒤 회랑" },
  { type: "reward", name: "조용한 소품실" },
  { type: "encounter", name: "버려진 대기실" },
  { type: "ambush", name: "뒤엉킨 객석" },
  { type: "weapon", name: "녹슨 도구실" },
  { type: "normal", name: "검은 커튼 복도" },
  { type: "shop", name: "낡은 매표소" },
  { type: "elite", name: "갈라진 가면실" },
  { type: "rest", name: "조용한 솜방" },
  { type: "elite", name: "막 전의 무대" },
  { type: "boss", name: "막 오른 무대" }
];

export const secondFloorRooms = [
  { type: "normal", name: "녹슨 재봉실", mechanic: "thread" },
  { type: "normal", name: "실타래 보관소", mechanic: "thread" },
  { type: "reward", name: "잠긴 서랍장" },
  { type: "normal", name: "바늘꽂이 복도", mechanic: "needle" },
  { type: "encounter", name: "멈춘 재봉실" },
  { type: "weapon", name: "재단 도구함" },
  { type: "elite", name: "자동 재봉 구역", mechanic: "mixed" },
  { type: "shop", name: "단추 공구상" },
  { type: "normal", name: "솜먼지 창고" },
  { type: "normal", name: "수선 실패 구역", mechanic: "thread" },
  { type: "miniboss", name: "큰 재봉틀 앞" },
  { type: "rest", name: "솜 보충실" },
  { type: "normal", name: "엉킨 실의 통로", mechanic: "thread" },
  { type: "elite", name: "붉은 실 감개실", mechanic: "mixed" },
  { type: "boss", name: "붉은 공방 심장부" }
];

export const floors = [
  {
    id: 1,
    name: "낡은 무대",
    rooms: firstFloorRooms
  },
  {
    id: 2,
    name: "바늘 공방",
    rooms: secondFloorRooms
  }
];
