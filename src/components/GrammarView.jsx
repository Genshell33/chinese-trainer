import React, { useState } from 'react';
import { BookMarked, Check, RotateCcw, Volume2 } from 'lucide-react';
import { speakChinese } from '../utils/tts';

export default function GrammarView({ exercises, grammarRules }) {
  const [subTab, setSubTab] = useState('placement'); // placement | measure | cloze | rules

  // Placement state
  const [pIdx, setPIdx] = useState(0);
  const [pPicked, setPPicked] = useState(null);

  // Measure words state
  const [mIdx, setMIdx] = useState(0);
  const [mPicked, setMPicked] = useState(null);

  // Cloze text state
  const cloze = exercises.clozeTexts[0];
  const [activeBlank, setActiveBlank] = useState(0);
  const [blankAnswers, setBlankAnswers] = useState({});
  const [clozeChecked, setClozeChecked] = useState(false);

  const placementItem = exercises.placement[pIdx % exercises.placement.length];
  const measureItem = exercises.measureWords[mIdx % exercises.measureWords.length];

  function handleClozeWordClick(word, bankIndex) {
    setBlankAnswers((prev) => ({ ...prev, [activeBlank]: { word, bankIndex } }));
    setClozeChecked(false);
    // Jump to next empty blank
    const totalBlanks = cloze.segments.filter((s) => s.blank !== undefined).length;
    for (let offset = 1; offset <= totalBlanks; offset++) {
      const candidate = (activeBlank + offset) % totalBlanks;
      if (!blankAnswers[candidate] && candidate !== activeBlank) {
        setActiveBlank(candidate);
        break;
      }
    }
  }

  const usedBankIndices = new Set(Object.values(blankAnswers).map((x) => x.bankIndex));

  return (
    <div className="page-stack">
      <div className="pill-tabs">
        <button className={subTab === 'placement' ? 'active' : ''} onClick={() => setSubTab('placement')}>
          1. Место слова (还 / 这儿)
        </button>
        <button className={subTab === 'measure' ? 'active' : ''} onClick={() => setSubTab('measure')}>
          2. Счётные слова
        </button>
        <button className={subTab === 'cloze' ? 'active' : ''} onClick={() => setSubTab('cloze')}>
          3. Текст с пропусками
        </button>
        <button className={subTab === 'rules' ? 'active' : ''} onClick={() => setSubTab('rules')}>
          <BookMarked size={14} /> Справочник А5
        </button>
      </div>

      {subTab === 'placement' && (
        <section className="card narrow-inner">
          <div className="card-header-row">
            <span className="pill-tag">{placementItem.group}</span>
            <span className="muted-sm">{pIdx + 1} / {exercises.placement.length}</span>
          </div>

          <p className="muted-sm" style={{ marginTop: 8 }}>
            Нажмите на нужный слот «+» между словами, чтобы вставить <strong>{placementItem.targetWord}</strong>:
          </p>

          <div className="sentence-slots">
            {placementItem.tokens.map((tok, i) => (
              <React.Fragment key={i}>
                <button
                  className={`slot-btn ${
                    pPicked === i
                      ? i === placementItem.correctIndex ? 'correct' : 'wrong'
                      : pPicked !== null && i === placementItem.correctIndex ? 'correct-hint' : ''
                  }`}
                  onClick={() => setPPicked(i)}
                >
                  {pPicked === i ? placementItem.targetWord : '+'}
                </button>
                <span className="tok-text">{tok}</span>
              </React.Fragment>
            ))}
          </div>

          {placementItem.optionalNone && (
            <div style={{ marginTop: 12 }}>
              <button
                className={`btn btn-outline btn-sm ${
                  pPicked === -1
                    ? placementItem.correctIndex === -1 ? 'btn-ok' : 'btn-bad'
                    : ''
                }`}
                onClick={() => setPPicked(-1)}
              >
                Вставка не требуется
              </button>
            </div>
          )}

          {pPicked !== null && (
            <div className={`feedback-box ${pPicked === placementItem.correctIndex ? 'ok' : 'bad'}`}>
              <strong>{pPicked === placementItem.correctIndex ? 'Верно!' : 'Не совсем.'}</strong>{' '}
              {placementItem.explanation}
            </div>
          )}

          <div className="row-actions" style={{ marginTop: 16 }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                setPIdx((i) => (i + 1) % exercises.placement.length);
                setPPicked(null);
              }}
            >
              Следующее предложение →
            </button>
          </div>
        </section>
      )}

      {subTab === 'measure' && (
        <section className="card narrow-inner">
          <div className="card-header-row">
            <span className="pill-tag">Вставьте счётное слово</span>
            <span className="muted-sm">{mIdx + 1} / {exercises.measureWords.length}</span>
          </div>

          <div className="mw-sentence">
            <span>{measureItem.before}</span>
            <span className="mw-blank">{mPicked || '___'}</span>
            <span>{measureItem.after}</span>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => speakChinese(`${measureItem.before}${measureItem.answer.length <= 2 ? measureItem.answer : ''}${measureItem.after}`)}
            >
              <Volume2 size={16} />
            </button>
          </div>

          <div className="options-grid">
            {measureItem.options.map((opt) => (
              <button
                key={opt}
                className={`opt-tile ${
                  mPicked === opt
                    ? opt === measureItem.answer ? 'correct' : 'wrong'
                    : mPicked && opt === measureItem.answer ? 'correct-hint' : ''
                }`}
                onClick={() => setMPicked(opt)}
              >
                {opt}
              </button>
            ))}
          </div>

          {mPicked && (
            <div className={`feedback-box ${mPicked === measureItem.answer ? 'ok' : 'bad'}`}>
              <strong>{mPicked === measureItem.answer ? 'Точно!' : `Правильно: ${measureItem.answer}`}</strong>{' '}
              {measureItem.hint}
            </div>
          )}

          <div className="row-actions" style={{ marginTop: 16 }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                setMIdx((i) => (i + 1) % exercises.measureWords.length);
                setMPicked(null);
              }}
            >
              Дальше →
            </button>
          </div>
        </section>
      )}

      {subTab === 'cloze' && cloze && (
        <section className="card">
          <div className="card-header-row">
            <div>
              <h3>{cloze.title}</h3>
              <p className="muted-sm">{cloze.instruction}</p>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => { setBlankAnswers({}); setClozeChecked(false); setActiveBlank(0); }}
            >
              <RotateCcw size={15} /> Сбросить
            </button>
          </div>

          <div className="word-bank">
            {cloze.wordBank.map((w, idx) => (
              <button
                key={idx}
                disabled={usedBankIndices.has(idx)}
                className="bank-chip"
                onClick={() => handleClozeWordClick(w, idx)}
              >
                {w}
              </button>
            ))}
          </div>

          <div className="cloze-paragraph">
            {cloze.segments.map((seg, i) => {
              if (seg.blank === undefined) return <span key={i}>{seg.text}</span>;
              const filled = blankAnswers[seg.blank];
              const isOk = clozeChecked && filled?.word === seg.answer;
              const isBad = clozeChecked && filled?.word !== seg.answer;
              return (
                <button
                  key={i}
                  className={`cloze-blank ${activeBlank === seg.blank ? 'active' : ''} ${isOk ? 'ok' : ''} ${isBad ? 'bad' : ''}`}
                  onClick={() => {
                    if (filled) {
                      const copy = { ...blankAnswers };
                      delete copy[seg.blank];
                      setBlankAnswers(copy);
                    }
                    setActiveBlank(seg.blank);
                  }}
                >
                  {filled ? filled.word : `(${seg.blank + 1})`}
                </button>
              );
            })}
          </div>

          <div className="row-actions" style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={() => setClozeChecked(true)}>
              <Check size={16} /> Проверить текст
            </button>
            {clozeChecked && (
              <span className="muted-sm">
                Верно: {cloze.segments.filter((s) => s.blank !== undefined && blankAnswers[s.blank]?.word === s.answer).length} / {cloze.segments.filter((s) => s.blank !== undefined).length}
              </span>
            )}
          </div>
        </section>
      )}

      {subTab === 'rules' && (
        <div className="page-stack">
          {grammarRules.map((group) => (
            <section key={group.section} className="card">
              <h3>{group.section}</h3>
              <div className="rules-list">
                {group.items.map((r) => (
                  <div key={r.code} className="rule-block">
                    <div className="rule-head"><strong>{r.code}. {r.title}</strong></div>
                    <div className="rule-formula">{r.formula}</div>
                    <div className="rule-ex">Пример: {r.example}</div>
                    <div className="muted-sm">{r.tip}</div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
