# 감사일기장 (PWA)

하루 감사한 일 3가지와 기분 5종을 날짜별로 적는 휴대폰 감사일기장입니다.
연속 기록·이번 달 기록 수·지난 감사 랜덤 회상·검색·기분 필터·JSON 백업을 지원하며,
인터넷 없이도 열리는 설치형 웹앱(PWA)입니다. 기록은 이 기기의 브라우저 안에만 저장됩니다.

- 앱: <https://jsbianca-ui.github.io/Homepage/gratitude-diary/>
- 피클 미니앱: `7000e755-2d07-41fe-83c7-499947c15380`

## 홈 화면에 앱으로 설치하기 (안드로이드 크롬)

1. 크롬에서 위 주소를 엽니다.
2. 화면 위 배너나 「보관함」 탭의 **「📲 앱으로 설치하기」** 버튼을 누릅니다.
3. 버튼이 보이지 않거나 열리지 않으면 크롬 오른쪽 위 **⋮ → 「앱 설치」** 또는 **「홈 화면에 추가」**를 누릅니다.
4. 홈 화면에 생긴 「감사일기장」 아이콘으로 열면 주소창 없는 앱 화면으로 열립니다.

## 파일

```
index.html              앱 전체 (스타일·스크립트 포함, 외부 요청 없음)
manifest.json           PWA 설치 정보 (id·start_url·scope = /Homepage/gratitude-diary/)
sw.js                   전용 오프라인 캐시 서비스 워커 (gratitude-diary- 캐시)
icon.svg                아이콘 원본
icon-192.png            아이콘 192×192
icon-512.png            아이콘 512×512
icon-maskable-512.png   아이콘 512×512 (maskable)
apple-touch-icon.png    아이콘 180×180 (iOS 홈 화면)
```

## 저장·백업

- 기록은 `localStorage`에 날짜별로 한 키씩 저장됩니다 (`gd:entry:YYYY-MM-DD`).
- 「보관함」 탭에서 JSON 파일로 내보내기/가져오기(병합·덮어쓰기)를 할 수 있습니다.
- 웹 앱(PWA)과 피클 미니앱은 저장 공간이 서로 다르므로, 옮길 때는 JSON 백업 파일을 사용하세요.
- 서비스 워커 표시 이름·캐시는 이 앱(`gratitude-diary-`) 전용이며, 범위(`/Homepage/gratitude-diary/`) 밖의 요청은 가로채지 않습니다.
