# 인형회랑 개발 지침서

## 1. 개발 목표

이 문서는 Codex 또는 개발자가 **인형회랑**의 1차 웹게임 프로토타입을 개발할 때 따라야 할 지침서입니다.

목표는 완성형 게임이 아니라, 핵심 재미를 검증할 수 있는 플레이 가능한 프로토타입입니다.

## 2. 기술 스택

| 항목 | 선택 |
|---|---|
| 언어 | JavaScript |
| 렌더링 | HTML5 Canvas |
| 구조 | Vanilla JS 모듈 구조 |
| 빌드 도구 | Vite 권장 |
| 저장 방식 | localStorage |
| 배포 | GitHub Pages 또는 Vercel |

## 3. 프로젝트 폴더 구조

```text
puppet-corridor/
├─ index.html
├─ package.json
├─ README.md
├─ src/
│  ├─ main.js
│  ├─ game.js
│  ├─ input.js
│  ├─ renderer.js
│  ├─ collision.js
│  ├─ data/
│  │  ├─ weapons.js
│  │  ├─ items.js
│  │  ├─ enemies.js
│  │  └─ floors.js
│  ├─ entities/
│  │  ├─ Player.js
│  │  ├─ Enemy.js
│  │  ├─ Projectile.js
│  │  ├─ Item.js
│  │  └─ Room.js
│  ├─ systems/
│  │  ├─ WeaponSystem.js
│  │  ├─ ItemSystem.js
│  │  ├─ EnemySystem.js
│  │  ├─ RoomSystem.js
│  │  ├─ StatusEffectSystem.js
│  │  └─ DropSystem.js
│  └─ utils/
│     ├─ math.js
│     └─ random.js
└─ public/
   └─ assets/
      ├─ sprites/
      ├─ sounds/
      └─ ui/
```

## 4. 개발 우선순위

### 1단계: 기본 실행 환경

구현할 것:

- Vite 프로젝트 생성
- Canvas 생성
- requestAnimationFrame 기반 게임 루프 구현
- deltaTime 기반 업데이트
- 기본 배경 렌더링

완료 기준:

```text
브라우저에서 Canvas가 정상적으로 표시되고 콘솔 에러가 없어야 한다.
```

### 2단계: 플레이어 이동

구현할 것:

- WASD 이동
- 마우스 위치 추적
- 플레이어가 마우스 방향을 바라보는 처리
- 화면 밖으로 나가지 않게 제한

완료 기준:

```text
플레이어가 WASD로 움직이고 마우스 방향을 바라본다.
```

### 3단계: 기본 공격

구현할 것:

- 낡은 실칼 구현
- 좌클릭 공격
- 근접 공격 판정
- 적에게 피해 적용

완료 기준:

```text
좌클릭 시 전방 근접 공격이 발생하고 적에게 피해가 들어간다.
```

### 4단계: 무기 교체

구현할 것:

- 무기 슬롯 4개
- 숫자키 1, 2, 3, 4로 무기 변경
- 현재 무기 UI 표시
- 무기별 공격 방식 분리

완료 기준:

```text
숫자키로 무기를 바꾸면 공격 방식이 달라진다.
```

### 5단계: 원거리 투사체

구현할 것:

- 실타래 활 구현
- Projectile 클래스 구현
- 투사체 이동
- 투사체와 적 충돌
- 화면 밖 투사체 삭제

완료 기준:

```text
활을 선택하고 공격하면 마우스 방향으로 투사체가 발사된다.
```

### 6단계: 몬스터 AI

우선 구현할 몬스터:

| 몬스터 | 구현 방식 |
|---|---|
| 실 끌림 인형 | 플레이어 추적 |
| 바늘쥐 | 일정 거리에서 돌진 |
| 촛불 머리 인형 | 거리 유지 후 투사체 발사 |

완료 기준:

```text
각 몬스터가 서로 다른 방식으로 플레이어를 공격한다.
```

### 7단계: 방 시스템

