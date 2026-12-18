import React, { useEffect, useMemo, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { ChevronLeft, ChevronRight, Eye, EyeOff, PenTool, Play, Shuffle, Volume2 } from 'lucide-react';
import { extractChineseChars, speakChinese } from '../utils/tts';

export default function WritingView({ words, sections, selectedWord, onSelectWord }) {
  const writerContainerRef = useRef(null);
  const writerRef = useRef(null);

  const [sectionId, setSectionId] = useState('all');
  const [charIndex, setCharIndex] = useState(0);
  const [showOutline, setShowOutline] = useState(true);
  const [quizStatus, setQuizStatus] = useState('Нажмите «Анимация» или «Писать по чертам»');
  const [customInput, setCustomInput] = useState('');

  const filteredWords = useMemo(() => {
    const base = sectionId === 'all' ? words : words.filter((w) => w.sectionId === Number(sectionId));
    return base.length ? base : words;
  }, [words, sectionId]);

  const currentWordIdx = useMemo(() => {
    if (!selectedWord) return 0;
    const idx = filteredWords.findIndex((w) => w.id === selectedWord.id);
    return idx >= 0 ? idx : -1;
  }, [filteredWords, selectedWord]);

  const activeWord = selectedWord || filteredWords[0];
  const chars = useMemo(() => extractChineseChars(activeWord?.hanzi || '汉'), [activeWord]);
  const activeChar = chars[charIndex] || chars[0] || '汉';

  useEffect(() => {
    if (charIndex >= chars.length) {
      setCharIndex(0);
    }
  }, [chars.length, charIndex]);

  useEffect(() => {
    if (!writerContainerRef.current) return;
    writerContainerRef.current.innerHTML = '';

    const size = Math.min(260, Math.max(190, window.innerWidth - 88));
    const writer = HanziWriter.create(writerContainerRef.current, activeChar, {
      width: size,
      height: size,
      padding: 14,
      showOutline,
      strokeAnimationSpeed: 1,
      delayBetweenStrokes: 260,
      strokeColor: '#1f2937',
      radicalColor: '#b91c1c',
      outlineColor: '#d6d3d1',
      drawingColor: '#b91c1c',
      drawingWidth: 18,
      showHintAfterMisses: 2
    });
    writerRef.current = writer;
    setQuizStatus(`Иероглиф «${activeChar}» готов к тренировке`);

    return () => {
      if (writerContainerRef.current) {
        writerContainerRef.current.innerHTML = '';
      }
    };
  }, [activeChar, showOutline]);

  function stepNext() {
    if (charIndex < chars.length - 1) {
      setCharIndex(charIndex + 1);
      return;
    }
    const nextIdx = currentWordIdx >= 0 ? (currentWordIdx + 1) % filteredWords.length : 0;
    setCharIndex(0);
    onSelectWord(filteredWords[nextIdx]);
  }

  function stepPrev() {
    if (charIndex > 0) {
      setCharIndex(charIndex - 1);
      return;
    }
    const prevIdx = currentWordIdx >= 0
      ? (currentWordIdx - 1 + filteredWords.length) % filteredWords.length
      : filteredWords.length - 1;
    const prevWord = filteredWords[prevIdx];
    const prevChars = extractChineseChars(prevWord?.hanzi || '汉');
    setCharIndex(Math.max(0, prevChars.length - 1));
    onSelectWord(prevWord);
  }

  useEffect(() => {
    function onKeyDown(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') stepNext();
      if (e.key === 'ArrowLeft') stepPrev();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function handleAnimate() {
    if (!writerRef.current) return;
    setQuizStatus('Показываю порядок черт...');
    writerRef.current.animateCharacter({
      onComplete: () => setQuizStatus('Анимация завершена — попробуйте повторить!')
    });
  }

  function handleQuiz() {
    if (!writerRef.current) return;
    setQuizStatus('Ведите черты пальцем или мышкой по порядку!');
    writerRef.current.quiz({
      onMistake: () => setQuizStatus('Неверная черта — обратите внимание на направление и порядок.'),
      onCorrectStroke: (data) => {
        setQuizStatus(`Верно! Осталось черт: ${data.strokesRemaining}`);
      },
      onComplete: (summary) => {
        setQuizStatus(`Отлично! Иероглиф «${activeChar}» написан (ошибок: ${summary.totalMistakes}).`);
      }
    });
  }

  function handleCustomJump(e) {
    e.preventDefault();
    const found = extractChineseChars(customInput);
    if (!found.length) return;
    setCharIndex(0);
    onSelectWord({
      id: 'custom_' + Date.now(),
      hanzi: customInput.trim(),
      pinyin: '',
      translation: 'Произвольный ввод'
    });
    setCustomInput('');
  }

  return (
    <div className="page-stack narrow">
      <section className="card compact-card">
        <div className="filter-bar">
          <select
            value={sectionId}
            onChange={(e) => {
              const val = e.target.value;
              setSectionId(val);
              const nextPool = val === 'all' ? words : words.filter((w) => w.sectionId === Number(val));
              setCharIndex(0);
              if (nextPool.length) onSelectWord(nextPool[0]);
            }}
          >
            <option value="all">Все разделы ({words.length})</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id}>{s.emoji} {s.id}. {s.title}</option>
            ))}
          </select>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const rnd = filteredWords[Math.floor(Math.random() * filteredWords.length)];
              setCharIndex(0);
              onSelectWord(rnd);
            }}
          >
            <Shuffle size={15} /> Случайный
          </button>
        </div>
      </section>

      <section className="card">
        <div className="carousel-nav-bar" style={{ marginBottom: 12 }}>
          <button className="btn btn-outline btn-sm" onClick={stepPrev}>
            <ChevronLeft size={18} /> Назад
          </button>
          <span className="muted-sm">
            {currentWordIdx >= 0
              ? <>Слово <strong>{currentWordIdx + 1}</strong> / {filteredWords.length}</>
              : 'Свой ввод'}
          </span>
          <button className="btn btn-outline btn-sm" onClick={stepNext}>
            Вперёд <ChevronRight size={18} />
          </button>
        </div>

        <div className="writing-header">
          <div style={{ minWidth: 0 }}>
            <h2>{activeWord.hanzi} <span className="pinyin-inline">{activeWord.pinyin}</span></h2>
            <p className="muted-sm">{activeWord.translation}</p>
          </div>
          <button className="btn btn-outline btn-sm shrink-0" onClick={() => speakChinese(activeWord.hanzi)}>
            <Volume2 size={16} /> Озвучить
          </button>
        </div>

        {chars.length > 1 && (
          <div className="char-tabs">
            {chars.map((ch, idx) => (
              <button
                key={idx}
                className={`char-pill ${idx === charIndex ? 'active' : ''}`}
                onClick={() => setCharIndex(idx)}
              >
                {ch}
              </button>
            ))}
          </div>
        )}

        <div className="mizige-stage">
          <svg className="mizige-grid" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line x1="0" y1="0" x2="100" y2="100" stroke="#e7e5e4" strokeDasharray="3 3" />
            <line x1="100" y1="0" x2="0" y2="100" stroke="#e7e5e4" strokeDasharray="3 3" />
            <line x1="50" y1="0" x2="50" y2="100" stroke="#d6d3d1" strokeDasharray="4 4" />
            <line x1="0" y1="50" x2="100" y2="50" stroke="#d6d3d1" strokeDasharray="4 4" />
          </svg>
          <div ref={writerContainerRef} className="hanzi-canvas" />
        </div>

        <div className="status-banner">{quizStatus}</div>

        <div className="writing-controls-grid">
          <button className="btn btn-primary" onClick={handleAnimate}>
            <Play size={16} /> Анимация черт
          </button>
          <button className="btn btn-accent" onClick={handleQuiz}>
            <PenTool size={16} /> Писать по чертам
          </button>
          <button className="btn btn-outline full-span" onClick={() => setShowOutline((v) => !v)}>
            {showOutline ? <><EyeOff size={15} /> Скрыть контур</> : <><Eye size={15} /> Показать контур</>}
          </button>
        </div>
      </section>

      <section className="card">
        <form onSubmit={handleCustomJump} className="add-task-row" style={{ margin: 0 }}>
          <input
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Вставьте любой иероглиф (например: 图书馆)..."
          />
          <button className="btn btn-outline" type="submit">Открыть</button>
        </form>
      </section>
    </div>
  );
}
