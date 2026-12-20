import React, { useState } from 'react';
import {
  Brain,
  Grid2X2,
  Headphones,
  Layers,
  Link2,
  Package,
  Play,
  Sparkles,
  Trophy,
  Wrench,
  Zap
} from 'lucide-react';
import QuizGames from './games/QuizGames';
import StrokeGames from './games/StrokeGames';
import PuzzleGames from './games/PuzzleGames';

const GAME_CATALOG = [
  {
    id: 'sprint',
    cat: 'speed',
    engine: 'quiz',
    title: 'Спринт (漢字 → Перевод)',
    desc: 'Угадайте максимум переводов за 45 секунд с подсветкой ошибок',
    icon: Zap
  },
  {
    id: 'hanziBlitz',
    cat: 'speed',
    engine: 'quiz',
    title: 'Иероглиф-молния (Перевод → 漢字)',
    desc: 'Обратный спринт: по переводу и эмодзи выберите нужный иероглиф',
    icon: Sparkles
  },
  {
    id: 'pinyinRally',
    cat: 'speed',
    engine: 'quiz',
    title: 'Пиньинь-ралли (漢字 → Пиньинь)',
    desc: 'Тренировка связки «знак → звучание» на время (45 сек)',
    icon: Play
  },
  {
    id: 'toneDetective',
    cat: 'speed',
    engine: 'quiz',
    title: 'Тон-детектив (Аудио → Тоны)',
    desc: 'Прослушайте слово и определите точную схему тонов слогов',
    icon: Headphones
  },
  {
    id: 'measure',
    cat: 'speed',
    engine: 'quiz',
    title: 'Охота за счётным словом',
    desc: 'Подбирайте 个 / 本 / 张 / 件 / 条 / 口 к существительным',
    icon: Package
  },
  {
    id: 'audio',
    cat: 'speed',
    engine: 'quiz',
    title: 'Аудирование (Звук → 漢字)',
    desc: 'Слушайте китайскую озвучку и выбирайте правильный иероглиф',
    icon: Headphones
  },
  {
    id: 'strokeMemory',
    cat: 'strokes',
    engine: 'stroke',
    title: 'Черта за чертой (по памяти)',
    desc: 'Иероглиф исчезает через 2 сек — воспроизведите его по чертам (5 ❤️)',
    icon: Brain
  },
  {
    id: 'hanziRepair',
    cat: 'strokes',
    engine: 'stroke',
    title: 'Ремонт иероглифа',
    desc: 'В знаке не хватает 1 черты — дорисуйте её пальцем или выберите деталь',
    icon: Wrench
  },
  {
    id: 'memoryPairs',
    cat: 'puzzles',
    engine: 'puzzle',
    title: 'Мемори-пары',
    desc: 'Карточки рубашкой вверх: ищите пары иероглиф ↔ перевод или пиньинь',
    icon: Grid2X2
  },
  {
    id: 'mahjongWords',
    cat: 'puzzles',
    engine: 'puzzle',
    title: 'Маджонг-слова',
    desc: 'Разбирайте крайние кости, собирая тройки «漢字 + пиньинь + перевод»',
    icon: Layers
  },
  {
    id: 'matchLines',
    cat: 'puzzles',
    engine: 'puzzle',
    title: 'Соедини линии',
    desc: 'Две колонки и реальные линии: соединяйте пары волна за волной (60 сек)',
    icon: Link2
  }
];

export default function GamesView({ words, sections, progress, records, onNewRecord }) {
  const [cat, setCat] = useState('all'); // all | speed | strokes | puzzles
  const [activeGameId, setActiveGameId] = useState(null);

  const activeGame = GAME_CATALOG.find((g) => g.id === activeGameId);

  if (activeGame) {
    if (activeGame.engine === 'quiz') {
      return (
        <div className="page-stack narrow">
          <QuizGames
            mode={activeGame.id}
            words={words}
            record={records?.[activeGame.id] || 0}
            onNewRecord={onNewRecord}
            onExit={() => setActiveGameId(null)}
          />
        </div>
      );
    }
    if (activeGame.engine === 'stroke') {
      return (
        <div className="page-stack narrow">
          <StrokeGames
            mode={activeGame.id}
            words={words}
            record={records?.[activeGame.id] || 0}
            onNewRecord={onNewRecord}
            onExit={() => setActiveGameId(null)}
          />
        </div>
      );
    }
    return (
      <div className="page-stack narrow">
        <PuzzleGames
          mode={activeGame.id}
          words={words}
          sections={sections}
          progress={progress}
          record={records?.[activeGame.id] || 0}
          onNewRecord={onNewRecord}
          onExit={() => setActiveGameId(null)}
        />
      </div>
    );
  }

  const visibleGames = cat === 'all' ? GAME_CATALOG : GAME_CATALOG.filter((g) => g.cat === cat);

  return (
    <div className="page-stack">
      <section className="card compact-card">
        <div className="card-header-row">
          <div>
            <h2>Мини-игры ({GAME_CATALOG.length})</h2>
            <p className="muted-sm">Теперь в каждой игре сразу видно, какой ответ верный, а в конце раунда показывается разбор ошибок.</p>
          </div>
        </div>
        <div className="pill-tabs" style={{ marginTop: 10 }}>
          <button className={cat === 'all' ? 'active' : ''} onClick={() => setCat('all')}>Все ({GAME_CATALOG.length})</button>
          <button className={cat === 'speed' ? 'active' : ''} onClick={() => setCat('speed')}>⚡ Скорость и звук (6)</button>
          <button className={cat === 'strokes' ? 'active' : ''} onClick={() => setCat('strokes')}>✍️ Черты (2)</button>
          <button className={cat === 'puzzles' ? 'active' : ''} onClick={() => setCat('puzzles')}>🧩 Память и логика (3)</button>
        </div>
      </section>

      <div className="games-lobby-grid">
        {visibleGames.map((g) => {
          const Icon = g.icon;
          const best = records?.[g.id] || 0;
          return (
            <button key={g.id} className="game-card-btn" onClick={() => setActiveGameId(g.id)}>
              <div className="gc-head">
                <span className={`gc-icon cat-${g.cat}`}><Icon size={19} /></span>
                <span className="gc-record"><Trophy size={13} /> {best}</span>
              </div>
              <strong>{g.title}</strong>
              <span className="gc-desc">{g.desc}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
