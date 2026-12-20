import React, { useEffect, useMemo, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Heart,
  PenTool,
  RotateCcw,
  Trophy,
  Volume2,
  Wrench,
  XCircle
} from 'lucide-react';
import { extractChineseChars, speakChinese } from '../../utils/tts';

// Helper to get unique single characters with their source word context
function buildCharPool(words) {
  const seen = new Set();
  const out = [];
  for (const w of words) {
    const chars = extractChineseChars(w.hanzi);
    for (const ch of chars) {
      if (!seen.has(ch)) {
        seen.add(ch);
        out.push({ char: ch, word: w });
      }
    }
  }
  return out;
}

/* ===========================
   1. «ЧЕРТА ЗА ЧЕРТОЙ» (Memory Flash 2s + Hanzi Writer Quiz)
   =========================== */
function StrokeMemoryGame({ charPool, record, onNewRecord, onExit }) {
  const containerRef = useRef(null);
  const writerRef = useRef(null);
  const flashTimerRef = useRef(null);

  const [item, setItem] = useState(() => charPool[Math.floor(Math.random() * charPool.length)]);
  const [phase, setPhase] = useState('memorize'); // memorize | draw | done | gameover
  const [countdown, setCountdown] = useState(2.0);
  const [lives, setLives] = useState(5);
  const [score, setScore] = useState(0);
  const [charsCompleted, setCharsCompleted] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Запомните иероглиф — через 2 секунды он исчезнет!');
  const [lastFeedback, setLastFeedback] = useState(null); // { type: 'ok'|'bad', text }
  const scoreRef = useRef(0);
  const livesRef = useRef(5);

  function pickNextChar() {
    clearTimeout(flashTimerRef.current);
    const next = charPool[Math.floor(Math.random() * charPool.length)];
    setItem(next);
    setPhase('memorize');
    setCountdown(2.0);
    setLastFeedback(null);
    setStatusMsg('Запомните иероглиф — через 2 секунды он исчезнет!');
  }

  function restartGame() {
    scoreRef.current = 0;
    livesRef.current = 5;
    setScore(0);
    setLives(5);
    setCharsCompleted(0);
    pickNextChar();
  }

  // Render HanziWriter when item changes
  useEffect(() => {
    if (!containerRef.current || !item) return;
    containerRef.current.innerHTML = '';
    clearTimeout(flashTimerRef.current);

    const size = Math.min(260, Math.max(195, window.innerWidth - 88));
    const writer = HanziWriter.create(containerRef.current, item.char, {
      width: size,
      height: size,
      padding: 14,
      showCharacter: true,
      showOutline: true,
      strokeColor: '#1f2937',
      outlineColor: '#d6d3d1',
      drawingColor: '#b91c1c',
      drawingWidth: 18,
      showHintAfterMisses: 1
    });
    writerRef.current = writer;

    // Countdown tick for visual bar
    const start = Date.now();
    const tick = setInterval(() => {
      const rem = Math.max(0, 2 - (Date.now() - start) / 1000);
      setCountdown(rem);
      if (rem <= 0) clearInterval(tick);
    }, 80);

    // After 2 seconds, hide character and begin memory quiz
    flashTimerRef.current = setTimeout(() => {
      clearInterval(tick);
      setCountdown(0);
      setPhase('draw');
      setStatusMsg('Пишите по памяти! Ведите черты по порядку.');
      writer.hideCharacter({ duration: 180 });
      writer.hideOutline({ duration: 180 });
      writer.quiz({
        showHintAfterMisses: 1,
        onCorrectStroke: (data) => {
          scoreRef.current += 10;
          setScore(scoreRef.current);
          setLastFeedback({ type: 'ok', text: `Верная черта! +10 (осталось: ${data.strokesRemaining})` });
        },
        onMistake: () => {
          livesRef.current = Math.max(0, livesRef.current - 1);
          setLives(livesRef.current);
          setLastFeedback({ type: 'bad', text: 'Ошибка в черте! -1 ❤️ (смотрите подсказку на поле)' });
          if (livesRef.current <= 0) {
            writer.cancelQuiz();
            writer.showCharacter({ duration: 250 });
            setPhase('gameover');
            if (scoreRef.current > (record || 0)) {
              onNewRecord('strokeMemory', scoreRef.current);
            }
          }
        },
        onComplete: () => {
          scoreRef.current += 25;
          setScore(scoreRef.current);
          setCharsCompleted((c) => c + 1);
          setLastFeedback({ type: 'ok', text: `Иероглиф «${item.char}» восстановлен по памяти! Бонус +25` });
          setPhase('done');
          if (scoreRef.current > (record || 0)) {
            onNewRecord('strokeMemory', scoreRef.current);
          }
        }
      });
    }, 2000);

    return () => {
      clearInterval(tick);
      clearTimeout(flashTimerRef.current);
      if (containerRef.current) containerRef.current.innerHTML = '';
    };
  }, [item]);

  function peekOnce() {
    if (!writerRef.current || phase !== 'draw') return;
    writerRef.current.showOutline({ duration: 150 });
    setTimeout(() => {
      writerRef.current?.hideOutline({ duration: 250 });
    }, 750);
  }

  return (
    <section className="card">
      <div className="card-header-row">
        <button className="btn btn-ghost btn-sm" onClick={onExit}>
          <ArrowLeft size={16} /> Назад
        </button>
        <div className="lives-row">
          {Array.from({ length: 5 }).map((_, i) => (
            <Heart
              key={i}
              size={18}
              className={i < lives ? 'heart-on' : 'heart-off'}
              fill={i < lives ? '#dc2626' : 'none'}
            />
          ))}
        </div>
        <strong>Очки: {score}</strong>
      </div>

      <div className="writing-header" style={{ marginTop: 10 }}>
        <div>
          <h3>{item.word.pinyin} — {item.word.translation}</h3>
          <span className="muted-sm">Слово: {phase === 'memorize' || phase === 'done' || phase === 'gameover' ? item.word.hanzi : '???'} · Решено: {charsCompleted}</span>
        </div>
        <button className="btn btn-outline btn-sm" onClick={() => speakChinese(item.char)}>
          <Volume2 size={15} /> Звук
        </button>
      </div>

      {phase === 'memorize' && (
        <div className="progress-wrap" style={{ margin: '10px 0 4px' }}>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${(countdown / 2) * 100}%`, background: '#dc2626' }} />
          </div>
          <span className="progress-text">{countdown.toFixed(1)}с</span>
        </div>
      )}

      <div className="mizige-stage">
        <svg className="mizige-grid" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1="0" y1="0" x2="100" y2="100" stroke="#e7e5e4" strokeDasharray="3 3" />
          <line x1="100" y1="0" x2="0" y2="100" stroke="#e7e5e4" strokeDasharray="3 3" />
          <line x1="50" y1="0" x2="50" y2="100" stroke="#d6d3d1" strokeDasharray="4 4" />
          <line x1="0" y1="50" x2="100" y2="50" stroke="#d6d3d1" strokeDasharray="4 4" />
        </svg>
        <div ref={containerRef} className="hanzi-canvas" />
      </div>

      {lastFeedback ? (
        <div className={`feedback-box ${lastFeedback.type}`} style={{ marginBottom: 12 }}>
          {lastFeedback.text}
        </div>
      ) : (
        <div className="status-banner">{statusMsg}</div>
      )}

      {phase === 'draw' && (
        <div className="row-actions center">
          <button className="btn btn-outline btn-sm" onClick={peekOnce}>
            <Eye size={15} /> Подсмотреть контур (0.7с)
          </button>
        </div>
      )}

      {phase === 'done' && (
        <div className="row-actions center">
          <button className="btn btn-primary" onClick={pickNextChar}>
            Следующий иероглиф →
          </button>
        </div>
      )}

      {phase === 'gameover' && (
        <div className="feedback-box bad" style={{ textAlign: 'center' }}>
          <div><strong>Жизни закончились!</strong> Итоговый счёт: <strong>{score}</strong> (рекорд: {Math.max(record || 0, score)})</div>
          <div className="row-actions center" style={{ marginTop: 10 }}>
            <button className="btn btn-primary btn-sm" onClick={restartGame}>
              <RotateCcw size={15} /> Играть снова
            </button>
            <button className="btn btn-outline btn-sm" onClick={onExit}>Все игры</button>
          </div>
        </div>
      )}
    </section>
  );
}

/* ===========================
   2. «РЕМОНТ ИЕРОГЛИФА» (Missing stroke repair: draw directly OR pick missing part)
   =========================== */
function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function evaluateDrawnStroke(userPoints, targetMedian) {
  if (!userPoints || userPoints.length < 2 || !targetMedian || targetMedian.length < 2) {
    return false;
  }
  const uStart = userPoints[0];
  const uEnd = userPoints[userPoints.length - 1];
  const uMid = userPoints[Math.floor(userPoints.length / 2)];

  const tStart = targetMedian[0];
  const tEnd = targetMedian[targetMedian.length - 1];
  const tMid = targetMedian[Math.floor(targetMedian.length / 2)];

  const targetLen = dist(tStart, tEnd);
  const tol = Math.max(220, targetLen * 0.55);

  // Check forward direction match (start, mid, end)
  const dStart = dist(uStart, tStart);
  const dEnd = dist(uEnd, tEnd);
  const dMid = dist(uMid, tMid);

  if (dStart <= tol && dEnd <= tol && dMid <= tol * 1.15) return true;

  // Also check average distance from user points to nearest target median point
  let totalMin = 0;
  for (const up of userPoints) {
    let best = Infinity;
    for (const tp of targetMedian) {
      const d = dist(up, tp);
      if (d < best) best = d;
    }
    totalMin += best;
  }
  const avgDist = totalMin / userPoints.length;
  return avgDist < 140 && dist(uStart, tStart) < 280 && dist(uEnd, tEnd) < 280;
}

function HanziRepairGame({ charPool, record, onNewRecord, onExit }) {
  const svgRef = useRef(null);
  const [subMode, setSubMode] = useState('draw'); // draw | pick
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(5);
  const [repairedCount, setRepairedCount] = useState(0);
  const [puzzle, setPuzzle] = useState(null); // { item, strokes, medians, missingIdx, decoys }
  const [loading, setLoading] = useState(true);
  const [drawingPts, setDrawingPts] = useState([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [roundState, setRoundState] = useState('playing'); // playing | solved | failed | gameover
  const [feedback, setFeedback] = useState(null);

  async function loadNextPuzzle() {
    setLoading(true);
    setDrawingPts([]);
    setRoundState('playing');
    setFeedback(null);

    for (let attempt = 0; attempt < 12; attempt++) {
      const candidate = charPool[Math.floor(Math.random() * charPool.length)];
      try {
        const data = await HanziWriter.loadCharacterData(candidate.char);
        if (data && data.strokes && data.strokes.length >= 3 && data.strokes.length <= 10) {
          const missingIdx = Math.floor(Math.random() * data.strokes.length);

          // Load 1-2 other characters for decoy stroke options in "pick" mode
          const decoys = [];
          const otherCandidates = [...charPool].sort(() => Math.random() - 0.5).slice(0, 5);
          for (const oc of otherCandidates) {
            if (oc.char === candidate.char) continue;
            try {
              const od = await HanziWriter.loadCharacterData(oc.char);
              if (od?.strokes?.length) {
                const sPath = od.strokes[Math.floor(Math.random() * od.strokes.length)];
                if (sPath !== data.strokes[missingIdx]) {
                  decoys.push({ id: `${oc.char}_${decoys.length}`, path: sPath, isCorrect: false });
                }
              }
            } catch {}
            if (decoys.length >= 3) break;
          }
          // Pad if needed with other strokes from same char
          for (let i = 0; i < data.strokes.length && decoys.length < 3; i++) {
            if (i !== missingIdx) {
              decoys.push({ id: `self_${i}`, path: data.strokes[i], isCorrect: false });
            }
          }

          const pickOptions = [
            { id: 'real', path: data.strokes[missingIdx], isCorrect: true },
            ...decoys.slice(0, 3)
          ].sort(() => Math.random() - 0.5);

          setPuzzle({
            item: candidate,
            strokes: data.strokes,
            medians: data.medians,
            missingIdx,
            pickOptions
          });
          setLoading(false);
          return;
        }
      } catch {}
    }
    setLoading(false);
  }

  useEffect(() => {
    loadNextPuzzle();
  }, []);

  function toHanziCoords(e) {
    const svg = svgRef.current;
    if (!svg) return [0, 0];
    const rect = svg.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const svgX = ((clientX - rect.left) / rect.width) * 1024;
    const svgY = ((clientY - rect.top) / rect.height) * 1024;
    // Invert transform="scale(1, -1) translate(0, -900)" => dataY = 900 - svgY
    return [svgX, 900 - svgY];
  }

  function handlePointerDown(e) {
    if (subMode !== 'draw' || roundState !== 'playing' || !puzzle) return;
    e.preventDefault();
    const pt = toHanziCoords(e);
    setIsDrawing(true);
    setDrawingPts([pt]);
  }

  function handlePointerMove(e) {
    if (!isDrawing || subMode !== 'draw' || roundState !== 'playing') return;
    e.preventDefault();
    const pt = toHanziCoords(e);
    setDrawingPts((prev) => [...prev, pt]);
  }

  function handlePointerUp() {
    if (!isDrawing || !puzzle) return;
    setIsDrawing(false);
    const ok = evaluateDrawnStroke(drawingPts, puzzle.medians[puzzle.missingIdx]);
    resolveAttempt(ok);
  }

  function resolveAttempt(isCorrect) {
    if (!puzzle || roundState !== 'playing') return;
    if (isCorrect) {
      const nextScore = score + 20;
      setScore(nextScore);
      setRepairedCount((c) => c + 1);
      setRoundState('solved');
      setFeedback({ type: 'ok', text: `Отлично! Черта №${puzzle.missingIdx + 1} на месте (+20 очков)` });
      speakChinese(puzzle.item.char);
      if (nextScore > (record || 0)) {
        onNewRecord('hanziRepair', nextScore);
      }
    } else {
      const nextLives = Math.max(0, lives - 1);
      setLives(nextLives);
      setFeedback({
        type: 'bad',
        text: `Мимо! Недостающая черта (№${puzzle.missingIdx + 1}) подсвечена зелёным. -1 ❤️`
      });
      setRoundState(nextLives <= 0 ? 'gameover' : 'failed');
    }
  }

  function restart() {
    setScore(0);
    setLives(5);
    setRepairedCount(0);
    loadNextPuzzle();
  }

  const userPolylineSvg = drawingPts.map(([x, y]) => `${x},${900 - y}`).join(' ');

  return (
    <section className="card">
      <div className="card-header-row">
        <button className="btn btn-ghost btn-sm" onClick={onExit}>
          <ArrowLeft size={16} /> Назад
        </button>
        <div className="lives-row">
          {Array.from({ length: 5 }).map((_, i) => (
            <Heart
              key={i}
              size={18}
              className={i < lives ? 'heart-on' : 'heart-off'}
              fill={i < lives ? '#dc2626' : 'none'}
            />
          ))}
        </div>
        <strong>Очки: {score}</strong>
      </div>

      <div className="pill-tabs" style={{ margin: '10px 0' }}>
        <button className={subMode === 'draw' ? 'active' : ''} onClick={() => setSubMode('draw')}>
          <PenTool size={14} /> Дорисовать черту
        </button>
        <button className={subMode === 'pick' ? 'active' : ''} onClick={() => setSubMode('pick')}>
          <Wrench size={14} /> Выбрать пропавшую черту
        </button>
      </div>

      {loading || !puzzle ? (
        <div className="status-banner">Загружаю структуру иероглифа...</div>
      ) : (
        <>
          <div className="writing-header">
            <div>
              <h3>{puzzle.item.word.pinyin} — {puzzle.item.word.translation}</h3>
              <span className="muted-sm">
                Не хватает 1 черты (№{puzzle.missingIdx + 1} из {puzzle.strokes.length}) · Починено: {repairedCount}
              </span>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => speakChinese(puzzle.item.char)}>
              <Volume2 size={15} /> Звук
            </button>
          </div>

          <div className="mizige-stage repair-stage">
            <svg
              ref={svgRef}
              viewBox="0 0 1024 1024"
              className="repair-svg"
              onMouseDown={handlePointerDown}
              onMouseMove={handlePointerMove}
              onMouseUp={handlePointerUp}
              onTouchStart={handlePointerDown}
              onTouchMove={handlePointerMove}
              onTouchEnd={handlePointerUp}
            >
              {/* Mizige grid */}
              <line x1="0" y1="0" x2="1024" y2="1024" stroke="#e7e5e4" strokeWidth="6" strokeDasharray="24 24" />
              <line x1="1024" y1="0" x2="0" y2="1024" stroke="#e7e5e4" strokeWidth="6" strokeDasharray="24 24" />
              <line x1="512" y1="0" x2="512" y2="1024" stroke="#d6d3d1" strokeWidth="6" strokeDasharray="32 32" />
              <line x1="0" y1="512" x2="1024" y2="512" stroke="#d6d3d1" strokeWidth="6" strokeDasharray="32 32" />

              <g transform="scale(1, -1) translate(0, -900)">
                {puzzle.strokes.map((d, idx) => {
                  if (idx === puzzle.missingIdx) {
                    if (roundState === 'playing') return null;
                    return (
                      <path
                        key={idx}
                        d={d}
                        fill={roundState === 'solved' ? '#10b981' : '#059669'}
                        stroke="#047857"
                        strokeWidth="12"
                      />
                    );
                  }
                  return <path key={idx} d={d} fill="#1f2937" />;
                })}
              </g>

              {userPolylineSvg && (
                <polyline
                  points={userPolylineSvg}
                  fill="none"
                  stroke={roundState === 'failed' || roundState === 'gameover' ? '#ef4444' : '#b91c1c'}
                  strokeWidth="44"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.82"
                />
              )}
            </svg>
          </div>

          {subMode === 'pick' && roundState === 'playing' && (
            <div className="repair-pick-grid">
              {puzzle.pickOptions.map((opt) => (
                <button
                  key={opt.id}
                  className="repair-pick-tile"
                  onClick={() => resolveAttempt(opt.isCorrect)}
                >
                  <svg viewBox="0 0 1024 1024">
                    <g transform="scale(1, -1) translate(0, -900)">
                      <path d={opt.path} fill="#b91c1c" />
                    </g>
                  </svg>
                </button>
              ))}
            </div>
          )}

          {feedback ? (
            <div className={`feedback-box ${feedback.type}`} style={{ marginBottom: 12 }}>
              {feedback.text}
            </div>
          ) : (
            <div className="status-banner">
              {subMode === 'draw'
                ? 'Проведите недостающую черту пальцем или мышкой прямо поверх иероглифа!'
                : 'Выберите ниже, какой именно черты не хватает в этом иероглифе.'}
            </div>
          )}

          {(roundState === 'solved' || roundState === 'failed') && (
            <div className="row-actions center">
              <button className="btn btn-primary" onClick={loadNextPuzzle}>
                Следующий иероглиф →
              </button>
            </div>
          )}

          {roundState === 'gameover' && (
            <div className="row-actions center">
              <button className="btn btn-primary" onClick={restart}>
                <RotateCcw size={16} /> Играть снова (рекорд: {Math.max(record || 0, score)})
              </button>
              <button className="btn btn-outline" onClick={onExit}>Все игры</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default function StrokeGames({ mode, words, record, onNewRecord, onExit }) {
  const charPool = useMemo(() => buildCharPool(words), [words]);

  if (mode === 'hanziRepair') {
    return (
      <HanziRepairGame
        charPool={charPool}
        record={record}
        onNewRecord={onNewRecord}
        onExit={onExit}
      />
    );
  }
  return (
    <StrokeMemoryGame
      charPool={charPool}
      record={record}
      onNewRecord={onNewRecord}
      onExit={onExit}
    />
  );
}
