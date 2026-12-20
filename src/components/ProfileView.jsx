import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  Check,
  Copy,
  Edit3,
  Flame,
  Gamepad2,
  Palette,
  Sparkles,
  Trophy,
  X
} from 'lucide-react';
import { computeStreaks } from '../services/storage';
import { getWordStatusKey } from '../utils/tts';
import { ChineseDragonEmblem } from './ChineseDecor';

const AVATAR_OPTIONS = ['🐉', '🐼', '🏮', '🦊', '🐯', '🪷', '🎋', '🍵', '🏯', '🧧', '🦅', '⚔️'];

const THEMES = [
  { id: 'imperial', name: 'Императорский', desc: 'Фонари, дракон и золото', swatch: '#b91c1c' },
  { id: 'night', name: 'Ночь фонарей', desc: 'Тёмная праздничная тема', swatch: '#1e1b2e' },
  { id: 'jade', name: 'Нефрит и тушь', desc: 'Спокойный минимализм', swatch: '#0f766e' }
];

const RANKS = [
  { minLevel: 1, cn: '初学', ru: 'Новичок', badge: '🌱' },
  { minLevel: 3, cn: '学徒', ru: 'Ученик', badge: '🏮' },
  { minLevel: 6, cn: '书生', ru: 'Книжник', badge: '📜' },
  { minLevel: 9, cn: '秀才', ru: 'Знаток', badge: '🎋' },
  { minLevel: 13, cn: '翰林', ru: 'Мастер иероглифов', badge: '🏯' },
  { minLevel: 17, cn: '龙师', ru: 'Повелитель Дракона', badge: '🐉' }
];

const GAME_LABELS = [
  { id: 'sprint', name: 'Спринт', emoji: '⚡', bronze: 40, silver: 100, gold: 180 },
  { id: 'hanziBlitz', name: 'Иероглиф-молния', emoji: '✨', bronze: 40, silver: 100, gold: 180 },
  { id: 'pinyinRally', name: 'Пиньинь-ралли', emoji: '🏎️', bronze: 40, silver: 100, gold: 180 },
  { id: 'toneDetective', name: 'Тон-детектив', emoji: '🕵️', bronze: 40, silver: 90, gold: 160 },
  { id: 'measure', name: 'Счётные слова', emoji: '📦', bronze: 40, silver: 100, gold: 180 },
  { id: 'audio', name: 'Аудирование', emoji: '🎧', bronze: 40, silver: 90, gold: 160 },
  { id: 'strokeMemory', name: 'Черта за чертой', emoji: '✍️', bronze: 40, silver: 120, gold: 250 },
  { id: 'hanziRepair', name: 'Ремонт иероглифа', emoji: '🔧', bronze: 40, silver: 100, gold: 200 },
  { id: 'memoryPairs', name: 'Мемори-пары', emoji: '🃏', bronze: 100, silver: 250, gold: 400 },
  { id: 'mahjongWords', name: 'Маджонг-слова', emoji: '🀄', bronze: 80, silver: 160, gold: 200 },
  { id: 'matchLines', name: 'Соедини линии', emoji: '🔗', bronze: 60, silver: 150, gold: 260 },
  { id: 'clozeRace', name: 'Cloze-гонка', emoji: '🧩', bronze: 40, silver: 100, gold: 180 }
];

function getRankForLevel(level) {
  let current = RANKS[0];
  for (const r of RANKS) {
    if (level >= r.minLevel) current = r;
  }
  return current;
}

