export const gyeongseong = {
  title: "경성의 밤",
  scene: {
    locations: [
      { map: "studio", title: "사진관 실내", image: "gyeongseong/main.png?v=gs-five-clues" },
      { map: "alley", title: "사진관 옆 골목", image: "gyeongseong/studio-alley.png" }
    ],
    period: "일제강점기 · 경성",
    video: {
      src: "gyeongseong/Gyeongseong.mp4",
      poster: "gyeongseong/teaser.jpg"
    },
    description: [
      "경성의 큰길에 가로등이 하나둘 켜질 무렵, 한 골목에서 사진관 직원 이점례가 숨진 채 발견됐습니다. 해당 직원이 일하던 사진관의 창문 바로 아래였습니다.",
      "당시 현장에 있던 사람은 사진관 주인 윤덕수와 근처를 지나던 조선총독부 외사과 직원 사이 마사히로, 경성안과의원 간호부 한옥순, 순사 다나카 겐지였습니다."
    ],
    objective: "창문 하나를 사이에 두고 그날 밤 무슨 일이 벌어졌을까요?"
  },
  confirmClues: true,
  clues: [
    {
      title: "상가 안내도",
      action: "상가 안내도 보기",
      mapLabel: "상가 안내도",
      location: "alley",
      position: [4, 14],
      image: "gyeongseong/neighborhood.png"
    },
    {
      title: "수사기록",
      action: "수사기록 확인하기",
      mapLabel: "수사기록",
      location: "studio",
      position: [95, 76],
      align: "end",
      image: "gyeongseong/investigation.png"
    },
    {
      title: "인화실",
      action: "인화실 살펴보기",
      mapLabel: "인화실",
      location: "studio",
      position: [81, 25],
      align: "end",
      image: "gyeongseong/darkroom-white.png?v=gs-five-clues",
      redLightImage: "gyeongseong/darkroom.png?v=gs-five-clues"
    },
    {
      title: "소지품",
      action: "소지품 살펴보기",
      mapLabel: "소지품",
      location: "alley",
      position: [97, 74],
      align: "end",
      image: "gyeongseong/belongings.png"
    },
    {
      title: "사진 보관함",
      action: "사진 보관함 열기",
      mapLabel: "보관함",
      location: "studio",
      position: [99, 52],
      align: "end",
      image: "gyeongseong/photo-storage.png",
      printFolder: "gyeongseong/prints",
      // Center, size and rotation on the 1600 × 1280 cabinet.
      prints: [
        [976, 277, 175, 116, 1.3], [680, 436, 178, 120, 1.4],
        [1327, 436, 180, 120, -0.86], [346, 596, 192, 127, 1],
        [997, 754, 179, 120, -1.53], [952, 914, 96, 129, 2.9],
        [302, 941, 197, 252, -4.2], [465, 965, 170, 215, 3.3],
        [754, 984, 246, 164, -2.4], [642, 1090, 235, 49, 3.5]
      ]
    }
  ],
  hints: [
    "인화실에 걸려 있는 사진 속 인물들을 자세히 살펴보세요.",
    "초동 수사 기록을 다시 살펴보세요. 당시 상황에서 가장 자연스럽게 범행을 저지를 수 있었던 사람은 누구일까요?",
    "피해자에게는 다른 사람들과 구별되는 특별한 점이 있었습니다. 인화실의 조명을 바꿔 가며 관찰하고, 다른 단서들과 연결 지어 그 특징이 무엇인지 추리해 보세요.",
    { video: "gyeongseong/letter-pov.mp4", poster: "gyeongseong/letter-preview.jpg" }
  ],
  suspects: [
    { id: "yun-deoksu", name: "윤덕수", portrait: "gyeongseong/suspects/yun-deoksu.png", role: "사진관 주인 · 46세", relationship: "이점례의 고용주" },
    { id: "choi-byeongho", name: "사이 마사히로", portrait: "gyeongseong/suspects/choi-byeongho.png", role: "조선총독부 외사과 직원 · 30세", relationship: "한옥순의 남편" },
    { id: "han-oksun", name: "한옥순", portrait: "gyeongseong/suspects/han-oksun.png", role: "경성안과의원 간호부 · 28세", relationship: "사이 마사히로의 아내" },
    { id: "tanaka-kenji", name: "다나카 겐지", portrait: "gyeongseong/suspects/tanaka-kenji.png", role: "일본인 순사 · 39세", relationship: "사진관 일대를 순찰" }
  ],
  answer: {
    question: "이점례를 살해한 사람은 누구인가요?",
    suspectId: "han-oksun"
  }
};
