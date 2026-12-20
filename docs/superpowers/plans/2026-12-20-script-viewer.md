# 대본 뷰어 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** HWP에서 뽑은 대본을 `script.txt`로 두고, `index.html`이 배역 하이라이트와 함께 보여준다.

**Architecture:** 정적 파일 3개(`script.txt`, `index.html`, `README.md`). `index.html`이 `script.txt`를 fetch해 줄 단위로 파싱·렌더링. 빌드 없음, GitHub Pages(main, /) 배포.

**Tech Stack:** 순수 HTML/CSS/JS. 파서 테스트는 Node 내장 `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-20-script-viewer-design.md`

## Global Constraints
- 한 줄 = 대사 하나 (`Name: text`). 막 `# N막`, 장면 `[...]`, 지문 `(...)`.
- 외부 라이브러리 없음. localStorage 접근은 try/catch.
- 기존 PDF/pdfjs 파일은 삭제 커밋으로 제거, force push 금지.

## Review Focus
- 대사 안의 콜론(`3:00 A.M`)을 화자 구분자로 오인하지 않아야 함 → 화자는 줄 맨 앞 `^[A-Za-z][A-Za-z .&']*:` 만.
- `Ross and Rachel:` / `All:` 공동 대사 하이라이트.
- 대사 중간 지문 `(mortified)`는 기울임으로 표시.
- localStorage가 막혀도 페이지가 동작.
- `script.txt`에 빈 줄이 있어도 무시.

---

### Task 1: script.txt 생성 및 정리
**Files:** Create `script.txt`; Delete `pdfjs/`, `script.pdf`
- [ ] HWP 추출본을 `script.txt`로 정리: 배역 오타 통일, 화자 없는 줄 앞 대사에 병합, `# 1막`/`# 2막`/`# 3막`, 표지 정보는 맨 위 `#`가 아닌 메타 줄로 유지.
- [ ] 검증: 화자·막·장면·지문 어디에도 속하지 않는 줄이 0개.

### Task 2: 파서 + 뷰어
**Files:** Create `index.html`, `tests/parse.test.mjs`
**Interfaces:** `parseScript(text: string) -> Array<{type:'act'|'scene'|'direction'|'line'|'meta', text, speakers?: string[]}>`, `speakersOf(name) -> string[]` (`All` → `['All']`, `A and B` → `['A','B']`).
- [ ] 테스트: 대사/공동대사/막/장면/지문/`3:00` 케이스.
- [ ] 구현, 테스트 통과, 로컬 서버로 렌더링 확인.

### Task 3: README + 배포
- [ ] README에 대본 수정 규칙. 커밋·push, Pages 빌드 후 200 확인.
