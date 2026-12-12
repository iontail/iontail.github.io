export const gyeongseong = {
  title: "경성의 밤",
  scene: {
    title: "사진관 전경",
    image: "gyeongseong/main.png",
    period: "일제강점기 · 경성",
    video: {
      src: "gyeongseong/Gyeongseong.mp4",
      poster: "gyeongseong/teaser.jpg"
    },
    description: ["해가 저문 경성. 큰길에 불이 하나둘 켜지고, 그 너머 골목은 어둠에 잠깁니다."]
  },
  confirmClues: true,
  clues: [
    { title: "사진관 옆 골목", image: "gyeongseong/alley.png", action: "창밖 살펴보기", mapLabel: "창밖", position: [94, 30], align: "end" }
  ],
  hints: ["", "", "", ""],
  suspects: [
    { id: "yun-deoksu", name: "윤덕수", portrait: "gyeongseong/suspects/yun-deoksu.png", role: "사진관 주인 · 46세", relationship: "이점례의 고용주" },
    { id: "choi-byeongho", name: "최병호", portrait: "gyeongseong/suspects/choi-byeongho.png", role: "사진관 손님 · 30세", relationship: "한옥순의 남편" },
    { id: "han-oksun", name: "한옥순", portrait: "gyeongseong/suspects/han-oksun.png", role: "사진관 손님 · 28세", relationship: "최병호의 아내" },
    { id: "tanaka-kenji", name: "다나카 겐지", portrait: "gyeongseong/suspects/tanaka-kenji.png", role: "일본인 순사 · 39세", relationship: "사진관 일대를 순찰" }
  ],
  answer: {
    question: "이점례를 살해한 사람은 누구인가요?",
    suspectId: "han-oksun"
  }
};
