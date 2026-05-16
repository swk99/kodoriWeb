코도리 실제 사진(누끼 PNG) 사용 안내

■ 한 장만 쓸 때 (기본 동작)
1. PNG(누끼) 또는 JPG로 준비합니다.
2. 파일 이름을 kodori-hero.png 로 저장합니다.
3. 이 images 폴더에 넣습니다.
4. 파일이 없거나 로드에 실패하면 기본으로 큰 코알라 이모지(🐨)가 보입니다. (디버그: 주소에 ?svg=1 을 붙이면 실패 시 SVG 캐릭터 폴백)

■ 여러 장(홈·타이머 구간별) 쓰기
1. 원하는 만큼 PNG/JPG를 이 images 폴더에 넣습니다. (파일 이름은 자유, 예: kodori-focus-1.png)
2. 프로젝트 루트(KodoriWeb 폴더)의 kodori-gallery.config.js 를 엽니다.
3. window.KODORI_GALLERY 안에 경로를 적습니다.
   - home: 홈 화면에서 돌아가며 보여 줄 사진 목록
   - timer.focus / timer.sleepy / timer.sparkle: 경과 시간 구간(25분·60분 기준)마다 바뀔 때 그 구간에서 골라 쓸 사진
4. 배열을 비워 두면 kodori-hero.png 한 장만 시도하고, 실패 시 🐨(또는 ?svg=1 이면 SVG) 폴백입니다.
5. 타이머 구간 배열이 비어 있으면 home 의 첫 번째 항목 → 없으면 kodori-hero.png → 실패 시 🐨(또는 ?svg=1 이면 SVG) 순으로 맞춥니다.

■ JSON 예시 파일
images/kodori-gallery.json 은 필드 구조를 보여 주는 예시입니다. 앱은 이 파일을 읽지 않고,
file:// 환경에서도 동작하도록 kodori-gallery.config.js 만 사용합니다.
