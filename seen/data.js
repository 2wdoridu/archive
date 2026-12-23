// SEEN(본 공연·전시·영화) 데이터. 최신순으로 적는다.
// 이미지 비율은 3:4(1080×1440). 휴대폰 카메라 기본 비율이자 인스타그램 그리드 비율이다.
// ticket: "pass" 이면 콘서트 표 대신 고개 통행권 그림을 쓴다(ticket.js).
// frame: "enaga" 이면 카드 테두리를 흰머리오목눈이로 바꾼다(frame-enaga.js). 없으면 금박 아치.
// scene 이 있는 항목은 목록 칸과 상세에 그 3D 장면을 그대로 띄우고, 없으면 img 를 보인다.
const SEEN = [
  { id: "akmu-paradise-of-rumors-gangneung", kind: "콘서트", title: "소문의 낙원", date: "2026.11.07", place: "강릉 스피드 스케이팅 경기장", time: "17:00", scene: "scene/paradise.html", poster: "img/paradise-first.webp" },
  { id: "nissho-pass-hokkaido", kind: "여행", title: "닛쇼 고개", date: "2026.08.30", place: "홋카이도 시미즈초 닛쇼 고개 전망대", time: "16:48", ticket: "pass", frame: "enaga", scene: "scene/nissho.html", poster: "img/nissho-first.webp?v=20261223-21" },
];
