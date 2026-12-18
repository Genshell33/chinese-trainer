export function speakChinese(text, rate = 0.9) {
  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  window.speechSynthesis.cancel();
  const clean = text.replace(/\(.*?\)/g, '').replace(/[（【].*?[）】]/g, '').trim();
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = 'zh-CN';
  utter.rate = rate;

  const voices = window.speechSynthesis.getVoices();
  const zhVoice = voices.find((v) => v.lang && v.lang.toLowerCase().includes('zh'));
  if (zhVoice) {
    utter.voice = zhVoice;
  }
  window.speechSynthesis.speak(utter);
  return true;
}

export function extractChineseChars(str) {
  if (!str) return [];
  const matches = str.match(/[\u4e00-\u9fff]/g);
  return matches ? Array.from(new Set(matches)) : [];
}
