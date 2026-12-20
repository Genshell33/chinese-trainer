import React, { useMemo, useState } from 'react';
import { Download, FileText, PenTool, Search, Volume2 } from 'lucide-react';
import { getWordStatusKey, speakChinese, STATUS_META } from '../utils/tts';
import { downloadWordsJson, downloadWordsMarkdown } from '../utils/exportWords';

export default function DictionaryView({ words, sections, progress, onPracticeWord }) {
  const [sectionId, setSectionId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return words.filter((w) => {
      if (sectionId !== 'all' && w.sectionId !== Number(sectionId)) return false;
      if (statusFilter !== 'all' && getWordStatusKey(progress, w.id) !== statusFilter) return false;
      if (!q) return true;
      return (
        w.hanzi.includes(q) ||
        w.pinyin.toLowerCase().includes(q) ||
        w.translation.toLowerCase().includes(q)
      );
    });
  }, [words, sectionId, statusFilter, query, progress]);

  const isFiltered = sectionId !== 'all' || statusFilter !== 'all' || query.trim() !== '';

  return (
    <div className="page-stack">
      <section className="card">
        <div className="filter-bar">
          <div className="search-box">
            <Search size={16} className="shrink-0" />
            <input
              placeholder="Поиск: иероглиф, пиньинь, перевод..."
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
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">Все статусы</option>
            <option value="unknown">Не помню</option>
            <option value="unsure">Сомневаюсь</option>
            <option value="known">Знаю уверенно</option>
          </select>
        </div>

        <div className="dict-export-strip">
          <span className="muted-sm">
            Показано: <strong>{filtered.length}</strong> из {words.length}
          </span>
          <div className="row-actions">
            <button
              className="btn btn-outline btn-sm"
              onClick={() => downloadWordsJson(filtered, isFiltered ? 'hanzilab-filtered' : 'hanzilab-all')}
              title="Скачать показанные слова в JSON"
            >
              <Download size={14} /> JSON ({filtered.length})
            </button>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => downloadWordsMarkdown(filtered, sections, progress, isFiltered ? 'hanzilab-filtered' : 'hanzilab-dictionary')}
              title="Скачать показанные слова в Markdown (.md)"
            >
              <FileText size={14} /> Markdown ({filtered.length})
            </button>
          </div>
        </div>
      </section>

      <div className="dict-grid">
        {filtered.map((w) => {
          const stKey = getWordStatusKey(progress, w.id);
          const meta = STATUS_META[stKey];
          return (
            <div key={w.id} className="word-card">
              <div className="word-top">
                <div className="word-emoji">{w.emoji || '🀄'}</div>
                <div className="word-main">
                  <div className="word-hanzi-row">
                    <span className="hanzi-lg">{w.hanzi}</span>
                    {w.measureWord && <span className="tag-mw">сч. {w.measureWord}</span>}
                  </div>
                  <div className="pinyin-txt">{w.pinyin}</div>
                </div>
                <span className={`status-pill ${meta.className}`}>{meta.label}</span>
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
