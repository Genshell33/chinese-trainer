import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  RotateCcw,
  Shuffle,
  Timer,
  Trophy,
  XCircle
} from 'lucide-react';
import { getWordStatusKey, speakChinese } from '../../utils/tts';

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

/* ===========================
   1. «МЕМОРИ-ПАРЫ»
   =========================== */
function MemoryPairsGame({ words, sections, progress, record, onNewRecord, onExit }) {
  const [sectionId, setSectionId] = useState('all');
  const [onlyUnknown, setOnlyUnknown] = useState(false);
  const [pairType, setPairType] = useState('translation'); // translation | pinyin
  const [pairCount, setPairCount] = useState(6);

  const [cards, setCards] = useState([]);
  const [opened, setOpened] = useState([]); // indices
  const [matchedIds, setMatchedIds] = useState(new Set());
  const [wrongPair, setWrongPair] = useState([]);
  const [moves, setMoves] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [won, setWon] = useState(false);
  const [lastMsg, setLastMsg] = useState('');

  const eligibleWords = useMemo(() => {
    let list = sectionId === 'all' ? words : words.filter((w) => w.sectionId === Number(sectionId));
    if (onlyUnknown) {
      const unk = list.filter((w) => getWordStatusKey(progress, w.id) === 'unknown');
      if (unk.length >= 4) list = unk;
    }
    return list;
  }, [words, sectionId, onlyUnknown, progress]);

  function initDeck() {
    const count = Math.min(pairCount, eligibleWords.length);
    const picked = shuffle(eligibleWords).slice(0, count);
    const built = [];
    for (const w of picked) {
      built.push({ uid: `${w.id}_hz`, wordId: w.id, side: 'hanzi', text: w.hanzi, sub: w.emoji, word: w });
      built.push({
        uid: `${w.id}_tr`,
        wordId: w.id,
        side: pairType,
        text: pairType === 'pinyin' ? w.pinyin : w.translation,
        word: w
      });
    }
    setCards(shuffle(built));
    setOpened([]);
    setMatchedIds(new Set());
    setWrongPair([]);
    setMoves(0);
    setElapsed(0);
    setWon(false);
    setLastMsg('');
  }

  useEffect(() => {
    initDeck();
  }, [sectionId, onlyUnknown, pairType, pairCount]);

  useEffect(() => {
    if (won || cards.length === 0) return;
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [won, cards.length]);

  function handleFlip(idx) {
    if (won || wrongPair.length > 0 || opened.includes(idx)) return;
    const card = cards[idx];
    if (matchedIds.has(card.wordId)) return;

    if (card.side === 'hanzi') {
      speakChinese(card.word.hanzi, 0.9);
    }

    const nextOpened = [...opened, idx];
    setOpened(nextOpened);

    if (nextOpened.length === 2) {
      setMoves((m) => m + 1);
      const c1 = cards[nextOpened[0]];
      const c2 = cards[nextOpened[1]];

      if (c1.wordId === c2.wordId && c1.side !== c2.side) {
        const nextMatched = new Set(matchedIds);
        nextMatched.add(c1.wordId);
        setMatchedIds(nextMatched);
        setOpened([]);
        setLastMsg(`✓ Пара найдена: ${c1.word.hanzi} (${c1.word.pinyin}) — ${c1.word.translation}`);
        speakChinese(c1.word.hanzi, 0.9);

        if (nextMatched.size === cards.length / 2) {
          setWon(true);
          const finalScore = Math.max(50, Math.round(cards.length * 40 - moves * 6 - elapsed));
          if (finalScore > (record || 0)) {
            onNewRecord('memoryPairs', finalScore);
          }
        }
      } else {
        setWrongPair(nextOpened);
        setLastMsg(`✗ Не совпало: ${c1.text} ≠ ${c2.text}`);
        setTimeout(() => {
          setOpened([]);
          setWrongPair([]);
        }, 850);
      }
    }
  }

  const finalScore = Math.max(50, Math.round(cards.length * 40 - moves * 6 - elapsed));

  return (
    <section className="card">
      <div className="card-header-row">
        <button className="btn btn-ghost btn-sm" onClick={onExit}>
          <ArrowLeft size={16} /> Назад
        </button>
        <span className="pill-tag">Ходы: {moves} · {elapsed}с</span>
        <button className="btn btn-outline btn-sm" onClick={initDeck}>
          <RotateCcw size={14} /> Заново
        </button>
      </div>

      <div className="filter-bar" style={{ margin: '12px 0' }}>
        <select value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
          <option value="all">Все разделы</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>{s.emoji} {s.title}</option>
          ))}
        </select>
        <select value={pairType} onChange={(e) => setPairType(e.target.value)}>
          <option value="translation">Иероглиф ↔ Перевод</option>
          <option value="pinyin">Иероглиф ↔ Пиньинь</option>
        </select>
        <select value={pairCount} onChange={(e) => setPairCount(Number(e.target.value))}>
          <option value={6}>6 пар (12 карт)</option>
          <option value={8}>8 пар (16 карт)</option>
        </select>
        <label className="inline-check">
          <input type="checkbox" checked={onlyUnknown} onChange={(e) => setOnlyUnknown(e.target.checked)} />
          Только «Не помню»
        </label>
      </div>

      {lastMsg && (
        <div className={`feedback-box ${lastMsg.startsWith('✓') ? 'ok' : 'bad'}`} style={{ marginBottom: 10 }}>
          {lastMsg}
        </div>
      )}

      <div className={`memory-grid ${pairCount === 8 ? 'cols-4' : 'cols-3'}`}>
        {cards.map((c, idx) => {
          const isMatched = matchedIds.has(c.wordId);
          const isOpen = isMatched || opened.includes(idx);
          const isWrong = wrongPair.includes(idx);
          return (
            <button
              key={c.uid}
              className={`mem-card ${isOpen ? 'open' : ''} ${isMatched ? 'matched' : ''} ${isWrong ? 'wrong' : ''}`}
              onClick={() => handleFlip(idx)}
            >
              {isOpen ? (
                <div className="mem-face">
                  {c.side === 'hanzi' ? (
                    <span className="mem-hz">{c.text}</span>
                  ) : (
                    <span className="mem-txt">{c.text}</span>
                  )}
                </div>
              ) : (
                <span className="mem-back">汉</span>
              )}
            </button>
          );
        })}
      </div>

      {won && (
        <div className="feedback-box ok" style={{ marginTop: 14, textAlign: 'center' }}>
          <strong>Все пары собраны!</strong> Очки: <strong>{finalScore}</strong> · Ходы: {moves} · Время: {elapsed}с
          <div className="row-actions center" style={{ marginTop: 10 }}>
            <button className="btn btn-primary btn-sm" onClick={initDeck}>Ещё партию</button>
          </div>
        </div>
      )}
    </section>
  );
}

