/**
 * 코도리 사진 갤러리 설정 (file:// 포함 모든 환경에서 동작)
 *
 * 빈 배열이면 `images/kodori-hero.png` 한 장만 시도하고, 실패 시 기본 🐨 이모지(또는 `?svg=1`이면 SVG) 폴백입니다.
 * 여러 장을 쓰려면 PNG를 `images/`에 넣고 아래 배열에 경로를 추가하세요.
 */
window.KODORI_GALLERY = {
  home: [
    "images/kodori-looking.jpg",
    "images/kodori-standing.jpg",
  ],
  timer: {
    focus: ["images/kodori-looking.jpg"],
    sleepy: ["images/kodori-standing.jpg"],
    sparkle: ["images/kodori-looking.jpg"],
  },
};
