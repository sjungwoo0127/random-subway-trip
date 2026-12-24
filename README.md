# 랜덤 지하철 여행

지하철역 하나를 뽑아 떠나는 데이트 웹입니다. 달리는 열차의 브레이크를 당기면 오늘 내릴 역이 나옵니다.

- **가볍게**: 서울 1~9호선
- **멀리**: 수도권 23개 노선
- **시간으로 선택하기**: 지금 있는 곳에서 30분, 1시간, 1시간 30분, 2시간 안에 갈 수 있는 역

위치는 시간으로 선택할 때만, 폰 안에서 시간을 계산하는 데만 쓰고 어디로도 보내지 않습니다.

## 실행

Node.js 24 이상이 필요합니다.

```sh
npm install
npx playwright install chromium webkit
npm run dev      # 개발 서버
npm run verify   # 타입, 린트, 역 데이터 대조, 단위 테스트, 빌드, 브라우저 테스트
```

## 그림

- 원본은 `art/`의 [Aseprite](https://www.aseprite.org) 파일입니다. 동작마다 태그가 붙어 있습니다.
- 고친 뒤 `npm run art`를 실행하면 `src/art`로 내보냅니다. Aseprite가 설치되어 있어야 합니다. 빠뜨리면 테스트가 알려줍니다.
- 분홍색(`#ff00ff`, `#b000b0`, `#ff80ff`)으로 칠한 자리는 뽑힌 노선의 색으로 바뀝니다.

## 역 데이터

- 원본과 소요시간의 출처: [data/source](data/source/README.md)
- 노선별 역 순서, 색, 소요시간: `data/line-order.json`
- 고친 뒤 `npm run data`를 실행하면 원본과 대조하고, 어긋난 곳이 없을 때만 `src/data/lines.json`을 만듭니다.

설계 문서는 [docs/brainstorming](docs/brainstorming/2026-12-25-random-subway-trip-br.md)에 있습니다.
