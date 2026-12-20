import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = ((u) => {
  try { return u ? new URL(u).origin : ''; } catch { return u; }
})((import.meta.env.VITE_SUPABASE_URL || '').trim());
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isCloudEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const supabase = isCloudEnabled ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const LOCAL_USERS_KEY = 'hanzilab_users_v1';
const LOCAL_SESSION_KEY = 'hanzilab_session_v1';
const VIRTUAL_DOMAIN = 'hanzilab.app';

export function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function createDefaultRecords() {
  return {
    sprint: 0,
    hanziBlitz: 0,
    pinyinRally: 0,
    toneDetective: 0,
    measure: 0,
    audio: 0,
    strokeMemory: 0,
    hanziRepair: 0,
    memoryPairs: 0,
    mahjongWords: 0,
    matchLines: 0,
    clozeRace: 0
  };
}

export function createDefaultProfile(username = '') {
  const today = getTodayKey();
  return {
    displayName: username || 'Ученик',
    bio: 'Изучаю китайский язык каждый день 🏮',
    avatar: '🐉',
    theme: 'imperial', // imperial | night | jade
    joinedAt: today,
    activeDays: [today],
    bestStreak: 1,
    completedPlans: 0
  };
}

export function computeStreaks(activeDays = []) {
  const unique = Array.from(new Set(activeDays)).sort();
  if (!unique.length) return { current: 0, best: 0, totalDays: 0 };

  const toDayNum = (iso) => Math.floor(new Date(iso + 'T00:00:00Z').getTime() / 86400000);
  const nums = unique.map(toDayNum);

  let best = 1;
  let run = 1;
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] === nums[i - 1] + 1) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }

  const todayNum = toDayNum(getTodayKey());
  const lastNum = nums[nums.length - 1];
  let current = 0;
  if (lastNum === todayNum || lastNum === todayNum - 1) {
    current = 1;
    for (let i = nums.length - 2; i >= 0; i--) {
      if (nums[i] === nums[i + 1] - 1) current += 1;
      else break;
    }
  }

  return { current, best, totalDays: unique.length };
}

export function touchActiveDay(profile) {
  const today = getTodayKey();
  const base = { ...createDefaultProfile(), ...(profile || {}) };
  const days = Array.isArray(base.activeDays) ? [...base.activeDays] : [];
  if (!days.includes(today)) {
    days.push(today);
  }
  const { best } = computeStreaks(days);
  return {
    ...base,
    activeDays: days.slice(-365),
    bestStreak: Math.max(base.bestStreak || 1, best)
  };
}

function normalizeEmailFromLogin(login) {
  const clean = login.trim().toLowerCase();
  if (clean.includes('@')) return clean;
  return `${clean}@${VIRTUAL_DOMAIN}`;
}

function displayNameFromEmail(email, fallback) {
  if (fallback) return fallback;
  if (!email) return 'Пользователь';
  const suffix = `@${VIRTUAL_DOMAIN}`;
  return email.endsWith(suffix) ? email.slice(0, -suffix.length) : email;
}

function validateLogin(login) {
  const clean = login.trim();
  if (clean.length < 3) {
    throw new Error('Логин должен быть не короче 3 символов.');
  }
  if (clean.includes('@')) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      throw new Error('Проверьте формат email.');
    }
    return clean;
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(clean)) {
    throw new Error('Логин может содержать только латинские буквы, цифры, «_», «.» и «-» (или нажмите «Сгенерировать»).');
  }
  return clean;
}

function translateAuthError(error) {
  const msg = String(error?.message || error || '');
  const low = msg.toLowerCase();
  if (low.includes('invalid login credentials')) return 'Неверный логин или пароль.';
  if (low.includes('user already registered') || low.includes('already been registered')) {
    return 'Аккаунт с таким логином уже существует.';
  }
  if (low.includes('password should be at least')) return 'Пароль должен быть не короче 6 символов.';
  if (low.includes('email not confirmed')) {
    return 'Вход заблокирован подтверждением почты. В Supabase откройте Authentication → Providers → Email и отключите «Confirm email».';
  }
  if (low.includes('rate limit')) {
    return 'Слишком много попыток подряд. Подождите пару минут или отключите «Confirm email» в настройках Supabase.';
  }
  if (low.includes('unable to validate email') || low.includes('invalid format')) {
    return 'Некорректный логин. Используйте только латинские буквы, цифры и «_» (или корректный email).';
  }
  if (low.includes('relation') && low.includes('user_state')) {
    return 'В Supabase ещё не создана таблица user_state. Выполните SQL из файла supabase-schema.sql в SQL Editor.';
  }
  return msg || 'Ошибка подключения к базе данных.';
}

export function createDefaultPlan() {
  return {
    title: 'Ежедневный план занятий',
    date: getTodayKey(),
    tasks: [
      { id: 't_cards', label: 'Повторить 15 карточек', targetTab: 'cards', done: false },
      { id: 't_write', label: 'Прописать 5 иероглифов по чертам', targetTab: 'writing', done: false },
      { id: 't_gram', label: 'Пройти 1 блок грамматики', targetTab: 'grammar', done: false },
      { id: 't_scene', label: 'Разыграть тематический диалог', targetTab: 'scenes', done: false },
      { id: 't_game', label: 'Сыграть 1 раунд в мини-игру', targetTab: 'games', done: false }
    ]
  };
}

export function createEmptyState(username) {
  return {
    username,
    profile: createDefaultProfile(username),
    progress: {},
    records: createDefaultRecords(),
    plan: createDefaultPlan(),
    customWords: [],
    customExercises: [],
    customScenes: []
  };
}