/* ===========================
   2. «МАДЖОНГ-СЛОВА» (Triples: Hanzi + Pinyin + Translation OR Pairs, edge-free mahjong rules)
   =========================== */
function MahjongWordsGame({ words, record, onNewRecord, onExit }) {
  const [ruleMode, setRuleMode] = useState('triples'); // triples | pairs
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState([]); // [{ rowIdx, colIdx, tile }]
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [won, setWon] = useState(false);

  const needCount = ruleMode === 'triples' ? 3 : 2;

  function buildBoard(mode = ruleMode) {
    const numWords = mode === 'triples' ? 6 : 8; // 18 tiles (3x6) or 16 tiles (4x4)
    const picked = shuffle(words).slice(0, numWords);
    const tiles = [];
    for (const w of picked) {
      tiles.push({ uid: `${w.id}_hz`, wordId: w.id, kind: 'hanzi', label: w.hanzi, word: w });
      if (mode === 'triples') {
        tiles.push({ uid: `${w.id}_py`, wordId: w.id, kind: 'pinyin', label: w.pinyin, word: w });
      }
      tiles.push({ uid: `${w.id}_tr`, wordId: w.id, kind: 'translation', label: w.translation, word: w });
    }
    const mixed = shuffle(tiles);
    const rowSize = mode === 'triples' ? 6 : 4;
    const grid = [];
    for (let i = 0; i < mixed.length; i += rowSize) {
      grid.push(mixed.slice(i, i + rowSize));
    }
    setRows(grid);
    setSelected([]);
    setScore(0);
    setMistakes(0);
    setWon(false);
    setFeedback(null);
  }

  useEffect(() => {
    buildBoard(ruleMode);
  }, [ruleMode]);

  function isTileFree(row, colIdx) {
    if (!row[colIdx]) return false;
    // Free if no remaining tile to the left OR no remaining tile to the right
    const leftBlocked = row.slice(0, colIdx).some(Boolean);
    const rightBlocked = row.slice(colIdx + 1).some(Boolean);
    return !leftBlocked || !rightBlocked;
  }

  function shuffleRemaining() {
    const flat = rows.flat().filter(Boolean);
    const mixed = shuffle(flat);
    const rowSize = ruleMode === 'triples' ? 6 : 4;
    const next = [];
    for (let i = 0; i < mixed.length; i += rowSize) {
      next.push(mixed.slice(i, i + rowSize));
    }
    setRows(next);
    setSelected([]);
    setFeedback({ type: 'ok', text: 'Кости перемешаны!' });
  }

  function handleTileClick(rIdx, cIdx) {
    const tile = rows[rIdx][cIdx];
    if (!tile || !isTileFree(rows[rIdx], cIdx)) return;

    const already = selected.findIndex((s) => s.rowIdx === rIdx && s.colIdx === cIdx);
    if (already >= 0) {
      setSelected((prev) => prev.filter((_, i) => i !== already));
      return;
    }

    const nextSel = [...selected, { rowIdx: rIdx, colIdx: cIdx, tile }];
    setSelected(nextSel);

    if (nextSel.length === needCount) {
      const sameWord = nextSel.every((s) => s.tile.wordId === nextSel[0].tile.wordId);
      const uniqueKinds = new Set(nextSel.map((s) => s.tile.kind)).size === needCount;

      if (sameWord && uniqueKinds) {
        const w = nextSel[0].tile.word;
        speakChinese(w.hanzi, 0.9);
        const nextRows = rows.map((row, ri) =>
          row.map((cell, ci) =>
            nextSel.some((s) => s.rowIdx === ri && s.colIdx === ci) ? null : cell
          )
        );
        const nextScore = score + (ruleMode === 'triples' ? 35 : 20);
        setRows(nextRows);
        setSelected([]);
        setScore(nextScore);
        setFeedback({ type: 'ok', text: `✓ Собрано: ${w.hanzi} · ${w.pinyin} · ${w.translation} (+${ruleMode === 'triples' ? 35 : 20})` });

        const remaining = nextRows.flat().filter(Boolean).length;
        if (remaining === 0) {
          setWon(true);
          const finalPts = Math.max(30, nextScore - mistakes * 5);
          setScore(finalPts);
          if (finalPts > (record || 0)) {
            onNewRecord('mahjongWords', finalPts);
          }
        }
      } else {
        setMistakes((m) => m + 1);
        const desc = nextSel.map((s) => `${s.tile.label} (${s.tile.word.hanzi})`).join(' ≠ ');
        setFeedback({ type: 'bad', text: `✗ Не совпадает: ${desc}` });
        setTimeout(() => setSelected([]), 450);
      }
    }
  }

  return (
    <section className="card">
      <div className="card-header-row">
        <button className="btn btn-ghost btn-sm" onClick={onExit}>
          <ArrowLeft size={16} /> Назад
        </button>
        <strong>Очки: {score} · Ошибок: {mistakes}</strong>
        <button className="btn btn-outline btn-sm" onClick={shuffleRemaining} disabled={won}>
          <Shuffle size={14} /> Перемешать
        </button>
      </div>

      <div className="pill-tabs" style={{ margin: '10px 0' }}>
        <button className={ruleMode === 'triples' ? 'active' : ''} onClick={() => setRuleMode('triples')}>
          Тройки (漢字 + пиньинь + перевод)
        </button>
        <button className={ruleMode === 'pairs' ? 'active' : ''} onClick={() => setRuleMode('pairs')}>
          Пары (漢字 + перевод)
        </button>
      </div>

      <p className="muted-sm" style={{ marginTop: 0 }}>
        Активны только <strong>крайние</strong> кости в каждом ряду — разбирайте стол с краёв к центру!
      </p>

      {feedback && (
        <div className={`feedback-box ${feedback.type}`} style={{ marginBottom: 10 }}>
          {feedback.text}
        </div>
      )}

      <div className="mahjong-board">
        {rows.map((row, rIdx) => (
          <div key={rIdx} className="mj-row">
            {row.map((tile, cIdx) => {
              if (!tile) return <div key={cIdx} className="mj-slot-empty" />;
              const free = isTileFree(row, cIdx);
              const isSel = selected.some((s) => s.rowIdx === rIdx && s.colIdx === cIdx);
              return (
                <button
                  key={tile.uid}
                  disabled={!free}
                  className={`mj-tile kind-${tile.kind} ${free ? 'free' : 'locked'} ${isSel ? 'selected' : ''}`}
                  onClick={() => handleTileClick(rIdx, cIdx)}
                >
                  <span className="mj-kind-tag">
                    {tile.kind === 'hanzi' ? '汉' : tile.kind === 'pinyin' ? 'py' : 'ru'}
                  </span>
                  <span className="mj-label">{tile.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {won && (
        <div className="feedback-box ok" style={{ marginTop: 14, textAlign: 'center' }}>
          <strong>Стол разобран!</strong> Итоговые очки: <strong>{score}</strong> (рекорд: {Math.max(record || 0, score)})
          <div className="row-actions center" style={{ marginTop: 10 }}>
            <button className="btn btn-primary btn-sm" onClick={() => buildBoard(ruleMode)}>
              <RotateCcw size={15} /> Новая раскладка
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/* ===========================
   3. «СОЕДИНИ ЛИНИИ» (Two columns + real SVG lines + 60s waves)
   =========================== */
function MatchLinesGame({ words, record, onNewRecord, onExit }) {
  const boardRef = useRef(null);
  const leftRefs = useRef({});
  const rightRefs = useRef({});

  const [rightMode, setRightMode] = useState('translation'); // translation | pinyin
  const [leftItems, setLeftItems] = useState([]);
  const [rightItems, setRightItems] = useState([]);
  const [pickedLeft, setPickedLeft] = useState(null);
  const [pickedRight, setPickedRight] = useState(null);
  const [matchedIds, setMatchedIds] = useState([]); // wordIds
  const [wrongLink, setWrongLink] = useState(null); // { leftId, rightId }
  const [lines, setLines] = useState([]);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState(null);

  function spawnWave() {
    const batch = shuffle(words).slice(0, 5);
    setLeftItems(batch);
    setRightItems(shuffle(batch));
    setMatchedIds([]);
    setPickedLeft(null);
    setPickedRight(null);
    setWrongLink(null);
  }

  function startRun() {
    setScore(0);
    setWave(1);
    setTimeLeft(60);
    setFinished(false);
    setFeedback(null);
    spawnWave();
  }

  useEffect(() => {
    startRun();
  }, [rightMode]);

  useEffect(() => {
    if (finished) return;
    if (timeLeft <= 0) {
      setFinished(true);
      if (score > (record || 0)) {
        onNewRecord('matchLines', score);
      }
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [finished, timeLeft]);

  // Recompute SVG line coordinates whenever matches or viewport change
  useEffect(() => {
    function recalc() {
      const board = boardRef.current;
      if (!board) return;
      const bRect = board.getBoundingClientRect();
      const computed = [];

      const pairs = matchedIds.map((id) => ({ leftId: id, rightId: id, ok: true }));
      if (wrongLink) pairs.push({ ...wrongLink, ok: false });

      for (const p of pairs) {
        const lEl = leftRefs.current[p.leftId];
        const rEl = rightRefs.current[p.rightId];
        if (!lEl || !rEl) continue;
        const lr = lEl.getBoundingClientRect();
        const rr = rEl.getBoundingClientRect();
        computed.push({
          key: `${p.leftId}_${p.rightId}_${p.ok}`,
          x1: lr.right - bRect.left,
          y1: lr.top + lr.height / 2 - bRect.top,
          x2: rr.left - bRect.left,
          y2: rr.top + rr.height / 2 - bRect.top,
          ok: p.ok
        });
      }
      setLines(computed);
    }

    recalc();
    window.addEventListener('resize', recalc);
    return () => window.removeEventListener('resize', recalc);
  }, [matchedIds, wrongLink, leftItems, rightItems]);

  function checkPair(lId, rId) {
    const lWord = leftItems.find((w) => w.id === lId);
    const rWord = rightItems.find((w) => w.id === rId);
    if (!lWord || !rWord) return;

    if (lId === rId) {
      const nextMatched = [...matchedIds, lId];
      const waveDone = nextMatched.length === leftItems.length;
      const nextScore = score + 15 + (waveDone ? 25 : 0);
      setMatchedIds(nextMatched);
      setScore(nextScore);
      setPickedLeft(null);
      setPickedRight(null);
      speakChinese(lWord.hanzi, 0.9);
      setFeedback({ type: 'ok', text: `✓ ${lWord.hanzi} (${lWord.pinyin}) — ${lWord.translation} (+15)` });

      if (waveDone) {
        setTimeout(() => {
          setWave((w) => w + 1);
          spawnWave();
        }, 550);
      }
    } else {
      setWrongLink({ leftId: lId, rightId: rId });
      setFeedback({
        type: 'bad',
        text: `✗ ${lWord.hanzi} — это «${lWord.translation}», а не «${rightMode === 'pinyin' ? rWord.pinyin : rWord.translation}»`
      });
      setTimeout(() => {
        setWrongLink(null);
        setPickedLeft(null);
        setPickedRight(null);
      }, 650);
    }
  }

  function clickLeft(id) {
    if (finished || matchedIds.includes(id) || wrongLink) return;
    if (pickedRight) {
      checkPair(id, pickedRight);
    } else {
      setPickedLeft(id === pickedLeft ? null : id);
    }
  }

  function clickRight(id) {
    if (finished || matchedIds.includes(id) || wrongLink) return;
    if (pickedLeft) {
      checkPair(pickedLeft, id);
    } else {
      setPickedRight(id === pickedRight ? null : id);
    }
  }

  return (
    <section className="card">
      <div className="card-header-row">
        <button className="btn btn-ghost btn-sm" onClick={onExit}>
          <ArrowLeft size={16} /> Назад
        </button>
        <span className="pill-tag"><Timer size={14} /> {timeLeft}с · Волна {wave}</span>
        <strong>Очки: {score}</strong>
      </div>

      <div className="pill-tabs" style={{ margin: '10px 0' }}>
        <button className={rightMode === 'translation' ? 'active' : ''} onClick={() => setRightMode('translation')}>
          Иероглиф ↔ Перевод
        </button>
        <button className={rightMode === 'pinyin' ? 'active' : ''} onClick={() => setRightMode('pinyin')}>
          Иероглиф ↔ Пиньинь
        </button>
      </div>

      {feedback && (
        <div className={`feedback-box ${feedback.type}`} style={{ marginBottom: 10 }}>
          {feedback.text}
        </div>
      )}

      {finished ? (
        <div className="feedback-box ok" style={{ textAlign: 'center', marginTop: 12 }}>
          <div><strong>Время вышло!</strong> Набрано очков: <strong>{score}</strong> (рекорд: {Math.max(record || 0, score)})</div>
          <div className="row-actions center" style={{ marginTop: 12 }}>
            <button className="btn btn-primary btn-sm" onClick={startRun}>
              <RotateCcw size={15} /> Сыграть снова
            </button>
            <button className="btn btn-outline btn-sm" onClick={onExit}>Все игры</button>
          </div>
        </div>
      ) : (
        <div className="match-lines-board" ref={boardRef}>
          <svg className="match-lines-svg">
            {lines.map((ln) => (
              <line
                key={ln.key}
                x1={ln.x1}
                y1={ln.y1}
                x2={ln.x2}
                y2={ln.y2}
                stroke={ln.ok ? '#10b981' : '#ef4444'}
                strokeWidth="3.5"
                strokeDasharray={ln.ok ? 'none' : '6 5'}
                strokeLinecap="round"
              />
            ))}
          </svg>

          <div className="match-col">
            {leftItems.map((w) => {
              const isMatched = matchedIds.includes(w.id);
              const isSel = pickedLeft === w.id;
              const isWrong = wrongLink?.leftId === w.id;
              return (
                <button
                  key={w.id}
                  ref={(el) => { leftRefs.current[w.id] = el; }}
                  className={`match-node left ${isMatched ? 'ok' : ''} ${isSel ? 'sel' : ''} ${isWrong ? 'bad' : ''}`}
                  onClick={() => clickLeft(w.id)}
                >
                  <span className="match-hz">{w.hanzi}</span>
                </button>
              );
            })}
          </div>

          <div className="match-col">
            {rightItems.map((w) => {
              const isMatched = matchedIds.includes(w.id);
              const isSel = pickedRight === w.id;
              const isWrong = wrongLink?.rightId === w.id;
              return (
                <button
                  key={w.id}
                  ref={(el) => { rightRefs.current[w.id] = el; }}
                  className={`match-node right ${isMatched ? 'ok' : ''} ${isSel ? 'sel' : ''} ${isWrong ? 'bad' : ''}`}
                  onClick={() => clickRight(w.id)}
                >
                  <span>{rightMode === 'pinyin' ? w.pinyin : w.translation}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export default function PuzzleGames({ mode, words, sections, progress, record, onNewRecord, onExit }) {
  if (mode === 'mahjongWords') {
    return <MahjongWordsGame words={words} record={record} onNewRecord={onNewRecord} onExit={onExit} />;
  }
  if (mode === 'matchLines') {
    return <MatchLinesGame words={words} record={record} onNewRecord={onNewRecord} onExit={onExit} />;
  }
  return (
    <MemoryPairsGame
      words={words}
      sections={sections}
      progress={progress}
      record={record}
      onNewRecord={onNewRecord}
      onExit={onExit}
    />
  );
}
