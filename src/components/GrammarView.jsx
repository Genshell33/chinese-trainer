import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  Volume2,
  XCircle
} from 'lucide-react';
import { speakChinese } from '../utils/tts';

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

export default function GrammarView({ exercises, grammarRules, records, onNewRecord }) {
  const [subTab, setSubTab] = useState('placement'); // placement | measure | cloze | builder | clozeRace | rules

  // 1. Placement state
  const [pIdx, setPIdx] = useState(0);
  const [pPicked, setPPicked] = useState(null);

  // 2. Measure words state
  const [mIdx, setMIdx] = useState(0);
  const [mPicked, setMPicked] = useState(null);

  // 3. Cloze text state
  const cloze = exercises.clozeTexts[0];
  const [activeBlank, setActiveBlank] = useState(0);
  const [blankAnswers, setBlankAnswers] = useState({});
  const [clozeChecked, setClozeChecked] = useState(false);

  // 4. Sentence Builder («Собери предложение»)
  const sbList = exercises.sentenceBuilder || [];
  const [sbIdx, setSbIdx] = useState(0);
  const [sbPicked, setSbPicked] = useState([]); // indices from shuffled pool
  const [sbResult, setSbResult] = useState(null); // null | 'ok' | 'bad'
  const [sbShowPinyin, setSbShowPinyin] = useState(false);

  const sbItem = sbList[sbIdx % Math.max(sbList.length, 1)];
  const sbPool = useMemo(() => {
    if (!sbItem) return [];
    const indexed = sbItem.tokens.map((t, i) => ({ id: i, text: t }));
    // Ensure not identical to original order
    let arr = shuffle(indexed);
    if (arr.map((x) => x.text).join('') === sbItem.tokens.join('') && arr.length > 1) {
      [arr[0], arr[1]] = [arr[1], arr[0]];
    }
    return arr;
  }, [sbIdx, sbItem?.id]);

  function checkSentenceBuilder() {
    if (!sbItem) return;
    const built = sbPicked.map((poolIdx) => sbPool[poolIdx].text).join('');
    const target = sbItem.tokens.join('');
    const ok = built === target;
    setSbResult(ok ? 'ok' : 'bad');
    speakChinese(target, 0.9);
  }

  function nextSentenceBuilder() {
    setSbIdx((i) => (i + 1) % sbList.length);
    setSbPicked([]);
    setSbResult(null);
  }

  // 5. Cloze-гонка (Timed Cloze Race)
  const crList = exercises.clozeRace || [];
  const [crRunning, setCrRunning] = useState(false);
  const [crFinished, setCrFinished] = useState(false);
  const [crTime, setCrTime] = useState(60);
  const [crScore, setCrScore] = useState(0);
  const [crStreak, setCrStreak] = useState(0);
  const [crCurrent, setCrCurrent] = useState(null);
  const [crFeedback, setCrFeedback] = useState(null);
  const [crLog, setCrLog] = useState([]);
  const crTimerRef = useRef(null);

  function pickClozeRaceItem() {
    const item = crList[Math.floor(Math.random() * crList.length)];
    return {
      ...item,
      options: shuffle([item.answer, ...item.distractors])
    };
  }

  function startClozeRace() {
    clearTimeout(crTimerRef.current);
    setCrScore(0);
    setCrStreak(0);
    setCrTime(60);
    setCrLog([]);
    setCrFeedback(null);
    setCrFinished(false);
    setCrRunning(true);
    setCrCurrent(pickClozeRaceItem());
  }

  useEffect(() => {
    if (!crRunning || crFeedback) return;
    if (crTime <= 0) {
      setCrRunning(false);
      setCrFinished(true);
      if (crScore > (records?.clozeRace || 0)) {
        onNewRecord?.('clozeRace', crScore);
      }
      return;
    }
    const t = setTimeout(() => setCrTime((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [crRunning, crFeedback, crTime]);

  useEffect(() => () => clearTimeout(crTimerRef.current), []);

  function answerClozeRace(opt) {
    if (!crRunning || crFeedback || !crCurrent) return;
    const isCorrect = opt === crCurrent.answer;
    const gained = isCorrect ? 10 + Math.min(crStreak + 1, 5) * 2 : 0;
    if (isCorrect) {
      setCrStreak((s) => s + 1);
      setCrScore((s) => s + gained);
    } else {
      setCrStreak(0);
    }
    const fullSentence = `${crCurrent.before}${crCurrent.answer}${crCurrent.after}`;
    speakChinese(fullSentence, 0.9);
    setCrFeedback({ picked: opt, isCorrect, gained, fullSentence });
    setCrLog((prev) => [
      ...prev,
      { sentence: fullSentence, picked: opt, correct: crCurrent.answer, isCorrect }
    ]);
    crTimerRef.current = setTimeout(() => {
      setCrFeedback(null);
      setCrCurrent(pickClozeRaceItem());
    }, isCorrect ? 750 : 1450);
  }

  const placementItem = exercises.placement[pIdx % exercises.placement.length];
  const measureItem = exercises.measureWords[mIdx % exercises.measureWords.length];

  function handleClozeWordClick(word, bankIndex) {
    setBlankAnswers((prev) => ({ ...prev, [activeBlank]: { word, bankIndex } }));
    setClozeChecked(false);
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
          1. Место слова
        </button>
        <button className={subTab === 'measure' ? 'active' : ''} onClick={() => setSubTab('measure')}>
          2. Счётные слова
        </button>
        <button className={subTab === 'cloze' ? 'active' : ''} onClick={() => setSubTab('cloze')}>
          3. Текст с пропусками
        </button>
        <button className={subTab === 'builder' ? 'active' : ''} onClick={() => setSubTab('builder')}>
          4. Собери предложение
        </button>
        <button className={subTab === 'clozeRace' ? 'active' : ''} onClick={() => setSubTab('clozeRace')}>
          5. Cloze-гонка
        </button>
        <button className={subTab === 'rules' ? 'active' : ''} onClick={() => setSubTab('rules')}>
          <BookMarked size={14} /> Справочник
        </button>
      </div>

      {/* 1. PLACEMENT */}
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
            <div className={`feedback-box ${pPicked === placementItem.correctIndex ? 'ok' : 'bad'}`} style={{ marginTop: 12 }}>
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

      {/* 2. MEASURE WORDS */}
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

      {/* 3. CLOZE TEXT */}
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

      {/* 4. SENTENCE BUILDER («Собери предложение») */}
      {subTab === 'builder' && sbItem && (
        <section className="card narrow-inner">
          <div className="card-header-row">
            <span className="pill-tag">Собери предложение</span>
            <div className="row-actions">
              <button className="btn btn-outline btn-sm" onClick={() => setSbShowPinyin((v) => !v)}>
                {sbShowPinyin ? <EyeOff size={14} /> : <Eye size={14} />} Пиньинь
              </button>
              <span className="muted-sm">{(sbIdx % sbList.length) + 1} / {sbList.length}</span>
            </div>
          </div>

          <div className="sb-target-box">
            <strong>{sbItem.translation}</strong>
            {sbShowPinyin && <div className="pinyin-txt" style={{ marginTop: 4 }}>{sbItem.pinyin}</div>}
          </div>

          <div className={`sb-tray ${sbResult || ''}`}>
            {sbPicked.length === 0 ? (
              <span className="muted-sm">Нажимайте на слова ниже в правильном порядке...</span>
            ) : (
              sbPicked.map((poolIdx, pos) => (
                <button
                  key={`${poolIdx}_${pos}`}
                  className="sb-chip placed"
                  onClick={() => {
                    setSbPicked((prev) => prev.filter((_, i) => i !== pos));
                    setSbResult(null);
                  }}
                >
                  {sbPool[poolIdx].text}
                </button>
              ))
            )}
          </div>

          <div className="word-bank">
            {sbPool.map((tok, poolIdx) => {
              const used = sbPicked.includes(poolIdx);
              return (
                <button
                  key={tok.id}
                  disabled={used}
                  className="bank-chip"
                  onClick={() => {
                    setSbPicked((prev) => [...prev, poolIdx]);
                    setSbResult(null);
                  }}
                >
                  {tok.text}
                </button>
              );
            })}
          </div>

          {sbResult && (
            <div className={`feedback-box ${sbResult}`} style={{ marginBottom: 12 }}>
              {sbResult === 'ok' ? (
                <><strong>Верно!</strong> {sbItem.tokens.join('')} — {sbItem.tip}</>
              ) : (
                <>
                  <strong>Порядок отличается.</strong> Правильно: <strong>{sbItem.tokens.join('')}</strong>
                  <div className="muted-sm" style={{ marginTop: 4 }}>{sbItem.tip}</div>
                </>
              )}
            </div>
          )}

          <div className="row-actions">
            <button
              className="btn btn-primary"
              disabled={sbPicked.length !== sbPool.length}
              onClick={checkSentenceBuilder}
            >
              <Check size={16} /> Проверить
            </button>
            <button
              className="btn btn-outline"
              onClick={() => { setSbPicked([]); setSbResult(null); }}
            >
              <RotateCcw size={15} /> Очистить
            </button>
            <button className="btn btn-ghost" onClick={nextSentenceBuilder}>
              Следующее →
            </button>
          </div>
        </section>
      )}

      {/* 5. CLOZE-ГОНКА (Timed Fill-in-the-blank Race) */}
      {subTab === 'clozeRace' && (
        <section className="card narrow-inner">
          <div className="card-header-row">
            <div>
              <h3>Cloze-гонка (60 сек)</h3>
              <p className="muted-sm">Быстро вставляйте пропущенное слово в живые предложения на время.</p>
            </div>
            <span className="pill-tag"><Trophy size={14} /> Рекорд: {records?.clozeRace || 0}</span>
          </div>

          {!crRunning && !crFinished && (
            <div style={{ marginTop: 14 }}>
              <button className="btn btn-primary" onClick={startClozeRace}>
                <Play size={16} /> Начать Cloze-гонку
              </button>
            </div>
          )}

          {crRunning && crCurrent && (
            <>
              <div className="card-header-row" style={{ marginTop: 12 }}>
                <span className="pill-tag"><Timer size={14} /> {crTime} сек</span>
                <strong>Очки: {crScore} {crStreak >= 2 ? `🔥 x${crStreak}` : ''}</strong>
                <button className="btn btn-ghost btn-sm" onClick={() => setCrRunning(false)}>Стоп</button>
              </div>

              <div className="mw-sentence">
                <span>{crCurrent.before}</span>
                <span className="mw-blank">{crFeedback ? crCurrent.answer : '___'}</span>
                <span>{crCurrent.after}</span>
              </div>
              <div className="muted-sm" style={{ marginBottom: 12 }}>{crCurrent.translation}</div>

              <div className="options-grid two">
                {crCurrent.options.map((opt) => {
                  let cls = 'opt-tile lg';
                  if (crFeedback) {
                    if (opt === crCurrent.answer) cls += ' correct';
                    else if (opt === crFeedback.picked && !crFeedback.isCorrect) cls += ' wrong';
                    else cls += ' dimmed';
                  }
                  return (
                    <button
                      key={opt}
                      disabled={Boolean(crFeedback)}
                      className={cls}
                      onClick={() => answerClozeRace(opt)}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {crFeedback && (
                <div className={`game-feedback-bar ${crFeedback.isCorrect ? 'ok' : 'bad'}`}>
                  <div className="gfb-text">
                    {crFeedback.isCorrect ? (
                      <><CheckCircle2 size={17} className="shrink-0" /> <strong>Верно! +{crFeedback.gained}</strong> · {crFeedback.fullSentence}</>
                    ) : (
                      <><XCircle size={17} className="shrink-0" /> <strong>Неверно!</strong> Правильно: {crFeedback.fullSentence}</>
                    )}
                  </div>
                  <button
                    className="btn btn-outline btn-sm shrink-0"
                    onClick={() => {
                      clearTimeout(crTimerRef.current);
                      setCrFeedback(null);
                      setCrCurrent(pickClozeRaceItem());
                    }}
                  >
                    Дальше →
                  </button>
                </div>
              )}
            </>
          )}

          {crFinished && (
            <div style={{ marginTop: 14 }}>
              <div className="feedback-box ok">
                <strong>Гонка завершена!</strong> Очки: <strong>{crScore}</strong> · Верно: {crLog.filter((x) => x.isCorrect).length}/{crLog.length}
              </div>
              {crLog.filter((x) => !x.isCorrect).length > 0 && (
                <div className="review-log-list" style={{ marginTop: 10 }}>
                  {crLog.filter((x) => !x.isCorrect).map((item, i) => (
                    <div key={i} className="review-log-row bad">
                      <XCircle size={16} className="shrink-0" />
                      <div>
                        <div><strong>{item.sentence}</strong></div>
                        <div className="muted-sm">Ваш выбор: <s>{item.picked}</s> · Нужно: <strong>{item.correct}</strong></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="row-actions" style={{ marginTop: 14 }}>
                <button className="btn btn-primary" onClick={startClozeRace}>
                  <RotateCcw size={15} /> Ещё раз
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 6. GRAMMAR REFERENCE */}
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