구현할 것:

- 방 크기 고정
- 방 입장 시 몬스터 생성
- 모든 몬스터 처치 시 클리어
- 클리어 후 다음 방 이동

완료 기준:

```text
몬스터를 모두 처치하면 다음 방으로 이동할 수 있다.
```

### 8단계: 아이템 시스템

구현할 것:

- 아이템 데이터 생성
- 방 클리어 후 랜덤 아이템 드랍
- 아이템 획득 시 능력치 반영
- 패시브 아이템 적용

완료 기준:

```text
아이템을 먹으면 플레이어 능력치가 실제로 변한다.
```

### 9단계: 상태이상

구현할 상태이상:

| 상태이상 | 효과 |
|---|---|
| 출혈 | 일정 시간 지속 피해 |
| 화상 | 일정 시간 지속 피해 |
| 속박 | 이동 불가 |

완료 기준:

```text
무기 또는 아이템 효과로 적에게 상태이상이 적용된다.
```

### 10단계: 보스

구현할 것:

- 1층 보스 막 오른 배우
- 팔 휘두르기
- 돌진
- 잡몹 소환
- 조명 낙하
- 보스 체력바
- 승리 처리

완료 기준:

```text
보스방에 입장하면 보스가 등장하고, 체력을 모두 깎으면 승리 처리된다.
```

## 5. 코딩 규칙

Codex는 다음 규칙을 반드시 지켜야 합니다.

```text
1. 한 파일이 너무 길어지면 기능별로 분리한다.
2. 게임 데이터는 data 폴더에 분리한다.
3. 수치는 하드코딩하지 말고 상수 또는 데이터 객체로 관리한다.
4. 모든 객체는 update(deltaTime, game), draw(ctx) 흐름을 따른다.
5. 충돌 판정은 별도 유틸 함수로 분리한다.
6. 새 기능 추가 후 기존 기능이 깨지지 않게 확인한다.
7. 콘솔 에러가 없어야 한다.
8. 임시 그래픽은 도형으로 구현하고, 추후 스프라이트로 교체 가능하게 만든다.
```

## 6. 게임 루프 구조

```js
let lastTime = 0;

function gameLoop(timestamp) {
  const deltaTime = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  update(deltaTime);
  draw();

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
```

## 7. Entity 기본 구조

```js
class Entity {
  constructor(x, y, radius) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.isDead = false;
  }

  update(deltaTime, game) {}

  draw(ctx) {}
}
```

## 8. Player 구조

```js
class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 16;

    this.maxHp = 6;
    this.hp = this.maxHp;

    this.speed = 220;
    this.attackMultiplier = 1;
    this.attackSpeedMultiplier = 1;
    this.skillCooldownMultiplier = 1;

    this.weaponSlots = [];
    this.currentWeaponIndex = 0;

    this.dodgeCooldown = 1.2;
    this.dodgeTimer = 0;
  }

  update(deltaTime, game) {
    // 이동, 회피, 쿨타임 처리
  }

  draw(ctx) {
    // 임시 원형 플레이어 렌더링
  }
}
```

## 9. Weapon 데이터 구조

```js
export const weapons = [
  {
    id: "thread_knife",
    name: "낡은 실칼",
    type: "melee",
    damage: 10,
    cooldown: 0.35,
    range: 60,
    statusEffect: "bleed",
    skill: {
      name: "실 가르기",
      cooldown: 5,
      damage: 18,
      range: 160
    }
  },
  {
    id: "thread_bow",
    name: "실타래 활",
    type: "projectile",
    damage: 8,
    cooldown: 0.5,
    projectileSpeed: 420,
    statusEffect: "bind",
    skill: {
      name: "얽힘 화살",
      cooldown: 6,
      damage: 10,
      bindDuration: 2
    }
  },
  {
    id: "wax_staff",
    name: "촛농 지팡이",
    type: "magic",
    damage: 7,
    cooldown: 0.7,
    projectileSpeed: 260,
    statusEffect: "burn",
    skill: {
      name: "촛불 장판",
      cooldown: 8,
      damagePerSecond: 6,
      duration: 4,
      radius: 70
    }
  },
  {
    id: "puppeteer_scissors",
    name: "인형사의 가위",
    type: "heavy_melee",
    damage: 18,
    cooldown: 0.8,
    range: 85,
    statusEffect: "armor_break",
    skill: {
      name: "절단",
      cooldown: 10,
      executeThreshold: 0.2,
      bossDamage: 35
    }
  }
];
```

