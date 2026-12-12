export const gyeongseong = {
  title: "경성의 밤",
  scene: {
    locations: [
      { map: "studio", title: "사진관 실내", image: "gyeongseong/main.png" },
      { map: "alley", title: "사진관 옆 골목", image: "gyeongseong/alley.png" }
    ],
    period: "일제강점기 · 경성",
    video: {
      src: "gyeongseong/Gyeongseong.mp4",
      poster: "gyeongseong/teaser.jpg"
    },
    description: [
      "경성의 큰길에 가로등이 하나둘 켜질 무렵, 한 사진관 옆 골목에서 스물네 살의 직원 이점례가 숨진 채 발견됐습니다. 그가 일하던 사진관의 창문 바로 아래였습니다.",
      "그날 사진관 주인 윤덕수는 사진을 찍으러 온 부부를 맞고 있었습니다. 남편 최병호는 조선총독부 고관들과의 친분을 곧잘 내세우는 무역상이었고, 아내 한옥순은 여학교 교사였습니다.",
      "일대를 순찰하던 일본인 순사 다나카 겐지도 사진관에 와 있었습니다."
    ],
    objective: "창문 하나를 사이에 두고 그날 밤 무슨 일이 벌어졌을까요?"
  },
  confirmClues: true,
  clues: [],
  hints: ["", "", "", ""],
  suspects: [
    { id: "yun-deoksu", name: "윤덕수", portrait: "gyeongseong/suspects/yun-deoksu.png", role: "사진관 주인 · 46세", relationship: "이점례의 고용주" },
    { id: "choi-byeongho", name: "최병호", portrait: "gyeongseong/suspects/choi-byeongho.png", role: "무역상 · 30세", relationship: "한옥순의 남편" },
    { id: "han-oksun", name: "한옥순", portrait: "gyeongseong/suspects/han-oksun.png", role: "여학교 교사 · 28세", relationship: "최병호의 아내" },
    { id: "tanaka-kenji", name: "다나카 겐지", portrait: "gyeongseong/suspects/tanaka-kenji.png", role: "일본인 순사 · 39세", relationship: "사진관 일대를 순찰" }
  ],
  answer: {
    question: "이점례를 살해한 사람은 누구인가요?",
    suspectId: "han-oksun"
  }
};
