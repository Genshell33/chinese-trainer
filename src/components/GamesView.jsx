import React, { useEffect, useState } from 'react';
import { Headphones, Play, Timer, Trophy, Volume2 } from 'lucide-react';
import { speakChinese } from '../utils/tts';

function pickRandom(arr, n) {
  return [...arr].sort(() => Math.random() - 0.5).slice(0, n);
}

export default function GamesView({ words, records, onNewRecord }) {
  const [gameMode, setGameMode] = useState('sprint'); // sprint | measure | audio
  const [running, setRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(45);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [question, setQuestion] = useState(null);

  const mwWords = words.filter((w) => ['个', '本', '张', '件', '条', '口', '场'].includes(w.measureWord));

  function buildQuestion(mode) {
    if (mode === 'measure' && mwWords.length >= 4) {
      const target = mwWords[Math.floor(Math.random() * mwWords.length)];
      const allMws = ['个', '本', '张', '件', '条', '口'];
      const distractors = pickRandom(allMws.filter((m) => m !== target.measureWord), 3);
      return {
        prompt: `${target.hanzi} (${target.translation})`,
        answer: target.measureWord,
        options: pickRandom([target.measureWord, ...distractors], 4),
        speak: target.hanzi
      };
    }

    const pool = pickRandom(words, 4);
    const target = pool[0];
    if (mode === 'audio') {
      speakChinese(target.hanzi, 0.85);
      return {
        prompt: 'Нажмите на динамик и выберите услышанное слово',
        answer: target.hanzi,
        options: pickRandom(pool.map((w) => w.hanzi), 4),
        speak: target.hanzi
      };
    }

    return {
      prompt: target.hanzi,
      sub: target.pinyin,
      answer: target.translation,
      options: pickRandom(pool.map((w) => w.translation), 4),
      speak: target.hanzi
    };
  }

  function startGame(mode) {
    setGameMode(mode);
    setScore(0);
    setStreak(0);
    setTimeLeft(45);
    setRunning(true);
    setQuestion(buildQuestion(mode));
  }

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) {
      setRunning(false);
      if (score > (records[gameMode] || 0)) {
        onNewRecord(gameMode, score);
      }
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [running, timeLeft]);

  function answer(opt) {
    if (!running || !question) return;
    if (opt === question.answer) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setScore((s) => s + 10 + Math.min(nextStreak, 5) * 2);
    } else {
      setStreak(0);
    }
    setQuestion(buildQuestion(gameMode));
  }

  return (
    <div className="page-stack narrow">
      <div className="stats-grid three">
        <div className="stat-card">
          <span className="stat-label">⚡ Спринт</span>
          <strong className="stat-value"><Trophy size={16} /> {records.sprint || 0}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">📦 Счётные слова</span>
          <strong className="stat-value"><Trophy size={16} /> {records.measure || 0}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">🎧 Аудирование</span>
          <strong className="stat-value"><Trophy size={16} /> {records.audio || 0}</strong>
        </div>
      </div>

      {!running ? (
        <section className="card">
          <h2>Мини-игры на время (45 сек)</h2>
          <p className="muted-sm">Рекорды автоматически сохраняются в вашем профиле.</p>
          {score > 0 && (
            <div className="feedback-box ok" style={{ margin: '12px 0' }}>
              Прошлый раунд завершён! Набрано очков: <strong>{score}</strong>
            </div>
          )}
          <div className="game-picker">
            <button className="game-tile" onClick={() => startGame('sprint')}>
              <Play size={20} />
              <div>
                <strong>Спринт: Иероглиф → Перевод</strong>
                <span>Максимум верных ответов за 45 секунд</span>
              </div>
            </button>
            <button className="game-tile" onClick={() => startGame('measure')}>
              <Play size={20} />
              <div>
                <strong>Охота за счётным словом</strong>
                <span>Подбирайте 个 / 本 / 张 / 件 / 条 к существительным</span>
              </div>
            </button>
            <button className="game-tile" onClick={() => startGame('audio')}>
              <Headphones size={20} />
              <div>
                <strong>На слух (Аудирование)</strong>
                <span>Слушайте китайское слово и выбирайте иероглиф</span>
              </div>
            </button>
          </div>
        </section>
      ) : (
        <section className="card">
          <div className="card-header-row">
            <span className="pill-tag"><Timer size={14} /> {timeLeft} сек</span>
            <strong>Очки: {score} {streak >= 2 ? `🔥 x${streak}` : ''}</strong>
            <button className="btn btn-ghost btn-sm" onClick={() => setRunning(false)}>Стоп</button>
          </div>

          <div className="game-stage">
            {gameMode === 'audio' ? (
              <button className="btn btn-primary" onClick={() => speakChinese(question.speak, 0.85)}>
                <Volume2 size={20} /> Прослушать ещё раз
              </button>
            ) : (
              <>
                <div className="game-prompt">{question.prompt}</div>
                {question.sub && <div className="pinyin-txt">{question.sub}</div>}
              </>
            )}
          </div>

          <div className="options-grid two">
            {question.options.map((opt, idx) => (
              <button key={idx} className="opt-tile lg" onClick={() => answer(opt)}>
                {opt}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
