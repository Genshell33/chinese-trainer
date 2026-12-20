import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, Timer, Trophy, Volume2, XCircle } from 'lucide-react';
import { speakChinese } from '../../utils/tts';
import { generateToneDistractors, parseWordTones } from '../../utils/pinyinTones';

function pickRandom(arr, n) {
  return [...arr].sort(() => Math.random() - 0.5).slice(0, n);
}

const MODE_CONFIG = {
  sprint: { title: '⚡ Спринт: Иероглиф → Перевод', duration: 45 },
  hanziBlitz: { title: '⚡ Иероглиф-молния: Перевод → Иероглиф', duration: 45 },
  pinyinRally: { title: '🏎️ Пиньинь-ралли: Иероглиф → Пиньинь', duration: 45 },
  toneDetective: { title: '🕵️ Тон-детектив: Аудио → Схема тонов', duration: 60 },
  measure: { title: '📦 Охота за счётным словом', duration: 45 },
  audio: { title: '🎧 Аудирование: Звук → Иероглиф', duration: 45 }
};

export default function QuizGames({ mode, words, record, onNewRecord, onExit }) {
  const cfg = MODE_CONFIG[mode] || MODE_CONFIG.sprint;

  const mwWords = useMemo(
    () => words.filter((w) => ['个', '本', '张', '件', '条', '口', '场'].includes(w.measureWord)),
    [words]
  );

  const toneWords = useMemo(
    () => words
      .map((w) => ({ word: w, parsed: parseWordTones(w.hanzi, w.pinyin) }))
      .filter((x) => x.parsed && x.parsed.tones.length >= 1 && x.parsed.tones.length <= 3),
    [words]
  );

  const [timeLeft, setTimeLeft] = useState(cfg.duration);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [question, setQuestion] = useState(null);
  const [feedback, setFeedback] = useState(null); // { picked, isCorrect }
  const [log, setLog] = useState([]);
  const [showWordInTone, setShowWordInTone] = useState(false);
  const nextTimerRef = useRef(null);

  function buildQuestion() {
    if (mode === 'measure' && mwWords.length >= 4) {
      const target = mwWords[Math.floor(Math.random() * mwWords.length)];
      const allMws = ['个', '本', '张', '件', '条', '口'];
      const distractors = pickRandom(allMws.filter((m) => m !== target.measureWord), 3);
      return {
        prompt: target.hanzi,
        sub: `${target.pinyin} · ${target.translation}`,
        emoji: target.emoji,
        answer: target.measureWord,
        options: pickRandom([target.measureWord, ...distractors], 4),
        speak: target.hanzi,
        reveal: `${target.measureWord} + ${target.hanzi} (${target.translation})`
      };
    }

    if (mode === 'toneDetective' && toneWords.length >= 4) {
      const pick = toneWords[Math.floor(Math.random() * toneWords.length)];
      const { word, parsed } = pick;
      const distractors = generateToneDistractors(parsed.tones, 3);
      const opts = pickRandom([
        { key: parsed.patternKey, label: parsed.patternDisplay },
        ...distractors.map((d) => ({ key: d.patternKey, label: d.patternDisplay }))
      ], 4);
      speakChinese(word.hanzi, 0.8);
      return {
        prompt: `${parsed.tones.length} ${parsed.tones.length === 1 ? 'слог' : parsed.tones.length < 5 ? 'слога' : 'слогов'}`,
        sub: showWordInTone ? `${word.hanzi} — ${word.translation}` : 'Прослушайте и выберите схему тонов',
        answer: parsed.patternKey,
        optionObjects: opts,
        speak: word.hanzi,
        reveal: `${word.hanzi} (${word.pinyin}) → ${parsed.patternDisplay} — ${word.translation}`
      };
    }

    // Deduplicate options for sprint / hanziBlitz / pinyinRally / audio
    const shuffled = [...words].sort(() => Math.random() - 0.5);
    const pool = [];
    const seenVals = new Set();
    for (const w of shuffled) {
      const val = mode === 'pinyinRally' ? w.pinyin : mode === 'sprint' ? w.translation : w.hanzi;
      if (!val || seenVals.has(val)) continue;
      seenVals.add(val);
      pool.push(w);
      if (pool.length === 4) break;
    }
    const target = pool[0];

    if (mode === 'audio') {
      speakChinese(target.hanzi, 0.85);
      return {
        prompt: 'Нажмите на динамик и выберите слово',
        answer: target.hanzi,
        options: pickRandom(pool.map((w) => w.hanzi), 4),
        speak: target.hanzi,
        reveal: `${target.hanzi} (${target.pinyin}) — ${target.translation}`
      };
    }

    if (mode === 'pinyinRally') {
      return {
        prompt: target.hanzi,
        emoji: target.emoji,
        answer: target.pinyin,
        options: pickRandom(pool.map((w) => w.pinyin), 4),
        speak: target.hanzi,
        reveal: `${target.hanzi} = ${target.pinyin} (${target.translation})`
      };
    }

    if (mode === 'hanziBlitz') {
      return {
        prompt: target.translation,
        emoji: target.emoji,
        answer: target.hanzi,
        options: pickRandom(pool.map((w) => w.hanzi), 4),
        speak: target.hanzi,
        reveal: `${target.hanzi} (${target.pinyin}) — ${target.translation}`
      };
    }

    // Default: sprint (Hanzi -> Translation)
    return {
      prompt: target.hanzi,
      sub: target.pinyin,
      emoji: target.emoji,
      answer: target.translation,
      options: pickRandom(pool.map((w) => w.translation), 4),
      speak: target.hanzi,
      reveal: `${target.hanzi} (${target.pinyin}) — ${target.translation}`
    };
  }

  function startRun() {
    clearTimeout(nextTimerRef.current);
    setScore(0);
    setStreak(0);
    setTimeLeft(cfg.duration);
    setFinished(false);
    setFeedback(null);
    setLog([]);
    setQuestion(buildQuestion());
  }

  useEffect(() => {
    startRun();
    return () => clearTimeout(nextTimerRef.current);
  }, [mode]);

  useEffect(() => {
    if (finished || feedback) return; // Freeze countdown briefly while showing feedback
    if (timeLeft <= 0) {
      clearTimeout(nextTimerRef.current);
      setFinished(true);
      if (score > (record || 0)) {
        onNewRecord(mode, score);
      }
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [finished, feedback, timeLeft]);

  function advanceNext() {
    clearTimeout(nextTimerRef.current);
    setFeedback(null);
    setQuestion(buildQuestion());
  }

  function handleAnswer(pickedKey, pickedLabel) {
    if (finished || feedback || !question) return;
    const isCorrect = pickedKey === question.answer;
    const gained = isCorrect ? 10 + Math.min(streak + 1, 5) * 2 : 0;

    if (isCorrect) {
      setStreak((s) => s + 1);
      setScore((s) => s + gained);
    } else {
      setStreak(0);
    }

    if (mode !== 'audio' && mode !== 'toneDetective') {
      speakChinese(question.speak, 0.9);
    }

    setFeedback({ picked: pickedKey, isCorrect, gained });
    setLog((prev) => [
      ...prev,
      {
        prompt: question.reveal,
        picked: pickedLabel || pickedKey,
        correct: question.optionObjects
          ? question.optionObjects.find((o) => o.key === question.answer)?.label
          : question.answer,
        isCorrect
      }
    ]);

    nextTimerRef.current = setTimeout(() => {
      setFeedback(null);
      setQuestion(buildQuestion());
    }, isCorrect ? 700 : 1450);
  }

  if (finished) {
    const rightCount = log.filter((x) => x.isCorrect).length;
    const wrongItems = log.filter((x) => !x.isCorrect);
    const pct = log.length ? Math.round((rightCount / log.length) * 100) : 0;

    return (
      <section className="card">
        <div className="card-header-row">
          <h2>{cfg.title}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onExit}>
            <ArrowLeft size={16} /> К играм
          </button>
        </div>

        <div className="stats-grid three" style={{ margin: '14px 0' }}>
          <div className="stat-card">
            <span className="stat-label">Очки</span>
            <strong className="stat-value accent">{score}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Точность</span>
            <strong className="stat-value">{pct}% ({rightCount}/{log.length})</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Рекорд</span>
            <strong className="stat-value"><Trophy size={16} /> {Math.max(record || 0, score)}</strong>
          </div>
        </div>

        {wrongItems.length > 0 ? (
          <div className="review-log-section">
            <h4>Ошибки в раунде ({wrongItems.length})</h4>
            <div className="review-log-list">
              {wrongItems.map((item, i) => (
                <div key={i} className="review-log-row bad">
                  <XCircle size={16} className="shrink-0" />
                  <div>
                    <div><strong>{item.prompt}</strong></div>
                    <div className="muted-sm">Ваш ответ: <s>{item.picked}</s> · Верно: <strong>{item.correct}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : log.length > 0 ? (
          <div className="feedback-box ok">Идеальный раунд — ни одной ошибки!</div>
        ) : null}

        {log.length > 0 && rightCount > 0 && (
          <details className="review-details">
            <summary>Показать все ответы ({log.length})</summary>
            <div className="review-log-list" style={{ marginTop: 8 }}>
              {log.map((item, i) => (
                <div key={i} className={`review-log-row ${item.isCorrect ? 'ok' : 'bad'}`}>
                  {item.isCorrect ? <CheckCircle2 size={15} className="shrink-0" /> : <XCircle size={15} className="shrink-0" />}
                  <span>{item.prompt}</span>
                </div>
              ))}
            </div>
          </details>
        )}

        <div className="row-actions" style={{ marginTop: 16 }}>
          <button className="btn btn-primary" onClick={startRun}>
            <RotateCcw size={16} /> Сыграть ещё раз
          </button>
          <button className="btn btn-outline" onClick={onExit}>Все игры</button>
        </div>
      </section>
    );
  }

  if (!question) return null;

  const renderedOptions = question.optionObjects
    ? question.optionObjects
    : (question.options || []).map((o) => ({ key: o, label: o }));

  return (
    <section className="card">
      <div className="card-header-row">
        <button className="btn btn-ghost btn-sm" onClick={onExit}>
          <ArrowLeft size={16} /> Назад
        </button>
        <span className="pill-tag"><Timer size={14} /> {timeLeft} сек</span>
        <strong>Очки: {score} {streak >= 2 ? `🔥 x${streak}` : ''}</strong>
      </div>

      {mode === 'toneDetective' && (
        <div className="tone-legend">
          <span>1ˉ ровный</span>
          <span>2ˊ вверх</span>
          <span>3ˇ галочка</span>
          <span>4ˋ вниз</span>
          <span>0· лёгкий</span>
          <label className="inline-check" style={{ marginLeft: 'auto' }}>
            <input
              type="checkbox"
              checked={showWordInTone}
              onChange={(e) => setShowWordInTone(e.target.checked)}
            />
            Показывать слово
          </label>
        </div>
      )}

      <div className="game-stage">
        {mode === 'audio' || mode === 'toneDetective' ? (
          <div className="audio-stage-box">
            <button className="btn btn-primary" onClick={() => speakChinese(question.speak, 0.8)}>
              <Volume2 size={20} /> Прослушать
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => speakChinese(question.speak, 0.5)}>
              🐢 Медленно
            </button>
            <div className="muted-sm" style={{ marginTop: 8 }}>
              <strong>{question.prompt}</strong>
              {question.sub && <div>{question.sub}</div>}
            </div>
          </div>
        ) : (
          <>
            {question.emoji && <div className="game-emoji">{question.emoji}</div>}
            <div className="game-prompt">{question.prompt}</div>
            {question.sub && <div className="pinyin-txt">{question.sub}</div>}
          </>
        )}
      </div>

      <div className="options-grid two">
        {renderedOptions.map((opt, idx) => {
          let cls = 'opt-tile lg';
          if (feedback) {
            if (opt.key === question.answer) {
              cls += ' correct';
            } else if (opt.key === feedback.picked && !feedback.isCorrect) {
              cls += ' wrong';
            } else {
              cls += ' dimmed';
            }
          }
          return (
            <button
              key={idx}
              disabled={Boolean(feedback)}
              className={cls}
              onClick={() => handleAnswer(opt.key, opt.label)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className={`game-feedback-bar ${feedback.isCorrect ? 'ok' : 'bad'}`}>
          <div className="gfb-text">
            {feedback.isCorrect ? (
              <><CheckCircle2 size={18} className="shrink-0" /> <strong>Верно! +{feedback.gained}</strong> · {question.reveal}</>
            ) : (
              <><XCircle size={18} className="shrink-0" /> <strong>Неверно!</strong> Правильно: {question.reveal}</>
            )}
          </div>
          <button className="btn btn-outline btn-sm shrink-0" onClick={advanceNext}>
            Дальше →
          </button>
        </div>
      )}
    </section>
  );
}
