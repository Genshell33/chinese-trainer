import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isCloudEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const supabase = isCloudEnabled ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const LOCAL_USERS_KEY = 'hanzilab_users_v1';
const LOCAL_SESSION_KEY = 'hanzilab_session_v1';

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function createDefaultPlan() {
  return {
    title: 'Базовый день (Кондрашевский)',
    date: getTodayKey(),
    tasks: [
      { id: 't_cards', label: 'Повторить 15 карточек', targetTab: 'cards', done: false },
      { id: 't_write', label: 'Прописать 5 иероглифов по чертам', targetTab: 'writing', done: false },
      { id: 't_gram', label: 'Пройти 1 блок грамматики', targetTab: 'grammar', done: false },
      { id: 't_scene', label: 'Разыграть диалог «В аптеке»', targetTab: 'scenes', done: false },
      { id: 't_game', label: 'Сыграть 1 раунд в мини-игру', targetTab: 'games', done: false }
    ]
  };
}

export function createEmptyState(username) {
  return {
    username,
    progress: {},       // { [wordId]: { level: 0..3, reviews: n, lastSeen: iso } }
    records: {
      sprint: 0,
      measure: 0,
      audio: 0
    },
    plan: createDefaultPlan(),
    customWords: [],
    customExercises: [],
    customScenes: []
  };
}

function readLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeLocalUsers(users) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

export async function getActiveSession() {
  if (isCloudEnabled) {
    const { data } = await supabase.auth.getSession();
    if (data?.session?.user) {
      return {
        mode: 'cloud',
        id: data.session.user.id,
        username: data.session.user.email
      };
    }
    return null;
  }
  const username = localStorage.getItem(LOCAL_SESSION_KEY);
  return username ? { mode: 'local', id: username, username } : null;
}

export async function registerAccount(login, password) {
  const cleanLogin = login.trim();
  if (!cleanLogin || password.length < 4) {
    throw new Error('Логин не должен быть пустым, а пароль — короче 4 символов.');
  }

  if (isCloudEnabled) {
    const email = cleanLogin.includes('@') ? cleanLogin : `${cleanLogin}@hanzilab.local`;
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    if (!data.user) throw new Error('Подтвердите почту или отключите Email Confirm в Supabase.');
    const initial = createEmptyState(cleanLogin);
    await saveUserState({ mode: 'cloud', id: data.user.id, username: cleanLogin }, initial);
    return { mode: 'cloud', id: data.user.id, username: cleanLogin };
  }

  const users = readLocalUsers();
  if (users[cleanLogin]) {
    throw new Error('Аккаунт с таким логином уже существует.');
  }
  users[cleanLogin] = {
    password,
    state: createEmptyState(cleanLogin)
  };
  writeLocalUsers(users);
  localStorage.setItem(LOCAL_SESSION_KEY, cleanLogin);
  return { mode: 'local', id: cleanLogin, username: cleanLogin };
}

export async function loginAccount(login, password) {
  const cleanLogin = login.trim();
  if (isCloudEnabled) {
    const email = cleanLogin.includes('@') ? cleanLogin : `${cleanLogin}@hanzilab.local`;
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return { mode: 'cloud', id: data.user.id, username: cleanLogin };
  }

  const users = readLocalUsers();
  const user = users[cleanLogin];
  if (!user || user.password !== password) {
    throw new Error('Неверный логин или пароль.');
  }
  localStorage.setItem(LOCAL_SESSION_KEY, cleanLogin);
  return { mode: 'local', id: cleanLogin, username: cleanLogin };
}

export async function logoutAccount() {
  if (isCloudEnabled) {
    await supabase.auth.signOut();
  }
  localStorage.removeItem(LOCAL_SESSION_KEY);
}

export async function loadUserState(session) {
  if (!session) return null;
  if (isCloudEnabled && session.mode === 'cloud') {
    const { data } = await supabase
      .from('user_state')
      .select('*')
      .eq('user_id', session.id)
      .maybeSingle();
    if (data) {
      return {
        username: data.username,
        progress: data.progress || {},
        records: data.records || { sprint: 0, measure: 0, audio: 0 },
        plan: data.plan || createDefaultPlan(),
        customWords: data.custom_words || [],
        customExercises: data.custom_exercises || [],
        customScenes: data.custom_scenes || []
      };
    }
    const fresh = createEmptyState(session.username);
    await saveUserState(session, fresh);
    return fresh;
  }

  const users = readLocalUsers();
  if (!users[session.username]) {
    users[session.username] = { password: '', state: createEmptyState(session.username) };
    writeLocalUsers(users);
  }
  const st = users[session.username].state;
  // Reset daily plan checkmarks if date changed
  if (st.plan && st.plan.date !== getTodayKey()) {
    st.plan = {
      ...st.plan,
      date: getTodayKey(),
      tasks: st.plan.tasks.map((t) => ({ ...t, done: false }))
    };
  }
  return st;
}

export async function saveUserState(session, state) {
  if (!session) return;
  if (isCloudEnabled && session.mode === 'cloud') {
    await supabase.from('user_state').upsert({
      user_id: session.id,
      username: state.username || session.username,
      progress: state.progress,
      records: state.records,
      plan: state.plan,
      custom_words: state.customWords,
      custom_exercises: state.customExercises,
      custom_scenes: state.customScenes,
      updated_at: new Date().toISOString()
    });
    return;
  }

  const users = readLocalUsers();
  if (users[session.username]) {
    users[session.username].state = state;
    writeLocalUsers(users);
  }
}
