import React, { useMemo, useState } from 'react';
import { PenTool, Search, Volume2 } from 'lucide-react';
import { speakChinese } from '../utils/tts';

export default function DictionaryView({ words, sections, progress, onPracticeWord }) {
  const [sectionId, setSectionId] = useState('all');
  const [query, setQuery] = useState('');
  const [onlyExtra, setOnlyExtra] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return words.filter((w) => {
      if (sectionId !== 'all' && w.sectionId !== Number(sectionId)) return false;
      if (onlyExtra && !w.isExtra) return false;
      if (!q) return true;
      return (
        w.hanzi.includes(q) ||
        w.pinyin.toLowerCase().includes(q) ||
        w.translation.toLowerCase().includes(q)
      );
    });
  }, [words, sectionId, query, onlyExtra]);

  return (
    <div className="page-stack">
      <section className="card">
        <div className="filter-bar">
          <div className="search-box">
            <Search size={16} />
            <input
              placeholder="Поиск: иероглиф, пиньинь или перевод..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
            <option value="all">Все разделы ({words.length})</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>{s.emoji} {s.id}. {s.title}</option>
            ))}
          </select>
          <label className="inline-check">
            <input type="checkbox" checked={onlyExtra} onChange={(e) => setOnlyExtra(e.target.checked)} />
            Только доп. (@)
          </label>
        </div>
      </section>

      <div className="dict-grid">
        {filtered.map((w) => {
          const level = progress[w.id]?.level || 0;
          return (
            <div key={w.id} className="word-card">
              <div className="word-top">
                <div className="word-emoji">{w.emoji || '🀄'}</div>
                <div className="word-main">
                  <div className="word-hanzi-row">
                    <span className="hanzi-lg">{w.hanzi}</span>
                    {w.isExtra && <span className="tag-at" title="Вне базового учебника">@</span>}
                    {w.measureWord && <span className="tag-mw">сч. {w.measureWord}</span>}
                  </div>
                  <div className="pinyin-txt">{w.pinyin}</div>
                </div>
                <span className={`mastery-dot lv-${level}`} title={`Уровень: ${level}/3`} />
              </div>

              <div className="word-tr">{w.translation}</div>
              {w.example && <div className="word-ex">{w.example}</div>}

              <div className="word-actions">
                <button className="btn btn-ghost btn-sm" onClick={() => speakChinese(w.hanzi, 0.9)}>
                  <Volume2 size={15} /> Озвучить
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => speakChinese(w.hanzi, 0.55)}>
                  🐢 Медленно
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => onPracticeWord(w)}>
                  <PenTool size={14} /> Черты
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
