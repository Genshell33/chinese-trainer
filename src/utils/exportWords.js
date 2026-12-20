import { getWordStatusKey, STATUS_META } from './tts';

function triggerDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildCleanWordsJson(words) {
  const clean = words.map((w) => ({
    hanzi: w.hanzi,
    pinyin: w.pinyin || '',
    translation: w.translation || '',
    sectionId: w.sectionId || 11,
    example: w.example || '',
    measureWord: w.measureWord || '',
    emoji: w.emoji || '🀄'
  }));
  return JSON.stringify(clean, null, 2);
}

export function downloadWordsJson(words, prefix = 'hanzilab-words') {
  const date = new Date().toISOString().slice(0, 10);
  const json = buildCleanWordsJson(words);
  triggerDownload(json, `${prefix}-${date}.json`, 'application/json;charset=utf-8');
}

function escapeMd(val) {
  return String(val || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

export function buildWordsMarkdown(words, sections, progress = {}) {
  const date = new Date().toISOString().slice(0, 10);
  const counts = { known: 0, unsure: 0, unknown: 0 };
  for (const w of words) {
    counts[getWordStatusKey(progress, w.id)] += 1;
  }

  const sectionMap = new Map(sections.map((s) => [s.id, s]));
  const grouped = new Map();
  for (const w of words) {
    const sid = w.sectionId || 99;
    if (!grouped.has(sid)) grouped.set(sid, []);
    grouped.get(sid).push(w);
  }

  const sortedSectionIds = Array.from(grouped.keys()).sort((a, b) => a - b);

  const lines = [
    `# Словарь китайского языка (экспорт из HanziLab)`,
    ``,
    `> **Дата выгрузки:** ${date} · **Всего слов:** ${words.length} · **Знаю уверенно:** ${counts.known} · **Сомневаюсь:** ${counts.unsure} · **Не помню:** ${counts.unknown}`,
    ``,
    `## Оглавление`,
    ``
  ];

  for (const sid of sortedSectionIds) {
    const sec = sectionMap.get(sid);
    const title = sec ? `${sec.id}. ${sec.title}` : `Раздел ${sid}`;
    const list = grouped.get(sid);
    lines.push(`- **${title}** — ${list.length} сл.`);
  }

  lines.push('');

  for (const sid of sortedSectionIds) {
    const sec = sectionMap.get(sid);
    const title = sec ? `${sec.emoji || ''} ${sec.id}. ${sec.title}`.trim() : `Раздел ${sid}`;
    const list = grouped.get(sid);

    lines.push(`---`, ``, `## ${title} (${list.length})`, ``);
    lines.push(`| № | Иероглиф | Пиньинь | Перевод | Сч. слово | Пример | Статус |`);
    lines.push(`| :---: | :--- | :--- | :--- | :---: | :--- | :--- |`);

    list.forEach((w, idx) => {
      const stKey = getWordStatusKey(progress, w.id);
      const stLabel = STATUS_META[stKey]?.label || 'Не помню';
      lines.push(
        `| ${idx + 1} | **${escapeMd(w.hanzi)}** | ${escapeMd(w.pinyin)} | ${escapeMd(w.translation)} | ${escapeMd(w.measureWord) || '—'} | ${escapeMd(w.example) || '—'} | ${stLabel} |`
      );
    });
    lines.push('');
  }

  return lines.join('\n');
}

export function downloadWordsMarkdown(words, sections, progress = {}, prefix = 'hanzilab-dictionary') {
  const date = new Date().toISOString().slice(0, 10);
  const md = buildWordsMarkdown(words, sections, progress);
  triggerDownload(md, `${prefix}-${date}.md`, 'text/markdown;charset=utf-8');
}
