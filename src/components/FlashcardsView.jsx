import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, PenTool, RotateCw, Shuffle, Volume2 } from 'lucide-react';
import { getWordStatusKey, speakChinese, STATUS_META } from '../utils/tts';

export default function FlashcardsView({ words, sections, progress, onRateWord, onPracticeWord }) {
  const [sectionId, setSectionId] = useState('all');
  const [statusTab, setStatusTab] = useState('unknown'); // unknown | unsure | known | all
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const touchStartX = useRef(null);

  const sectionWords = useMemo(() => {
    return sectionId === 'all' ? words : words.filter((w) => w.sectionId === Number(sectionId));
  }, [words, sectionId]);

  const counts = useMemo(() => {
    const res = { unknown: 0, unsure: 0, known: 0, all: sectionWords.length };
    for (const w of sectionWords) {
      res[getWordStatusKey(progress, w.id)] += 1;
    }
    return res;
  }, [sectionWords, progress]);

  const deck = useMemo(() => {
    const base = statusTab === 'all'
      ? sectionWords
      : sectionWords.filter((w) => getWordStatusKey(progress, w.id) === statusTab);

    if (shuffleSeed === 0) return base;
    const arr = [...base];
    // Deterministic-ish shuffle triggered by button
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [sectionWords, statusTab, progress, shuffleSeed]);

  // Keep index safely inside bounds when deck shrinks
  useEffect(() => {
    if (deck.length === 0) {
      setIndex(0);
    } else if (index >= deck.length) {
      setIndex(0);
    }
  }, [deck.length, index]);

  const current = deck[index];

  function goPrev() {
    if (!deck.length) return;
    setFlipped(false);
    setIndex((i) => (i - 1 + deck.length) % deck.length);
  }

  function goNext() {
    if (!deck.length) return;
    setFlipped(false);
    setIndex((i) => (i + 1) % deck.length);
  }

  function handleRate(targetStatusKey) {
    if (!current) return;
    const newLevel = STATUS_META[targetStatusKey].level;
    const staysInCurrentDeck = statusTab === 'all' || statusTab === targetStatusKey;
    onRateWord(current.id, newLevel);
    setFlipped(false);
    if (staysInCurrentDeck && deck.length > 1) {
      setIndex((i) => (i + 1) % deck.length);
    } else if (!staysInCurrentDeck) {
      // Current card leaves this filtered carousel; next card shifts into the same index
      setIndex((i) => (deck.length > 1 ? i % (deck.length - 1) : 0));
    }
  }

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e) {
    if (touchStartX.current === null) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(diff) > 55) {
      if (diff > 0) goPrev();
      else goNext();
    }
  }

  const currentStatusKey = current ? getWordStatusKey(progress, current.id) : 'unknown';
  const currentMeta = STATUS_META[currentStatusKey];

  return (
    <div className="page-stack narrow">
      <section className="card compact-card">
        <div className="filter-bar">
          <select
            value={sectionId}
            onChange={(e) => { setSectionId(e.target.value); setIndex(0); setFlipped(false); }}
          >
            <option value="all">Все разделы ({words.length})</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>{s.emoji} {s.id}. {s.title}</option>
            ))}
          </select>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => { setShuffleSeed((s) => s + 1); setIndex(0); setFlipped(false); }}
            title="Перемешать карточки"
          >
            <Shuffle size={15} /> Перемешать
          </button>
        </div>

        <div className="status-carousel-tabs">
          <button
            className={`st-tab st-unknown ${statusTab === 'unknown' ? 'active' : ''}`}
            onClick={() => { setStatusTab('unknown'); setIndex(0); setFlipped(false); }}
          >
            <span>Не помню</span>
            <strong>{counts.unknown}</strong>
          </button>
          <button
            className={`st-tab st-unsure ${statusTab === 'unsure' ? 'active' : ''}`}
            onClick={() => { setStatusTab('unsure'); setIndex(0); setFlipped(false); }}
          >
            <span>Сомневаюсь</span>
            <strong>{counts.unsure}</strong>
          </button>
          <button
            className={`st-tab st-known ${statusTab === 'known' ? 'active' : ''}`}
            onClick={() => { setStatusTab('known'); setIndex(0); setFlipped(false); }}
          >
            <span>Знаю</span>
            <strong>{counts.known}</strong>
          </button>
          <button
            className={`st-tab st-all ${statusTab === 'all' ? 'active' : ''}`}
            onClick={() => { setStatusTab('all'); setIndex(0); setFlipped(false); }}
          >
            <span>Все слова</span>
            <strong>{counts.all}</strong>
          </button>
        </div>
      </section>

      {!current ? (
        <section className="card empty-box">
          <h3>В этой категории пока пусто</h3>
          <p className="muted-sm">
            {statusTab === 'unknown'
              ? 'Отлично! В выбранном разделе не осталось слов со статусом «Не помню».'
              : 'Переключитесь на другую категорию карусели или выберите другой раздел.'}
          </p>
          <div className="row-actions center" style={{ marginTop: 12 }}>
            <button className="btn btn-primary btn-sm" onClick={() => { setStatusTab('all'); setIndex(0); }}>
              Показать все слова ({counts.all})
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="carousel-nav-bar">
            <button className="btn btn-outline btn-sm" onClick={goPrev} disabled={deck.length <= 1}>
              <ChevronLeft size={18} /> Назад
            </button>
            <span className="muted-sm">
              <strong>{index + 1}</strong> / {deck.length}
            </span>
            <button className="btn btn-outline btn-sm" onClick={goNext} disabled={deck.length <= 1}>
              Вперёд <ChevronRight size={18} />
            </button>
          </div>

          <div
            className={`flashcard ${flipped ? 'flipped' : ''}`}
            onClick={() => setFlipped(!flipped)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="fc-top-status">
              <span className={`status-pill ${currentMeta.className}`}>{currentMeta.label}</span>
            </div>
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
            <button
              className={`btn srs-hard ${currentStatusKey === 'unknown' ? 'is-current' : ''}`}
              onClick={() => handleRate('unknown')}
            >
              Не помню
            </button>
            <button
              className={`btn srs-mid ${currentStatusKey === 'unsure' ? 'is-current' : ''}`}
              onClick={() => handleRate('unsure')}
            >
              Сомневаюсь
            </button>
            <button
              className={`btn srs-easy ${currentStatusKey === 'known' ? 'is-current' : ''}`}
              onClick={() => handleRate('known')}
            >
              Знаю уверенно
            </button>
          </div>
        </>
      )}
    </div>
  );
}
