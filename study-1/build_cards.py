"""Hypothesis 주석을 퀴즈 카드(cards.json)로 바꾼다.

사용법: python3 build_cards.py annotations.json script.txt cards.json audio.json
  annotations.json : Hypothesis 검색 API 응답 (rows)
  audio.json       : {"단어": "mp3 주소"} 발음 녹음 (없으면 빈 객체)

같은 폴더의 exclude.json({"주석 id": "표현"})에 든 주석은 퀴즈에서 뺀다.
"""
import json
import re
import sys

TYPE = {'vocab': '단어', 'idiom': '숙어', 'phrasal-verb': '구동사', 'grammar': '문법', 'action': '행동 묘사', 'culture': '문화'}
ORDER = ['vocab', 'idiom', 'phrasal-verb', 'grammar', 'action', 'culture']
ABBR = ('Mr.', 'Mrs.', 'Ms.', 'Dr.', 'St.')


def quote_of(r):
    return [x for x in r['target'][0]['selector'] if x['type'] == 'TextQuoteSelector'][0]['exact']


def field(t, *names):
    for n in names:
        m = re.search(r'^- \*\*' + re.escape(n) + r'\*\*: (.+)$', t, re.M)
        if m:
            return m.group(1).strip()
    return ''


def sentence(line, quote):
    """대사에서 표현이 든 문장만 고른다. 지문 안에 있으면 그 지문 + 바로 뒤 문장."""
    body = line.split(': ', 1)[1] if re.match(r"^[A-Za-z][A-Za-z .&']*: ", line) else line
    m = re.search(r'\([^)]*\)', body)
    for d in re.finditer(r'\([^)]*\)', body):
        if quote in d.group(0):
            rest = body[d.end():].strip()
            nxt = re.split(r'(?<=[.!?])\s', rest, maxsplit=1)[0] if rest else ''
            return (d.group(0) + (' ' + nxt if nxt and len(nxt) < 60 else '')).strip()
    text = re.sub(r'\s+', ' ', re.sub(r'\([^)]*\)|～', ' ', body)).strip()
    raw = re.split(r'(?<=[.!?])\s+', text)
    sents = []
    for s in raw:
        if sents and (sents[-1].endswith(ABBR) or len(sents[-1]) < 4):
            sents[-1] += ' ' + s
        else:
            sents.append(s)
    hit = next((s for s in sents if quote in s), None)
    if not hit:
        hit = text if quote in text else body
    if len(hit) > 140:  # 너무 길면 표현 주변 쉼표 구간만
        parts = hit.split(', ')
        i = next((k for k, p in enumerate(parts) if quote in p), 0)
        lo, hi = max(0, i - 1), min(len(parts), i + 2)
        hit = ('…' if lo > 0 else '') + ', '.join(parts[lo:hi]) + ('…' if hi < len(parts) else '')
    if quote not in hit:
        hit = body
    return hit


def build(rows, script_lines, audio, exclude=()):
    cards = []
    for r in rows:
        if r['id'] in exclude:
            continue
        t = r['text']
        if not r['tags'] or r['tags'][0] not in TYPE:  # 태그 없는 주석(극 배경지식 등)은 퀴즈에서 뺀다
            continue
        tag = r['tags'][0]
        q = quote_of(r)
        line = next((l for l in script_lines if q in l), '')
        if not line:
            continue
        head_m = re.match(r'\*\*(.+?)\*\*', t)
        head = head_m.group(1) if head_m else q
        img = re.search(r'!\[\]\((https?://[^)]+)\)', t)
        credit = re.search(r'^사진: (.+)$', t, re.M)
        c = {'id': r['id'], 'type': tag, 'typeLabel': TYPE[tag], 'quote': q, 'line': line,
             'sentence': sentence(line, q)}
        if tag == 'culture':
            name = re.sub(r'\s*\(.+\)$', '', head)
            ko = re.search(r'\((.+)\)$', head)
            paras = [p.strip() for p in t.split('\n\n') if p.strip() and not p.startswith(('![](', '사진:', '**'))]
            c.update(word=name if head_m else q, ko=ko.group(1) if ko else '',
                     meaning=paras[0] if paras else '',
                     image=img.group(1) if img else None, credit=credit.group(1).strip() if credit else '')
        else:
            word = re.sub(r'\s*\(.+\)$', '', head)
            meaning = field(t, '뜻', 'snap 뜻')
            if not meaning:  # plugs처럼 설명 문단만 있는 경우
                paras = [p.strip() for p in t.split('\n\n') if p.strip() and not p.startswith(('-', '![](', '사진:', '**'))]
                meaning = re.split(r'(?<=[.다])\s', paras[0])[0] if paras else ''
            c.update(word=word, meaning=meaning,
                     syn=field(t, '유의어', '비슷한 표현'), ant=field(t, '반의어'))
        a = audio.get(c['word'].lower())
        c['audio'] = [{'say': c['word'].lower(), 'url': a}] if a and len(c['word'].split()) == 1 else []
        cards.append(c)
    # 대본 순서, 같은 줄이면 종류 순
    pos = {l: i for i, l in enumerate(script_lines)}
    cards.sort(key=lambda c: (pos.get(c['line'], 0), c['line'].find(c['quote']), ORDER.index(c['type'])))
    return cards


if __name__ == '__main__':
    ann, script, out, audio_path = sys.argv[1:5]
    rows = json.load(open(ann))['rows']
    lines = open(script, encoding='utf-8').read().split('\n')
    audio = json.load(open(audio_path))
    import os
    ex_path = os.path.join(os.path.dirname(os.path.abspath(out)), 'exclude.json')
    exclude = json.load(open(ex_path)) if os.path.exists(ex_path) else {}
    cards = build(rows, lines, audio, exclude)
    json.dump(cards, open(out, 'w'), ensure_ascii=False, indent=1)
    print(len(cards), 'cards')
