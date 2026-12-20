const TONE_MAP = {
  'ā': 1, 'ē': 1, 'ī': 1, 'ō': 1, 'ū': 1, 'ǖ': 1,
  'á': 2, 'é': 2, 'í': 2, 'ó': 2, 'ú': 2, 'ǘ': 2,
  'ǎ': 3, 'ě': 3, 'ǐ': 3, 'ǒ': 3, 'ǔ': 3, 'ǚ': 3,
  'à': 4, 'è': 4, 'ì': 4, 'ò': 4, 'ù': 4, 'ǜ': 4
};

const SYL_RE = /(?:zh|ch|sh|[bpmfdtnlgkhjqxzcsryw])?[aeiouüvāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+(?:ng(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|n(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|r(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]))?/gi;

export const TONE_SYMBOLS = {
  1: '1ˉ',
  2: '2ˊ',
  3: '3ˇ',
  4: '4ˋ',
  0: '0·'
};

export const TONE_NAMES = {
  1: '1-й (ровный)',
  2: '2-й (восходящий)',
  3: '3-й (нисходяще-восходящий)',
  4: '4-й (нисходящий)',
  0: 'нейтральный'
};

export function parseWordTones(hanzi, pinyin) {
  if (!hanzi || !pinyin) return null;
  if (/[a-zA-Z]/.test(hanzi) || hanzi.endsWith('儿')) return null;

  const hzChars = hanzi.match(/[\u4e00-\u9fff]/g) || [];
  if (hzChars.length === 0 || hzChars.length > 4) return null;

  const chunks = pinyin.trim().split(/[\s'’\-]+/).filter(Boolean);
  const syls = [];
  for (const ch of chunks) {
    const matches = ch.match(SYL_RE);
    if (matches) syls.push(...matches);
  }
  if (syls.length !== hzChars.length) return null;

  const tones = syls.map((s) => {
    const low = s.toLowerCase();
    for (let i = 0; i < low.length; i++) {
      if (TONE_MAP[low[i]]) return TONE_MAP[low[i]];
    }
    return 0;
  });

  return {
    chars: hzChars,
    syllables: syls,
    tones,
    patternKey: tones.join('-'),
    patternDisplay: tones.map((t) => TONE_SYMBOLS[t]).join('  ')
  };
}

export function generateToneDistractors(correctTones, count = 3) {
  const correctKey = correctTones.join('-');
  const seen = new Set([correctKey]);
  const out = [];
  const len = correctTones.length;

  let guard = 0;
  while (out.length < count && guard < 80) {
    guard++;
    const cand = [...correctTones];
    // Mutate 1 or 2 syllables
    const flips = len === 1 ? 1 : (Math.random() < 0.65 ? 1 : 2);
    for (let f = 0; f < flips; f++) {
      const idx = Math.floor(Math.random() * len);
      const pool = idx === 0 ? [1, 2, 3, 4] : [1, 2, 3, 4, 0];
      cand[idx] = pool[Math.floor(Math.random() * pool.length)];
    }
    const key = cand.join('-');
    if (!seen.has(key)) {
      seen.add(key);
      out.push({
        tones: cand,
        patternKey: key,
        patternDisplay: cand.map((t) => TONE_SYMBOLS[t]).join('  ')
      });
    }
  }
  return out;
}
