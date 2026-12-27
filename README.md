# Friends Seoul 2027 대본

사이트: https://sojeonglim.github.io/friends-seoul-2027/

배역 버튼을 누르면 그 배역의 대사가 강조된다. 주석이 있는 표현에는 점선 밑줄이 있고, 누르면 아래에서 설명 시트가 올라온다. 주석은 Hypothesis API(Public 그룹)에서 매번 읽는다 (`notes.js`). 상단 "주석" 버튼으로 켜고 끈다. 여러 배역을 고르면 배역마다 다른 색으로 강조된다.

- 왼쪽 위 화살표: 배역 목록 접기/펴기. 접으면 고른 배역이 화살표 옆 한 줄에 남고, 많으면 옆으로 밀어서 본다.
- 검색: 입력하면 결과가 표시된다. ▲▼ 버튼 또는 Enter / Shift+Enter로 결과 사이를 이동한다.
- 오른쪽 위 `1막 2막 3막`: 해당 막으로 이동.

## 섀도잉

`/shadowing/`: 대본이 노래 가사처럼 자동으로 올라간다. x1.0은 분당 150단어(전체 약 43분) 기준이고, 속도(x0.5~x2.0)나 목표 시간(분)으로 조절한다. 일시정지/이어서/처음으로, 진행 막대로 이동, 대본을 누르면 그 줄부터.

녹음은 스크롤과 따로 동작한다 (녹음 시작/일시정지/이어서/완료, 들어보기, 다운로드). 녹음은 브라우저 안에만 있고 서버로 보내지 않는다. 다운로드하지 않고 페이지를 닫으면 사라진다. 아이폰·갤럭시 기본 녹음 앱과 같은 .m4a(AAC)로 저장한다. 지원하지 않는 브라우저에서만 .webm.

## 단어 퀴즈

`/study-1/`: Hypothesis 주석 전체로 만든 퀴즈. 카드는 `study-1/cards.json`.

주석을 고친 뒤 퀴즈에 반영하려면 cards.json을 다시 만든다:

```
curl -s "https://api.hypothes.is/api/search?uri=https://sojeonglim.github.io/friends-seoul-2027/&limit=200&group=__world__" > /tmp/annotations.json
python3 study-1/build_cards.py /tmp/annotations.json script.txt study-1/cards.json study-1/audio.json
```

`study-1/exclude.json`: 퀴즈에서 뺄 주석 (주석 id와 표현). 태그 없는 주석도 자동으로 빠진다.

`study-1/audio.json`: 한 단어 카드의 발음 녹음 주소(Wikimedia Commons). 과거형·복수형 등은 원형 녹음.

## 대본 고치기

대본은 `script.txt` 하나다. GitHub 웹에서 이 파일을 고치고 커밋하면 1분쯤 뒤 사이트에 반영된다.

한 줄에 하나씩, 줄 맨 앞 모양으로 종류가 정해진다.

| 줄 모양 | 뜻 |
|---|---|
| `Ross: 대사 (지문)` | 대사. 대사 안의 `( )`는 기울임으로 보인다 |
| `Ross and Rachel: 대사` | 함께 하는 대사. 둘 중 하나를 고르면 강조 |
| `All: 대사` | 전원 대사. 누구를 골라도 강조 |
| `## 2막` | 막 제목 |
| `[Scene: Barry's office]` | 장면 |
| `(Ross has entered.)` | 줄 전체가 지문 |
| `# Friends`, `> 연출: …` | 표지 |

- 배역 이름은 철자를 똑같이 써야 같은 배역으로 묶인다 (`Joey`, `joey`는 다른 배역).
- 대사 하나는 한 줄에 쓴다. 줄을 나누면 다음 줄은 형식에 맞지 않는다.

## 파일

- `script.txt`: 대본. 원본은 `[최종본] Friends Script.hwp`에서 추출.
- `index.html`, `parse.js`: 뷰어.
- `tests/parse.test.mjs`: 형식 검사. `node --test tests/parse.test.mjs`
