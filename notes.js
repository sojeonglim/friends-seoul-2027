// Hypothesis 공개 주석을 대본에 밑줄로 표시하고, 누르면 아래에서 올라오는 시트로 보여 준다.
// 주석은 매번 Hypothesis API에서 읽는다 (Public 그룹이라 로그인 필요 없음).

const API = 'https://api.hypothes.is/api/search';
const PAGE = 'https://sojeonglim.github.io/friends-seoul-2027/';
const TYPE = { vocab: '단어', idiom: '숙어', 'phrasal-verb': '구동사', grammar: '문법', action: '행동 묘사', culture: '문화' };

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// 주석 본문(마크다운 일부)을 HTML로: 굵게, 기울임, 이미지, 목록, 문단
function mdToHtml(md) {
  const inline = s => esc(s)
    .replace(/!\[\]\((https?:\/\/[^)\s]+)\)/g, '<img src="$1" alt="" loading="lazy">')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>');
  return md.split(/\n{2,}/).map(block => {
    const lines = block.split('\n');
    if (lines.every(l => /^- /.test(l))) return '<ul>' + lines.map(l => `<li>${inline(l.slice(2))}</li>`).join('') + '</ul>';
    if (/^!\[\]\(/.test(block.trim())) return `<figure>${inline(block.trim())}</figure>`;
    if (/^사진: /.test(block)) return `<p class="credit">${inline(block)}</p>`;
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('');
}

// 주석을 "핵심"(뜻·유의어·반의어 등)과 "더 보기"(사전·바꿔 말하면·뉘앙스 등)로 나눈다
const MORE = ['사전', '바꿔 말하면', '뉘앙스', '구조', '비슷한 표현', 'turtle'];
function split(text) {
  const blocks = text.split(/\n{2,}/);
  const head = blocks[0].startsWith('**') ? blocks.shift() : '';
  const main = [], more = [];
  for (const b of blocks) {
    if (b.split('\n').every(l => /^- /.test(l))) {
      const m = [], x = [];
      for (const l of b.split('\n')) (MORE.some(k => l.startsWith(`- **${k}`)) ? x : m).push(l);
      if (m.length) main.push(m.join('\n'));
      if (x.length) more.push(x.join('\n'));
    } else main.push(b);
  }
  return { head, main: main.join('\n\n'), more: more.join('\n\n') };
}

// 대본 텍스트(본문 전체 textContent) 위치 → DOM Range
function rangeAt(root, start, end) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let pos = 0, r = document.createRange(), sSet = false, n;
  while ((n = w.nextNode())) {
    const len = n.data.length;
    if (!sSet && start < pos + len) { r.setStart(n, start - pos); sSet = true; }
    if (sSet && end <= pos + len) { r.setEnd(n, end - pos); return r; }
    pos += len;
  }
  return null;
}

// 주석이 가리키는 글자를 찾는다: 저장된 위치가 맞으면 그대로, 아니면 앞뒤 문맥으로 다시 찾기
function locate(text, sel) {
  const q = sel.find(s => s.type === 'TextQuoteSelector'); if (!q) return null;
  const p = sel.find(s => s.type === 'TextPositionSelector');
  if (p && text.slice(p.start, p.end) === q.exact) return [p.start, p.end];
  const ctx = (q.prefix || '') + q.exact + (q.suffix || '');
  let i = text.indexOf(ctx);
  if (i >= 0) return [i + (q.prefix || '').length, i + (q.prefix || '').length + q.exact.length];
  const hits = []; let k = -1;
  while ((k = text.indexOf(q.exact, k + 1)) >= 0) hits.push(k);
  if (hits.length === 1) return [hits[0], hits[0] + q.exact.length];
  if (hits.length && p) { const best = hits.reduce((a, b) => Math.abs(b - p.start) < Math.abs(a - p.start) ? b : a); return [best, best + q.exact.length]; }
  return null;
}

// 밑줄 감싸기: 범위가 여러 텍스트 노드에 걸쳐도 노드마다 감싼다
function wrap(range, id) {
  const nodes = [], w = document.createTreeWalker(range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentNode : range.commonAncestorContainer, NodeFilter.SHOW_TEXT);
  let n; while ((n = w.nextNode())) if (range.intersectsNode(n)) nodes.push(n);
  const made = [];
  for (const t of nodes) {
    const s = t === range.startContainer ? range.startOffset : 0;
    const e = t === range.endContainer ? range.endOffset : t.data.length;
    if (e <= s) continue;
    const mid = t.splitText(s); mid.splitText(e - s);
    const u = document.createElement('span'); u.className = 'note'; u.dataset.ids = id;
    u.setAttribute('role', 'button'); u.tabIndex = 0;
    mid.replaceWith(u); u.append(mid); made.push(u);
  }
  return made;
}

// 한 번에 최대 200개라서, 마지막 주석의 작성 시각 다음부터 이어서 받는다 (search_after)
export async function fetchAll() {
  const all = [], seen = new Set();
  let after = '';
  for (let page = 0; page < 50; page++) {
    const url = `${API}?uri=${encodeURIComponent(PAGE)}&group=__world__&limit=200&sort=created&order=asc`
      + (after ? `&search_after=${encodeURIComponent(after)}` : '');
    const res = await fetch(url);
    if (!res.ok) throw new Error('주석 ' + res.status);
    const rows = (await res.json()).rows;
    for (const r of rows) if (!seen.has(r.id)) { seen.add(r.id); all.push(r); }
    if (rows.length < 200) break;
    after = rows[rows.length - 1].created;
  }
  return all;
}

export async function loadNotes(root) {
  const rows = (await fetchAll()).filter(r => r.target && r.target[0] && r.target[0].selector);
  const text = root.textContent;
  // 위치 계산을 먼저 다 하고, 뒤에서부터 감싸야 앞의 위치가 밀리지 않는다
  const found = [];
  for (const r of rows) { const at = locate(text, r.target[0].selector); if (at) found.push({ r, at }); }
  found.sort((a, b) => b.at[0] - a.at[0]);
  const notes = new Map();
  for (const { r, at } of found) {
    const range = rangeAt(root, at[0], at[1]); if (!range) continue;
    const els = wrap(range, r.id);
    if (els.length) notes.set(r.id, { ...r, els });
  }
  return { notes, missed: rows.length - notes.size };
}

// ---- 아래 시트 ----
export function initSheet(notes) {
  const sheet = document.getElementById('sheet'), body = document.getElementById('sheetBody');
  const scrim = document.getElementById('scrim');
  let list = [], idx = 0, lastEl = null;

  // 같은 줄(문단)에 있는 주석들을 대본 순서대로 묶는다
  const lineOf = el => el.closest('p, h2');
  const order = [...notes.values()].sort((a, b) =>
    a.els[0].compareDocumentPosition(b.els[0]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

  function show() {
    const n = list[idx], { head, main, more } = split(n.text);
    const tag = n.tags && n.tags[0];
    document.querySelectorAll('.note.cur').forEach(e => e.classList.remove('cur'));
    n.els.forEach(e => e.classList.add('cur'));
    body.innerHTML = `
      <div class="sh-top">
        ${tag && TYPE[tag] ? `<span class="sh-type">${esc(TYPE[tag])}</span>` : ''}
        ${list.length > 1 ? `<span class="sh-pager"><button data-go="-1" aria-label="이전 주석"${idx ? '' : ' disabled'}>‹</button>${idx + 1} / ${list.length}<button data-go="1" aria-label="다음 주석"${idx < list.length - 1 ? '' : ' disabled'}>›</button></span>` : ''}
        <button class="sh-close" data-close aria-label="닫기">✕</button>
      </div>
      ${head ? `<h3 class="sh-head">${mdToHtml(head).replace(/^<p>|<\/p>$/g, '')}</h3>` : `<h3 class="sh-head">${esc(n.els.map(e => e.textContent).join(''))}</h3>`}
      <div class="sh-main">${mdToHtml(main)}</div>
      ${more ? `<details class="sh-more"><summary>더 보기</summary>${mdToHtml(more)}</details>` : ''}`;
    body.scrollTop = 0;
  }

  function open(el) {
    const p = lineOf(el);
    const ids = new Set(el.dataset.ids.split(' '));
    list = order.filter(n => lineOf(n.els[0]) === p);
    idx = Math.max(0, list.findIndex(n => ids.has(n.id)));
    lastEl = el;
    show();
    sheet.hidden = scrim.hidden = false;
    requestAnimationFrame(() => { sheet.classList.add('open'); scrim.classList.add('open'); });
    // 누른 표현이 시트에 가리지 않도록 위로 올린다. 사진이 늦게 열리면 시트가 커지므로 그때 한 번 더
    const keepVisible = () => {
      if (sheet.hidden || lastEl !== el) return;
      const top = innerHeight - sheet.offsetHeight;
      const r = el.getBoundingClientRect();
      if (r.bottom > top - 12) scrollBy({ top: r.bottom - (top - 12) + 24 });
    };
    requestAnimationFrame(keepVisible);
    body.querySelectorAll('img').forEach(img => { if (!img.complete) img.addEventListener('load', keepVisible, { once: true }); });
    sheet.focus({ preventScroll: true });
  }

  function close() {
    sheet.classList.remove('open'); scrim.classList.remove('open');
    document.querySelectorAll('.note.cur').forEach(e => e.classList.remove('cur'));
    setTimeout(() => { sheet.hidden = scrim.hidden = true; }, 200);
    lastEl && lastEl.focus({ preventScroll: true });
  }

  document.getElementById('script').addEventListener('click', e => {
    const el = e.target.closest('.note'); if (el) open(el);
  });
  document.getElementById('script').addEventListener('keydown', e => {
    const el = e.target.closest && e.target.closest('.note');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(el); }
  });
  body.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { idx += +g.dataset.go; show(); return; }
    if (e.target.closest('[data-close]')) close();
  });
  scrim.addEventListener('click', close);
  document.addEventListener('keydown', e => {
    if (sheet.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight' && idx < list.length - 1) { idx++; show(); }
    else if (e.key === 'ArrowLeft' && idx > 0) { idx--; show(); }
  });

  // 손잡이를 아래로 끌면 닫힘, 좌우로 밀면 같은 줄의 다른 주석
  let sx = 0, sy = 0, dragging = false;
  sheet.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; dragging = body.scrollTop <= 0; }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (!dragging) return; const dy = e.touches[0].clientY - sy;
    if (dy > 0) sheet.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  sheet.addEventListener('touchend', e => {
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    sheet.style.transform = '';
    if (dragging && dy > 80 && Math.abs(dy) > Math.abs(dx)) { close(); return; }
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0 && idx < list.length - 1) { idx++; show(); }
      else if (dx > 0 && idx > 0) { idx--; show(); }
    }
  });
}
