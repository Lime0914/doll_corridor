export const weaponUpgrades = {
  thread_knife: {
    upgradedName: "되감은 실칼",
    color: "#ffb0b8",
    changes: {
      damage: 13,
      range: 72,
      skill: {
        range: 210
      }
    },
    blacksmithLine: "칼등에 실을 다시 감았다. 이제 베인 자리는 쉽게 닫히지 않을 거다."
  },
  thread_bow: {
    upgradedName: "매듭 활",
    color: "#7ef0d6",
    changes: {
      damage: 10,
      projectileSpeed: 500,
      skill: {
        bindDuration: 2.5,
        bindRadius: 92
      }
    },
    blacksmithLine: "시위를 더 팽팽하게 당겨놨다. 이제 네 화살은 맞히는 것보다 붙잡는 데 더 익숙할 거다."
  },
  wax_staff: {
    upgradedName: "녹아내린 지팡이",
    color: "#ff8f4f",
    changes: {
      damage: 9,
      skill: {
        radius: 92,
        duration: 4.8
      }
    },
    blacksmithLine: "심지를 깊게 박아뒀다. 한 번 붙은 불은 쉽게 꺼지지 않을 거다."
  },
  puppeteer_scissors: {
    upgradedName: "막내림 가위",
    color: "#f2d083",
    changes: {
      damage: 23,
      range: 104,
      cooldown: 0.78,
      skill: {
        executeThreshold: 0.25,
        bossDamage: 45
      }
    },
    blacksmithLine: "날을 맞물리게 했다. 이제 닫히는 순간, 작은 막 하나쯤은 끝낼 수 있겠지."
  }
};