export default function ProfileView({ userState, words, sections, onUpdateProfile, onNavigate }) {
  const profile = userState.profile || {
    displayName: userState.username,
    bio: 'Изучаю китайский язык каждый день 🏮',
    avatar: '🐉',
    theme: 'imperial',
    joinedAt: new Date().toISOString().slice(0, 10),
    activeDays: [],
    bestStreak: 1,
    completedPlans: 0
  };

  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.displayName || userState.username);
  const [draftBio, setDraftBio] = useState(profile.bio || '');
  const [draftAvatar, setDraftAvatar] = useState(profile.avatar || '🐉');
  const [copiedStats, setCopiedStats] = useState(false);

  const stats = useMemo(() => {
    const progress = userState.progress || {};
    const records = userState.records || {};

    let known = 0;
    let unsure = 0;
    let unknown = 0;
    let totalReviews = 0;

    for (const w of words) {
      const st = getWordStatusKey(progress, w.id);
      if (st === 'known') known++;
      else if (st === 'unsure') unsure++;
      else unknown++;
      totalReviews += progress[w.id]?.reviews || 0;
    }

    const totalRecordPoints = GAME_LABELS.reduce((sum, g) => sum + (Number(records[g.id]) || 0), 0);
    const gamesPlayedCount = GAME_LABELS.filter((g) => (Number(records[g.id]) || 0) > 0).length;
    const streaks = computeStreaks(profile.activeDays || []);
    const bestStreak = Math.max(profile.bestStreak || 1, streaks.best);
    const customCount = (userState.customWords || []).length;

    // XP & Level calculation
    const xp =
      known * 25 +
      unsure * 10 +
      totalReviews * 3 +
      Math.round(totalRecordPoints * 0.4) +
      streaks.totalDays * 20 +
      customCount * 5;

    const xpPerLevel = 250;
    const level = Math.floor(xp / xpPerLevel) + 1;
    const xpInLevel = xp % xpPerLevel;
    const xpPct = Math.round((xpInLevel / xpPerLevel) * 100);
    const rank = getRankForLevel(level);

    // Per-section mastery
    const sectionStats = sections.map((s) => {
      const sw = words.filter((w) => w.sectionId === s.id);
      const sKnown = sw.filter((w) => getWordStatusKey(progress, w.id) === 'known').length;
      const sUnsure = sw.filter((w) => getWordStatusKey(progress, w.id) === 'unsure').length;
      const pct = sw.length ? Math.round((sKnown / sw.length) * 100) : 0;
      return { ...s, total: sw.length, known: sKnown, unsure: sUnsure, pct };
    });

    const planAllDone = Boolean(
      userState.plan &&
      userState.plan.tasks?.length > 0 &&
      userState.plan.tasks.every((t) => t.done)
    );

    const speedBest = Math.max(
      records.sprint || 0,
      records.hanziBlitz || 0,
      records.pinyinRally || 0,
      records.toneDetective || 0,
      records.measure || 0,
      records.audio || 0
    );
    const strokeBest = Math.max(records.strokeMemory || 0, records.hanziRepair || 0);
    const puzzleBest = Math.max(records.memoryPairs || 0, records.mahjongWords || 0, records.matchLines || 0);

    const achievements = [
      { id: 'a1', icon: '🏮', title: 'Первый огонёк', desc: 'Сделать первое повторение', unlocked: totalReviews >= 1 },
      { id: 'a2', icon: '🌱', title: 'Первая десятка', desc: 'Выучить 10 слов уверенно', unlocked: known >= 10 },
      { id: 'a3', icon: '🏯', title: 'Полсотни иероглифов', desc: 'Выучить 50 слов уверенно', unlocked: known >= 50 },
      { id: 'a4', icon: '🐉', title: 'Сотня Дракона', desc: 'Выучить 100 слов уверенно', unlocked: known >= 100 },
      { id: 'a5', icon: '⚡', title: 'Молниеносный', desc: '100+ очков в скоростной игре', unlocked: speedBest >= 100 },
      { id: 'a6', icon: '✍️', title: 'Мастер кисти', desc: '60+ очков в играх на черты', unlocked: strokeBest >= 60 },
      { id: 'a7', icon: '🀄', title: 'Стратег', desc: 'Завершить пазл-игру (Мемори/Маджонг/Линии)', unlocked: puzzleBest > 0 },
      { id: 'a8', icon: '📥', title: 'Коллекционер', desc: 'Добавить свои слова через JSON', unlocked: customCount >= 1 },
      { id: 'a9', icon: '📅', title: 'Дисциплина дня', desc: 'Закрыть все задачи плана дня', unlocked: planAllDone || (profile.completedPlans || 0) >= 1 },
      { id: 'a10', icon: '🔥', title: 'Огонь постоянства', desc: 'Серия 3+ дней подряд', unlocked: bestStreak >= 3 }
    ];

    return {
      known,
      unsure,
      unknown,
      totalReviews,
      totalRecordPoints,
      gamesPlayedCount,
      streaks,
      bestStreak,
      customCount,
      xp,
      level,
      xpInLevel,
      xpPerLevel,
      xpPct,
      rank,
      sectionStats,
      achievements,
      unlockedCount: achievements.filter((a) => a.unlocked).length
    };
  }, [userState, words, sections, profile]);

  function saveProfileEdits(e) {
    e.preventDefault();
    onUpdateProfile({
      ...profile,
      displayName: draftName.trim() || userState.username,
      bio: draftBio.trim(),
      avatar: draftAvatar
    });
    setEditing(false);
  }

  function changeTheme(themeId) {
    onUpdateProfile({ ...profile, theme: themeId });
  }

  function copyProfileSummary() {
    const masteryPct = words.length ? Math.round((stats.known / words.length) * 100) : 0;
    const text = [
      `🏮 HanziLab — Профиль ${profile.displayName || userState.username} (@${userState.username})`,
      `🐉 Титул: ${stats.rank.cn} (${stats.rank.ru}) · Ур. ${stats.level} (${stats.xp} XP)`,
      `📚 Словарь: ${stats.known} / ${words.length} выучено (${masteryPct}%) · Повторений: ${stats.totalReviews}`,
      `🔥 Серия: ${stats.streaks.current} дн. (рекорд: ${stats.bestStreak} дн.)`,
      `🏆 Рекорды игр: ${stats.totalRecordPoints} очк. · Достижений: ${stats.unlockedCount}/${stats.achievements.length}`
    ].join('\n');
    navigator.clipboard.writeText(text);
    setCopiedStats(true);
    setTimeout(() => setCopiedStats(false), 2200);
  }

  const totalW = Math.max(words.length, 1);
  const knownPct = Math.round((stats.known / totalW) * 100);
  const unsurePct = Math.round((stats.unsure / totalW) * 100);
  const unknownPct = Math.max(0, 100 - knownPct - unsurePct);

  return (
    <div className="page-stack">
      {/* HERO PROFILE BANNER */}
      <section className="profile-hero">
        <ChineseDragonEmblem className="profile-hero-dragon" />

        <div className="profile-hero-top">
          <div className="profile-avatar-ring">
            <span className="profile-avatar-emoji">{profile.avatar || '🐉'}</span>
            <span className="profile-level-badge">Lv.{stats.level}</span>
          </div>

          <div className="profile-identity">
            <div className="profile-rank-pill">
              <span>{stats.rank.badge}</span>
              <strong>{stats.rank.cn}</strong>
              <span>· {stats.rank.ru}</span>
            </div>
            <h1>{profile.displayName || userState.username}</h1>
            <div className="profile-handle">@{userState.username} · с нами с {profile.joinedAt || 'сегодня'}</div>
            {profile.bio && <p className="profile-bio">{profile.bio}</p>}
          </div>

          <div className="profile-hero-actions">
            <button
              className="btn-imperial-glass"
              onClick={() => {
                setDraftName(profile.displayName || userState.username);
                setDraftBio(profile.bio || '');
                setDraftAvatar(profile.avatar || '🐉');
                setEditing((v) => !v);
              }}
            >
              {editing ? <><X size={15} /> Закрыть</> : <><Edit3 size={15} /> Изменить</>}
            </button>
            <button className="btn-imperial-glass" onClick={copyProfileSummary}>
              {copiedStats ? <><Check size={15} /> Скопировано</> : <><Copy size={15} /> Поделиться</>}
            </button>
          </div>
        </div>

        {/* XP BAR */}
        <div className="profile-xp-box">
          <div className="profile-xp-meta">
            <span><Sparkles size={14} /> Опыт: <strong>{stats.xp} XP</strong></span>
            <span>До уровня {stats.level + 1}: {stats.xpPerLevel - stats.xpInLevel} XP</span>
          </div>
          <div className="profile-xp-track">
            <div className="profile-xp-fill" style={{ width: `${stats.xpPct}%` }} />
          </div>
        </div>

        {/* QUICK STREAK STRIP */}
        <div className="profile-ribbon-stats">
          <div className="ribbon-pill">
            <Flame size={16} /> <strong>{stats.streaks.current}</strong> <span>дн. подряд</span>
          </div>
          <div className="ribbon-pill">
            <CalendarDays size={16} /> <strong>{stats.streaks.totalDays}</strong> <span>активных дн.</span>
          </div>
          <div className="ribbon-pill">
            <Award size={16} /> <strong>{stats.unlockedCount}/{stats.achievements.length}</strong> <span>достижений</span>
          </div>
          <div className="ribbon-pill">
            <Trophy size={16} /> <strong>{stats.totalRecordPoints}</strong> <span>очков в играх</span>
          </div>
        </div>
      </section>

      {/* EDIT PROFILE DRAWER */}
      {editing && (
        <section className="card cn-frame-card">
          <h3>Настройка профиля</h3>
          <form onSubmit={saveProfileEdits} className="auth-form">
            <div>
              <div className="muted-sm" style={{ marginBottom: 6 }}>Выберите аватар:</div>
              <div className="avatar-picker-grid">
                {AVATAR_OPTIONS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    className={`avatar-pick-btn ${draftAvatar === av ? 'active' : ''}`}
                    onClick={() => setDraftAvatar(av)}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>
            <label>
              Отображаемое имя
              <input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={32}
                placeholder="Ваше имя или ник"
              />
            </label>
            <label>
              Статус / цель обучения
              <input
                value={draftBio}
                onChange={(e) => setDraftBio(e.target.value)}
                maxLength={100}
                placeholder="Например: Цель — выучить 500 иероглифов"
              />
            </label>
            <div className="row-actions">
              <button type="submit" className="btn btn-primary">Сохранить профиль</button>
              <button type="button" className="btn btn-outline" onClick={() => setEditing(false)}>Отмена</button>
            </div>
          </form>
        </section>
      )}

      {/* THEME SWITCHER CARD */}
      <section className="card cn-frame-card">
        <div className="card-header-row">
          <h3><Palette size={17} /> Китайское оформление сайта</h3>
          <span className="muted-sm">Сохраняется в вашем аккаунте</span>
        </div>
        <div className="theme-picker-grid">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`theme-option-btn ${(profile.theme || 'imperial') === t.id ? 'active' : ''}`}
              onClick={() => changeTheme(t.id)}
            >
              <span className="theme-swatch" style={{ background: t.swatch }} />
              <div className="theme-opt-text">
                <strong>{t.name}</strong>
                <span>{t.desc}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* CORE STATS OVERVIEW */}
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Выучено уверенно</span>
          <strong className="stat-value accent">{stats.known} ({knownPct}%)</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Всего повторений</span>
          <strong className="stat-value">{stats.totalReviews}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Лучшая серия</span>
          <strong className="stat-value">🔥 {stats.bestStreak} дн.</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Добавлено через JSON</span>
          <strong className="stat-value">{stats.customCount}</strong>
        </div>
      </div>

      {/* VOCABULARY BREAKDOWN BAR */}
      <section className="card cn-frame-card">
        <div className="card-header-row">
          <h3>Освоение словаря ({words.length} слов)</h3>
          <button className="btn btn-outline btn-sm" onClick={() => onNavigate('cards')}>
            Повторять слова →
          </button>
        </div>

        <div className="stacked-bar">
          {knownPct > 0 && <div className="sb-seg known" style={{ width: `${knownPct}%` }} />}
          {unsurePct > 0 && <div className="sb-seg unsure" style={{ width: `${unsurePct}%` }} />}
          {unknownPct > 0 && <div className="sb-seg unknown" style={{ width: `${unknownPct}%` }} />}
        </div>

        <div className="stacked-legend">
          <span><i className="dot known" /> Знаю уверенно: <strong>{stats.known}</strong> ({knownPct}%)</span>
          <span><i className="dot unsure" /> Сомневаюсь: <strong>{stats.unsure}</strong> ({unsurePct}%)</span>
          <span><i className="dot unknown" /> Не помню: <strong>{stats.unknown}</strong> ({unknownPct}%)</span>
        </div>

        <h4 className="subhead" style={{ marginTop: 18 }}>Прогресс по темам ({sections.length})</h4>
        <div className="topic-progress-grid">
          {stats.sectionStats.map((sec) => (
            <div key={sec.id} className="topic-prog-item">
              <div className="tp-head">
                <span className="tp-name">{sec.emoji} {sec.title}</span>
                <strong className="tp-count">{sec.known}/{sec.total} ({sec.pct}%)</strong>
              </div>
              <div className="tp-bar">
                <div className="tp-fill" style={{ width: `${sec.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* TROPHY CASE — ALL 12 GAMES */}
      <section className="card cn-frame-card">
        <div className="card-header-row">
          <h3><Gamepad2 size={18} /> Рекорды мини-игр ({stats.gamesPlayedCount}/{GAME_LABELS.length})</h3>
          <button className="btn btn-outline btn-sm" onClick={() => onNavigate('games')}>
            Играть →
          </button>
        </div>
        <div className="trophy-grid">
          {GAME_LABELS.map((g) => {
            const val = Number(userState.records?.[g.id]) || 0;
            const medal = val >= g.gold ? '🥇' : val >= g.silver ? '🥈' : val >= g.bronze ? '🥉' : '';
            return (
              <div key={g.id} className={`trophy-tile ${val > 0 ? 'has-score' : ''}`}>
                <div className="trophy-top">
                  <span>{g.emoji}</span>
                  <span className="trophy-medal">{medal || '·'}</span>
                </div>
                <strong className="trophy-val">{val}</strong>
                <span className="trophy-name">{g.name}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* ACHIEVEMENTS */}
      <section className="card cn-frame-card">
        <div className="card-header-row">
          <h3><Award size={18} /> Достижения ({stats.unlockedCount} / {stats.achievements.length})</h3>
        </div>
        <div className="achievements-grid">
          {stats.achievements.map((ach) => (
            <div key={ach.id} className={`ach-card ${ach.unlocked ? 'unlocked' : 'locked'}`}>
              <div className="ach-icon">{ach.icon}</div>
              <div className="ach-info">
                <strong>{ach.title}</strong>
                <span>{ach.desc}</span>
              </div>
              {ach.unlocked && <span className="ach-check">✓</span>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
