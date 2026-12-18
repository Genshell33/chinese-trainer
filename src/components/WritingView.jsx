import React, { useEffect, useMemo, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import { Eye, EyeOff, PenTool, Play, RotateCcw, Volume2 } from 'lucide-react';
import { extractChineseChars, speakChinese } from '../utils/tts';

export default function WritingView({ words, selectedWord, onSelectWord }) {
  const writerContainerRef = useRef(null);
  const writerRef = useRef(null);

  const activeWord = selectedWord || words[0];
  const chars = useMemo(() => extractChineseChars(activeWord?.hanzi || '汉'), [activeWord]);
  const [charIndex, setCharIndex] = useState(0);
  const [showOutline, setShowOutline] = useState(true);
  const [quizStatus, setQuizStatus] = useState('Нажмите «Анимация» или «Писать по чертам»');
  const [customInput, setCustomInput] = useState('');

  const activeChar = chars[charIndex] || chars[0] || '汉';

  useEffect(() => {
    setCharIndex(0);
  }, [activeWord?.id, activeWord?.hanzi]);

  useEffect(() => {
    if (!writerContainerRef.current) return;
    writerContainerRef.current.innerHTML = '';

    const size = Math.min(280, window.innerWidth - 64);
    const writer = HanziWriter.create(writerContainerRef.current, activeChar, {
      width: size,
      height: size,
      padding: 16,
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
      <section className="card">
        <div className="writing-header">
          <div>
            <h2>{activeWord.hanzi} <span className="pinyin-inline">{activeWord.pinyin}</span></h2>
            <p className="muted-sm">{activeWord.translation}</p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => speakChinese(activeWord.hanzi)}>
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

        <div className="row-actions center wrap">
          <button className="btn btn-primary" onClick={handleAnimate}>
            <Play size={16} /> Анимация черт
          </button>
          <button className="btn btn-accent" onClick={handleQuiz}>
            <PenTool size={16} /> Писать по чертам
          </button>
          <button className="btn btn-outline" onClick={() => setShowOutline((v) => !v)}>
            {showOutline ? <><EyeOff size={15} /> Скрыть контур</> : <><Eye size={15} /> Показать контур</>}
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => {
              const rnd = words[Math.floor(Math.random() * words.length)];
              onSelectWord(rnd);
            }}
          >
            <RotateCcw size={15} /> Случайное слово
          </button>
        </div>
      </section>

      <section className="card">
        <form onSubmit={handleCustomJump} className="add-task-row">
          <input
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Вставьте любой иероглиф (например: 图书馆 или 药剂师)..."
          />
          <button className="btn btn-outline" type="submit">Открыть пропись</button>
        </form>
      </section>
    </div>
  );
}