function unpackRecordsAndProfile(rawRecords, username) {
  const src = rawRecords && typeof rawRecords === 'object' ? rawRecords : {};
  const embeddedProfile = src.__profile && typeof src.__profile === 'object' ? src.__profile : null;
  const cleanRecords = { ...createDefaultRecords() };
  for (const [k, v] of Object.entries(src)) {
    if (k !== '__profile' && typeof v === 'number') {
      cleanRecords[k] = v;
    }
  }
  const profile = touchActiveDay({
    ...createDefaultProfile(username),
    ...(embeddedProfile || {})
  });
  return { records: cleanRecords, profile };
}

function packRecordsWithProfile(records, profile) {
  const packed = { ...createDefaultRecords() };
  for (const [k, v] of Object.entries(records || {})) {
    if (k !== '__profile' && typeof v === 'number') {
      packed[k] = v;
    }
  }
  packed.__profile = profile || createDefaultProfile();
  return packed;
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
    const user = data?.session?.user;
    if (user) {
      return {
        mode: 'cloud',
        id: user.id,
        username: displayNameFromEmail(user.email, user.user_metadata?.username)
      };
    }
    return null;
  }
  const username = localStorage.getItem(LOCAL_SESSION_KEY);
  return username ? { mode: 'local', id: username, username } : null;
}

export async function registerAccount(login, password) {
  const cleanLogin = validateLogin(login);
  if (password.length < 6) {
    throw new Error('Пароль должен быть не короче 6 символов.');
  }

  if (isCloudEnabled) {
    const email = normalizeEmailFromLogin(cleanLogin);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username: cleanLogin } }
    });
    if (error) throw new Error(translateAuthError(error));
    if (!data.user) throw new Error('Не удалось создать пользователя в Supabase.');
    if (!data.session) {
      throw new Error(
        'Аккаунт создан, но в Supabase включено подтверждение почты. Отключите «Confirm email» в Authentication → Providers → Email, чтобы входить сразу по логину.'
      );
    }

    const session = { mode: 'cloud', id: data.user.id, username: cleanLogin };
    const initial = createEmptyState(cleanLogin);
    const saved = await saveUserState(session, initial);
    if (!saved.ok) throw new Error(saved.error);
    return session;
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
  if (!cleanLogin || !password) {
    throw new Error('Введите логин и пароль.');
  }

  if (isCloudEnabled) {
    const email = normalizeEmailFromLogin(cleanLogin);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(translateAuthError(error));
    const user = data.user;
    return {
      mode: 'cloud',
      id: user.id,
      username: displayNameFromEmail(user.email, user.user_metadata?.username || cleanLogin)
    };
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

function resetPlanIfNewDay(state) {
  if (state.plan && state.plan.date !== getTodayKey()) {
    return {
      changed: true,
      state: {
        ...state,
        plan: {
          ...state.plan,
          date: getTodayKey(),
          tasks: (state.plan.tasks || []).map((t) => ({ ...t, done: false }))
        }
      }
    };
  }
  return { changed: false, state };
}

export async function loadUserState(session) {
  if (!session) return null;

  if (isCloudEnabled && session.mode === 'cloud') {
    const { data, error } = await supabase
      .from('user_state')
      .select('*')
      .eq('user_id', session.id)
      .maybeSingle();

    if (error) throw new Error(translateAuthError(error));

    if (data) {
      const uname = data.username || session.username;
      const { records, profile } = unpackRecordsAndProfile(data.records, uname);
      const loaded = {
        username: uname,
        profile,
        progress: data.progress || {},
        records,
        plan: data.plan === undefined ? createDefaultPlan() : data.plan,
        customWords: data.custom_words || [],
        customExercises: data.custom_exercises || [],
        customScenes: data.custom_scenes || []
      };
      const checked = resetPlanIfNewDay(loaded);
      const needsTodaySync = !(data.records?.__profile?.activeDays || []).includes(getTodayKey());
      if (checked.changed || needsTodaySync) {
        await saveUserState(session, checked.state);
      }
      return checked.state;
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
  const rawSt = users[session.username].state;
  const mergedState = {
    ...createEmptyState(session.username),
    ...rawSt,
    records: { ...createDefaultRecords(), ...(rawSt.records || {}) },
    profile: touchActiveDay({
      ...createDefaultProfile(session.username),
      ...(rawSt.profile || {})
    })
  };
  const checked = resetPlanIfNewDay(mergedState);
  users[session.username].state = checked.state;
  writeLocalUsers(users);
  return checked.state;
}

export async function saveUserState(session, state) {
  if (!session) return { ok: false, error: 'Нет активной сессии.' };

  const syncedProfile = touchActiveDay(state.profile || createDefaultProfile(state.username || session.username));

  if (isCloudEnabled && session.mode === 'cloud') {
    const { error } = await supabase.from('user_state').upsert({
      user_id: session.id,
      username: state.username || session.username,
      progress: state.progress || {},
      records: packRecordsWithProfile(state.records, syncedProfile),
      plan: state.plan,
      custom_words: state.customWords || [],
      custom_exercises: state.customExercises || [],
      custom_scenes: state.customScenes || [],
      updated_at: new Date().toISOString()
    });
    if (error) return { ok: false, error: translateAuthError(error) };
    return { ok: true };
  }

  const users = readLocalUsers();
  if (users[session.username]) {
    users[session.username].state = { ...state, profile: syncedProfile };
    writeLocalUsers(users);
  }
  return { ok: true };
}
