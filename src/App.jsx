import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  Gamepad2,
  GraduationCap,
  Layers,
  LogOut,
  MessageSquare,
  PenTool,
  Upload
} from 'lucide-react';
import baseWords from './data/words.json';
import sections from './data/sections.json';
import grammarRules from './data/grammarRules.json';
import baseExercises from './data/exercises.json';
import baseScenes from './data/scenes.json';
import {
  getActiveSession,
  loadUserState,
  logoutAccount,
  saveUserState
} from './services/storage';
import AuthScreen from './components/AuthScreen';
import PlannerView from './components/PlannerView';
import DictionaryView from './components/DictionaryView';
import FlashcardsView from './components/FlashcardsView';
import WritingView from './components/WritingView';
import GrammarView from './components/GrammarView';
import ScenesView from './components/ScenesView';
import GamesView from './components/GamesView';
import ImportJsonView from './components/ImportJsonView';

const NAV_ITEMS = [
  { id: 'plan', label: 'План', icon: CalendarCheck },
  { id: 'cards', label: 'Карточки', icon: Layers },
  { id: 'writing', label: 'Черты', icon: PenTool },
  { id: 'grammar', label: 'Грамматика', icon: GraduationCap },
  { id: 'scenes', label: 'Диалоги', icon: MessageSquare },
  { id: 'games', label: 'Игры', icon: Gamepad2 },
  { id: 'dict', label: 'Словарь', icon: BookOpen },
  { id: 'import', label: 'JSON', icon: Upload }
];

export default function App() {
  const [session, setSession] = useState(null);
  const [userState, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('plan');
  const [selectedWritingWord, setSelectedWritingWord] = useState(null);

  useEffect(() => {
    (async () => {
      const active = await getActiveSession();
      if (active) {
        setSession(active);
        const st = await loadUserState(active);
        setUserState(st);
      }
      setLoading(false);
    })();
  }, []);

  async function handleAuth(newSession) {
    setSession(newSession);
    const st = await loadUserState(newSession);
    setUserState(st);
    setTab('plan');
  }

  function updateState(updater) {
    setUserState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveUserState(session, next);
      return next;
    });
  }

  const allWords = useMemo(
    () => [...baseWords, ...(userState?.customWords || [])],
    [userState?.customWords]
  );

  function handleRateWord(wordId, level) {
    updateState((prev) => ({
      ...prev,
      progress: {
        ...prev.progress,
        [wordId]: {
          level,
          reviews: (prev.progress[wordId]?.reviews || 0) + 1,
          lastSeen: new Date().toISOString()
        }
      }
    }));
  }

  function handleNewRecord(gameKey, score) {
    updateState((prev) => ({
      ...prev,
      records: { ...prev.records, [gameKey]: score }
    }));
  }

  function handleImportWords(newWords) {
    updateState((prev) => ({
      ...prev,
      customWords: [...(prev.customWords || []), ...newWords]
    }));
  }

  function handlePracticeWord(word) {
    setSelectedWritingWord(word);
    setTab('writing');
  }

  async function handleLogout() {
    await logoutAccount();
    setSession(null);
    setUserState(null);
  }

  if (loading) {
    return <div className="loading-screen">Загрузка HanziLab...</div>;
  }

  if (!session || !userState) {
    return <AuthScreen onAuth={handleAuth} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left" onClick={() => setTab('plan')}>
          <span className="brand-seal sm">汉</span>
          <strong>HanziLab</strong>
        </div>

        <nav className="desktop-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={tab === item.id ? 'active' : ''}
                onClick={() => setTab(item.id)}
              >
                <Icon size={16} /> {item.label}
              </button>
            );
          })}
        </nav>

        <div className="topbar-right">
          <span className="user-pill">{userState.username}</span>
          <button className="btn btn-ghost btn-sm" onClick={handleLogout} title="Выйти">
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <main className="main-content">
        {tab === 'plan' && (
          <PlannerView
            userState={userState}
            words={allWords}
            onUpdatePlan={(plan) => updateState((prev) => ({ ...prev, plan }))}
            onNavigate={setTab}
          />
        )}
        {tab === 'cards' && (
          <FlashcardsView
            words={allWords}
            sections={sections}
            progress={userState.progress}
            onRateWord={handleRateWord}
            onPracticeWord={handlePracticeWord}
          />
        )}
        {tab === 'writing' && (
          <WritingView
            words={allWords}
            sections={sections}
            selectedWord={selectedWritingWord}
            onSelectWord={setSelectedWritingWord}
          />
        )}
        {tab === 'grammar' && (
          <GrammarView exercises={baseExercises} grammarRules={grammarRules} />
        )}
        {tab === 'scenes' && <ScenesView scenes={baseScenes} />}
        {tab === 'games' && (
          <GamesView
            words={allWords}
            records={userState.records}
            onNewRecord={handleNewRecord}
          />
        )}
        {tab === 'dict' && (
          <DictionaryView
            words={allWords}
            sections={sections}
            progress={userState.progress}
            onPracticeWord={handlePracticeWord}
          />
        )}
        {tab === 'import' && (
          <ImportJsonView
            customWords={userState.customWords || []}
            onImportWords={handleImportWords}
          />
        )}
      </main>

      <nav className="mobile-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={tab === item.id ? 'active' : ''}
              onClick={() => setTab(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
