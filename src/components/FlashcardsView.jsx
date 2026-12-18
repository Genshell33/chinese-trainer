import React, { useMemo, useState } from 'react';
import { PenTool, RotateCw, Volume2 } from 'lucide-react';
import { speakChinese } from '../utils/tts';

export default function FlashcardsView({ words, sections, progress, onRateWord, onPracticeWord }) {
  const [sectionId, setSectionId] = useState('all');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const deck = useMemo(() => {
    const base = sectionId === 'all' ? words : words.filter((w) => w.sectionId === Number(sectionId));
    // Prioritize unlearned or lower-level words first
    return [...base].sort((a, b) => (progress[a.id]?.level || 0) - (progress[b.id]?.level || 0));
  }, [words, sectionId, progress]);

  const current = deck[index % Math.max(deck.length, 1)];

  function handleRate(levelDelta) {
    if (!current) return;
    onRateWord(current.id, levelDelta);
    setFlipped(false);
    setIndex((i) => (i + 1) % deck.length);
  }

  if (!current) {
    return <div className="card">В этом разделе пока нет слов.</div>;
  }

  return (
    <div className="page-stack narrow">
      <div className="card-header-row">
        <select
          value={sectionId}
          onChange={(e) => { setSectionId(e.target.value); setIndex(0); setFlipped(false); }}
        >
          <option value="all">Все разделы ({words.length})</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>{s.emoji} {s.id}. {s.title}</option>
          ))}
        </select>
        <span className="muted-sm">Карточка {(index % deck.length) + 1} / {deck.length}</span>
      </div>

      <div className={`flashcard ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(!flipped)}>
        <div className="fc-emoji">{current.emoji || '🀄'}</div>
        <div className="fc-hanzi">{current.hanzi}</div>
        <div className="fc-audio-row" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-outline btn-sm" onClick={() => speakChinese(current.hanzi, 0.9)}>
            <Volume2 size={16} /> Слушать
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => speakChinese(current.hanzi, 0.55)}>
            🐢 0.5x
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => onPracticeWord(current)}>
            <PenTool size={15} /> Пропись
          </button>
        </div>

        {flipped ? (
          <div className="fc-back">
            <div className="fc-pinyin">{current.pinyin}</div>
            <div className="fc-tr">{current.translation}</div>
            {current.measureWord && <div className="tag-mw">Счётное слово: {current.measureWord}</div>}
            {current.example && <div className="fc-example">{current.example}</div>}
          </div>
        ) : (
          <div className="fc-hint"><RotateCw size={15} /> Нажмите на карточку, чтобы увидеть перевод</div>
        )}
      </div>

      <div className="srs-buttons">
        <button className="btn srs-hard" onClick={() => handleRate(0)}>Не помню</button>
        <button className="btn srs-mid" onClick={() => handleRate(1)}>Сомневаюсь</button>
        <button className="btn srs-easy" onClick={() => handleRate(3)}>Знаю уверенно</button>
      </div>
    </div>
  );
}
