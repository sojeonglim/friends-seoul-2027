// script.txt 한 줄을 하나의 항목으로 바꾼다.
// 형식: "# 제목", "> 정보", "## 막", "[장면]", "(지문)", "배역: 대사"
const SPEAKER = /^([A-Za-z][A-Za-z .&']*?)\s*:\s(.*)$/;

// "Ross and Rachel" -> ["Ross", "Rachel"]
export function speakersOf(name) {
  return name.split(/\s+and\s+|\s*&\s*|\s*,\s*/).map(s => s.trim()).filter(Boolean);
}

export function parseScript(text) {
  const items = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('## ')) items.push({ type: 'act', text: line.slice(3) });
    else if (line.startsWith('# ')) items.push({ type: 'title', text: line.slice(2) });
    else if (line.startsWith('> ')) items.push({ type: 'meta', text: line.slice(2) });
    else if (line.startsWith('[')) items.push({ type: 'scene', text: line });
    else if (line.startsWith('(')) items.push({ type: 'direction', text: line });
    else {
      const m = line.match(SPEAKER);
      if (m) items.push({ type: 'line', speaker: m[1], speakers: speakersOf(m[1]), text: m[2] });
      else items.push({ type: 'unknown', text: line });
    }
  }
  return items;
}