## 10. Item 데이터 구조

```js
export const items = [
  {
    id: "new_thread",
    name: "새 실뭉치",
    type: "stat",
    description: "최대 체력이 1 증가한다.",
    apply(player) {
      player.maxHp += 1;
      player.hp += 1;
    }
  },
  {
    id: "polish",
    name: "광택제",
    type: "stat",
    description: "공격력이 10% 증가한다.",
    apply(player) {
      player.attackMultiplier += 0.1;
    }
  },
  {
    id: "stage_shoes",
    name: "무대 신발",
    type: "stat",
    description: "이동속도가 10% 증가한다.",
    apply(player) {
      player.speed *= 1.1;
    }
  }
];
```

## 11. Enemy 데이터 구조

```js
export const enemies = [
  {
    id: "rag_doll",
    name: "실 끌림 인형",
    hp: 30,
    speed: 80,
    damage: 1,
    behavior: "chase"
  },
  {
    id: "needle_rat",
    name: "바늘쥐",
    hp: 22,
    speed: 120,
    damage: 1,
    behavior: "dash"
  },
  {
    id: "candle_head",
    name: "촛불 머리 인형",
    hp: 26,
    speed: 60,
    damage: 1,
    behavior: "ranged"
  },
  {
    id: "stuffed_bomber",
    name: "부풀어 오른 솜인형",
    hp: 20,
    speed: 55,
    damage: 2,
    behavior: "explode_on_death"
  },
  {
    id: "masked_clown",
    name: "가면 광대",
    hp: 35,
    speed: 50,
    damage: 2,
    behavior: "laser"
  }
];
```

## 12. UI 지침

| 위치 | UI |
|---|---|
| 좌상단 | 체력 |
| 하단 중앙 | 무기 슬롯 1~4 |
| 우하단 | 액티브 아이템 |
| 상단 중앙 | 현재 방 이름 또는 보스 체력 |
| 중앙 | 게임 화면 |

무기 슬롯 UI 예시:

```text
[1 낡은 실칼] [2 실타래 활] [3 촛농 지팡이] [4 인형사의 가위]
```

현재 선택 중인 무기는 테두리나 밝기로 강조합니다.

## 13. 밸런스 기준

### 일반 몬스터

| 구분 | 기준 |
|---|---|
| 약한 적 | 기본 공격 2~3대 |
| 중간 적 | 기본 공격 4~6대 |
| 강한 적 | 기본 공격 8~10대 |

### 보스

1층 보스는 약 60~90초 안에 처치 가능하게 설계합니다.

### 플레이어 체력

초기 체력은 6입니다. 일반 몬스터에게 약 6번 맞으면 사망하는 구조입니다.

## 14. 저장 기능

1차 프로토타입에서는 저장 기능을 필수로 하지 않습니다.

추후 추가할 경우 localStorage를 사용합니다.

저장할 수 있는 데이터:

- 최고 도달 층
- 처치한 보스 수
- 해금한 무기
- 해금한 아이템
- 설정값

## 15. 개발 원칙

처음부터 완성형 게임을 만들지 않습니다.

1차 목표는 다음입니다.

```text
움직인다.
공격한다.
무기를 바꾼다.
적이 나온다.
적을 죽인다.
아이템을 먹는다.
보스가 나온다.
```

그래픽, 사운드, 스토리, 연출은 그다음 단계에서 확장합니다.

