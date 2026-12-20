import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Cloud,
  Copy,
  Dices,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  LogIn,
  UserPlus
} from 'lucide-react';
import { isCloudEnabled, loginAccount, registerAccount } from '../services/storage';
import ChineseDecor, { ChineseDragonEmblem } from './ChineseDecor';

const LOGIN_PREFIXES = [
  'panda', 'lotus', 'dragon', 'jade', 'bamboo', 'hanzi',
  'phoenix', 'lantern', 'tea', 'silk', 'cloud', 'river',
  'tiger', 'crane', 'plum', 'moon', 'sakura', 'amber'
];

const LOGIN_SUFFIXES = [
  'fox', 'owl', 'cat', 'wolf', 'star', 'sage',
  'wind', 'leaf', 'wave', 'ray', 'spark', 'zen'
];

function generateLogin() {
  const p = LOGIN_PREFIXES[Math.floor(Math.random() * LOGIN_PREFIXES.length)];
  const useWord = Math.random() > 0.45;
  const num = Math.floor(100 + Math.random() * 900);
  if (useWord) {
    const s = LOGIN_SUFFIXES[Math.floor(Math.random() * LOGIN_SUFFIXES.length)];
    return `${p}_${s}_${num % 100}`;
  }
  return `${p}_${num}`;
}

function generateStrongPassword(length = 12) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*';
  const all = upper + lower + digits + symbols;

  const pick = (pool) => {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return pool[buf[0] % pool.length];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const chars = [pick(upper), pick(upper), pick(lower), pick(lower), pick(digits), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }
  // Shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function getPasswordStrength(pw) {
  if (!pw) return null;
  if (pw.length < 6) return { label: 'Слишком короткий (мин. 6 символов)', cls: 'weak' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 11) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;
  if (score >= 4) return { label: 'Надёжный пароль', cls: 'strong' };
  if (score >= 2) return { label: 'Средний пароль', cls: 'medium' };
  return { label: 'Простой пароль', cls: 'weak' };
}

export default function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const strength = mode === 'register' ? getPasswordStrength(password) : null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = mode === 'login'
        ? await loginAccount(login, password)
        : await registerAccount(login, password);
      onAuth(session);
    } catch (err) {
      setError(err.message || 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  }

  function handleGenLogin() {
    setLogin(generateLogin());
    setCopied(false);
    setError('');
  }

  function handleGenPassword() {
    setPassword(generateStrongPassword(12));
    setShowPassword(true); // Сразу показать сгенерированный пароль
    setCopied(false);
    setError('');
  }

  function handleCopyCredentials() {
    if (!login || !password) return;
    navigator.clipboard.writeText(`HanziLab
Логин: ${login}
Пароль: ${password}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  }

  return (
    <div className="auth-shell theme-imperial">
      <ChineseDecor theme="imperial" />
      <div className="auth-card cn-frame-card">
        <ChineseDragonEmblem className="auth-dragon-crest" />
        <div className="auth-brand">
          <div className="brand-seal">汉</div>
          <div>
            <h1>HanziLab</h1>
            <p>Интерактивный тренажёр китайского языка</p>
          </div>
        </div>

        <div className={`mode-badge ${isCloudEnabled ? 'is-cloud' : ''}`}>
          {isCloudEnabled ? (
            <><Cloud size={15} className="shrink-0" /> Облачная база данных Supabase подключена</>
          ) : (
            <><HardDrive size={15} className="shrink-0" /> Локальный режим (добавьте ключи Supabase для синхронизации)</>
          )}
        </div>

        <div className="tab-switch">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => { setMode('login'); setError(''); }}
          >
            <LogIn size={16} /> Вход
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'active' : ''}
            onClick={() => { setMode('register'); setError(''); }}
          >
            <UserPlus size={16} /> Регистрация
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="field-block">
            <div className="label-action-row">
              <label htmlFor="auth-login">Логин {isCloudEnabled ? 'или Email' : ''}</label>
              {mode === 'register' && (
                <button
                  type="button"
                  className="mini-gen-btn"
                  onClick={handleGenLogin}
                  title="Сгенерировать случайный логин"
                >
                  <Dices size={14} /> Сгенерировать
                </button>
              )}
            </div>
            <input
              id="auth-login"
              type="text"
              autoComplete="username"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="латиница и цифры, например panda_482"
              required
            />
          </div>

          <div className="field-block">
            <div className="label-action-row">
              <label htmlFor="auth-pass">Пароль</label>
              {mode === 'register' && (
                <button
                  type="button"
                  className="mini-gen-btn"
                  onClick={handleGenPassword}
                  title="Сгенерировать надёжный пароль"
                >
                  <KeyRound size={14} /> Сгенерировать
                </button>
              )}
            </div>
            <div className="password-input-wrap">
              <input
                id="auth-pass"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="минимум 6 символов"
                required
              />
              <button
                type="button"
                className="pass-eye-btn"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                title={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {strength && (
              <div className={`pass-strength ${strength.cls}`}>
                <span className="strength-dot" />
                <span>{strength.label}</span>
              </div>
            )}
          </div>

          {mode === 'register' && login.trim() && password.length >= 6 && (
            <button
              type="button"
              className="btn btn-outline btn-sm full"
              onClick={handleCopyCredentials}
            >
              {copied ? (
                <><Check size={15} /> Логин и пароль скопированы!</>
              ) : (
                <><Copy size={15} /> Скопировать логин и пароль</>
              )}
            </button>
          )}

          {error && <div className="error-box">{error}</div>}

          <button type="submit" className="btn btn-primary full" disabled={loading}>
            {loading ? 'Загрузка...' : mode === 'login' ? 'Войти в аккаунт' : 'Создать аккаунт'}
          </button>
        </form>

        <div className="auth-hint">
          <BookOpen size={15} className="shrink-0" />
          <span>Тематический словарь, карточки по статусам, прописи черт, грамматика, визуальные диалоги и планировщик.</span>
        </div>
      </div>
    </div>
  );
}
