import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarCheck,
  Cloud,
  CloudUpload,
  Gamepad2,
  GraduationCap,
  HardDrive,
  Layers,
  LogOut,
  MessageSquare,
  PenTool,
  Upload,
  User
} from 'lucide-react';
import baseWords from './data/words.json';
import sections from './data/sections.json';
import grammarRules from './data/grammarRules.json';
import baseExercises from './data/exercises.json';
import baseScenes from './data/scenes.json';
import {
  getActiveSession,
  isCloudEnabled,
  loadUserState,
  logoutAccount,
  saveUserState,
  touchActiveDay
} from './services/storage';
import ChineseDecor from './components/ChineseDecor';
import AuthScreen from './components/AuthScreen';
import PlannerView from './components/PlannerView';
import DictionaryView from './components/DictionaryView';
import FlashcardsView from './components/FlashcardsView';
import WritingView from './components/WritingView';
import GrammarView from './components/GrammarView';
import ScenesView from './components/ScenesView';
import GamesView from './components/GamesView';
import ImportJsonView from './components/ImportJsonView';
import ProfileView from './components/ProfileView';

const NAV_ITEMS = [
  { id: 'plan', label: 'План', icon: CalendarCheck },
  { id: 'cards', label: 'Карточки', icon: Layers },
  { id: 'writing', label: 'Черты', icon: PenTool },
  { id: 'grammar', label: 'Грамматика', icon: GraduationCap },
  { id: 'scenes', label: 'Диалоги', icon: MessageSquare },
  { id: 'games', label: 'Игры', icon: Gamepad2 },
  { id: 'dict', label: 'Словарь', icon: BookOpen },
  { id: 'import', label: 'JSON', icon: Upload },
  { id: 'profile', label: 'Профиль', icon: User }
];

export default function App() {
  const [session, setSession] = useState(null);
  const [userState, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [syncStatus, setSyncStatus] = useState('idle');
  const [tab, setTab] = useState('plan');
  const [selectedWritingWord, setSelectedWritingWord] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const active = await getActiveSession();
        if (active) {
          setSession(active);
          const st = await loadUserState(active);
          setUserState(st);
        }
      } catch (err) {
        setLoadError(err.message || 'Ошибка загрузки профиля');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const activeTheme = userState?.profile?.theme || 'imperial';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
  }, [activeTheme]);

  async function handleAuth(newSession) {
    setLoadError('');
    setSession(newSession);
    const st = await loadUserState(newSession);
    setUserState(st);
    setSyncStatus('saved');
    setTab('plan');
  }

  function updateState(updater) {
    setUserState((prev) => {
      const nextRaw = typeof updater === 'function' ? updater(prev) : updater;
      const next = {
        ...nextRaw,
        profile: touchActiveDay(nextRaw.profile)
      };
      setSyncStatus('saving');
      saveUserState(session, next).then((res) => {
        setSyncStatus(res?.ok ? 'saved' : 'error');
      });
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

  function handleUpdatePlan(newPlan) {
    updateState((prev) => {
      const wasComplete = Boolean(prev.plan?.tasks?.length && prev.plan.tasks.every((t) => t.done));
      const isNowComplete = Boolean(newPlan?.tasks?.length && newPlan.tasks.every((t) => t.done));
      const bump = !wasComplete && isNowComplete ? 1 : 0;
      return {
        ...prev,
        plan: newPlan,
        profile: {
          ...prev.profile,
          completedPlans: (prev.profile?.completedPlans || 0) + bump
        }
      };
    });
  }

  function handleUpdateProfile(newProfile) {
    updateState((prev) => ({
      ...prev,
      profile: newProfile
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
    setSyncStatus('idle');
  }

  if (loading) {
    return <div className="loading-screen">🏮 Загрузка HanziLab...</div>;
  }

  if (!session || !userState) {
    return (
      <>
        {loadError && <div className="global-error-bar">{loadError}</div>}
        <AuthScreen onAuth={handleAuth} />
      </>
    );
  }

  return (
    <div className={`app-shell theme-${activeTheme}`}>
      <ChineseDecor theme={activeTheme} />

      <header className="topbar">
        <div className="topbar-left" onClick={() => setTab('plan')}>
          <span className="brand-seal sm">汉</span>
          <div className="brand-title-col">
            <strong>HanziLab</strong>
            <span className="brand-cn-sub">汉语乐园</span>
          </div>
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
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
        </nav>

        <div className="topbar-right">
          <span
            className={`sync-pill ${isCloudEnabled ? 'cloud' : 'local'} ${syncStatus === 'error' ? 'err' : ''}`}
            title={
              !isCloudEnabled
                ? 'Локальное хранение (в этом браузере)'
                : syncStatus === 'saving'
                  ? 'Сохранение в Supabase...'
                  : syncStatus === 'error'
                    ? 'Ошибка сохранения в Supabase'
                    : 'Синхронизировано с облаком Supabase'
            }
          >
            {!isCloudEnabled ? (
              <HardDrive size={13} />
            ) : syncStatus === 'saving' ? (
              <CloudUpload size={13} />
            ) : syncStatus === 'error' ? (
              <AlertCircle size={13} />
            ) : (
              <Cloud size={13} />
            )}
            <span className="sync-txt">
              {!isCloudEnabled
                ? 'Локально'
                : syncStatus === 'saving'
                  ? 'Сохр...'
                  : syncStatus === 'error'
                    ? 'Ошибка'
                    : 'Облако'}
            </span>
          </span>

          <button
            className={`user-pill-btn ${tab === 'profile' ? 'active' : ''}`}
            onClick={() => setTab('profile')}
            title="Открыть профиль и статистику"
          >
            <span className="up-avatar">{userState.profile?.avatar || '🐉'}</span>
            <span className="up-name">{userState.profile?.displayName || userState.username}</span>
          </button>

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
            onUpdatePlan={handleUpdatePlan}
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
          <GrammarView
            exercises={baseExercises}
            grammarRules={grammarRules}
            records={userState.records}
            onNewRecord={handleNewRecord}
          />
        )}
        {tab === 'scenes' && <ScenesView scenes={baseScenes} />}
        {tab === 'games' && (
          <GamesView
            words={allWords}
            sections={sections}
            progress={userState.progress}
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
            allWords={allWords}
            sections={sections}
            progress={userState.progress}
            customWords={userState.customWords || []}
            onImportWords={handleImportWords}
          />
        )}
        {tab === 'profile' && (
          <ProfileView
            userState={userState}
            words={allWords}
            sections={sections}
            onUpdateProfile={handleUpdateProfile}
            onNavigate={setTab}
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
