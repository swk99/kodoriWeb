# 코도리 스터디 타이머 (웹)

브라우저에서 동작하는 간단한 공부 타이머입니다. **데이터는 기기 안(브라우저 `localStorage`)에만 저장**되며, 서버로 전송되지 않습니다.

## 실행 방법

### 로컬 서버 (권장)

`KodoriWeb` 폴더 안에서:

```bash
npx serve .
```

또는 프로젝트 루트에서:

```bash
npx serve KodoriWeb
```

출력된 주소(예: `http://localhost:3000`)로 접속합니다. 로컬 서버를 쓰면 **Service Worker**가 등록되어 오프라인에서도 기본 화면이 열리기 쉽습니다.

### `file://`로 직접 열기

`index.html`을 더블클릭해 `file:///.../KodoriWeb/index.html` 형태로 열 수 있습니다. 이 프로젝트는 **일반 스크립트(`app.js`)** 로 동작하도록 맞춰 두었기 때문에 **Chrome / Edge에서도 버튼·모달이 동작**해야 합니다.

다만 브라우저·OS마다 `file://` 에서의 제한(일부 API, 캐시, PWA 설치 등)이 다를 수 있으므로, **가능하면 위의 `npx serve` 로 `http://localhost` 에서 여는 것을 권장**합니다.

## 마스코트: 기본 🐨 이모지 · 실사(선택)

홈·타이머 마스코트는 기본으로 **큰 코알라 이모지(🐨)** 가 보입니다. `images/kodori-hero.png` 또는 **`kodori-gallery.config.js`** 로 지정한 사진이 **정상적으로 로드되면 그 이미지로 바뀝니다**(이미지가 우선). 파일이 없거나 로드에 실패하면 **🐨**이 유지됩니다.

디버그용으로 이미지 실패 시 **옛 인라인 SVG**를 쓰려면 주소에 **`?svg=1`** 을 붙이세요(일반 사용에서는 생략).

### 한 장만 쓸 때

1. 누끼(투명 배경) PNG를 준비합니다.
2. 파일 이름을 **`kodori-hero.png`** 로 저장합니다.
3. `KodoriWeb/images/kodori-hero.png` 경로에 둡니다.

### 여러 장·타이머 구간별 사진

1. PNG를 `KodoriWeb/images/` 안에 원하는 이름으로 넣습니다.
2. **`kodori-gallery.config.js`** 를 열어 `window.KODORI_GALLERY` 를 수정합니다. (`index.html` 에서 `app.js` 보다 먼저 로드되며, `file://` 로 열어도 동작합니다.)
   - **`home`**: 홈에 돌아올 때마다 `sessionStorage`의 `kodori_home_idx`로 순서를 바꿔 가며 표시합니다.
   - **`timer.focus` / `timer.sleepy` / `timer.sparkle`**: 집중 25분 미만 / 25분 이상 60분 미만 / 60분 이상 구간으로 무드가 바뀔 때마다 해당 배열에서 **무작위**로 한 장을 고릅니다.
3. 모든 배열을 **빈 배열**로 두면 위의 **단일 `kodori-hero.png`** 만 시도합니다(갤러리 비활성).
4. 타이머의 특정 구간 배열이 비어 있으면 **`home`의 첫 항목** → 없으면 **`kodori-hero.png`** → 로드 실패 시 **🐨**(또는 `?svg=1`이면 SVG) 순으로 맞춥니다.

필드 모양은 `images/kodori-gallery.json` 예시 파일을 참고하면 됩니다. (앱은 JSON을 읽지 않으며, 설정은 JS 파일만 사용합니다.)

자세한 단계는 `images/README.txt`(한국어)를 참고하세요.

## iPhone Safari에서 홈 화면에 추가

1. Safari로 사이트를 엽니다. (HTTPS 또는 로컬 개발 주소)
2. 하단 **공유** 버튼을 탭합니다.
3. **홈 화면에 추가**를 선택합니다.
4. 이름을 확인한 뒤 **추가**합니다.

`manifest.webmanifest`와 Apple 메타 태그로 **앱처럼 전체 화면**에 가깝게 실행할 수 있습니다. 아이콘은 SVG를 사용합니다.

## 기능 요약

- **「공부 시작!」** → 과목 입력 모달 → 타이머 (시:분:초, 경과 시간에 따른 무드 표시; 마스코트는 기본 🐨, 설정 시 구간별 실사 이미지)
- **STOP** → 세션 `{ id, subject, startISO, endISO }` 저장 후 홈으로
- **기록**: 영국(`Europe/London`, BST/GMT) 기준 날짜로 묶어서 시간대·소요 시간·**하루 합계** 표시

## 테마

시스템 밝기/어둠(`prefers-color-scheme`)을 따르며, 상단 **테마** 버튼으로 밝음/어둠을 고정할 수 있습니다. 설정은 같은 기기의 `localStorage`에 저장됩니다.

## 접근성

- 모달에 **포커스 트랩**과 **Esc로 닫기** (타이머 실행 중이 아닐 때)
- 주요 버튼에 `aria-label` 등 보조 설명

## 파일 구성

- `index.html` — 마크업
- `styles.css` — 스타일
- `kodori-gallery.config.js` — 실사 여러 장 경로 설정 (`window.KODORI_GALLERY`, 빈 배열이면 단일 히어로 PNG 모드)
- `app.js` — 로직 (classic script, `file://` 호환)
- `manifest.webmanifest` — PWA 메타
- `sw.js` — 선택적 캐시 (`localhost` / `127.0.0.1` / `[::1]` 에서만 등록)
- `icons/kodori-favicon.svg` — 파비콘
- `images/` — 선택: `kodori-hero.png` 실사 캐릭터, 갤러리용 PNG, `kodori-gallery.json`(구조 예시)
