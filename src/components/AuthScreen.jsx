import React, { useState } from 'react';
import { BookOpen, Cloud, HardDrive, LogIn, UserPlus } from 'lucide-react';
import { isCloudEnabled, loginAccount, registerAccount } from '../services/storage';

export default function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-seal">汉</div>
          <div>
            <h1>HanziLab</h1>
            <p>Тренажёр китайского языка · Кондрашевский 1–16+</p>
          </div>
        </div>

        <div className="mode-badge">
          {isCloudEnabled ? (
            <><Cloud size={15} /> Облачная база Supabase подключена</>
          ) : (
            <><HardDrive size={15} /> Локальный режим (браузер) · готово к подключению Supabase</>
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
          <label>
            Логин {isCloudEnabled ? 'или Email' : ''}
            <input
              type="text"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              placeholder="например, maksim"
              required
            />
          </label>
          <label>
            Пароль
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="минимум 4 символа"
              required
            />
          </label>
          {error && <div className="error-box">{error}</div>}
          <button type="submit" className="btn btn-primary full" disabled={loading}>
            {loading ? 'Загрузка...' : mode === 'login' ? 'Войти в аккаунт' : 'Создать аккаунт'}
          </button>
        </form>

        <div className="auth-hint">
          <BookOpen size={15} />
          <span>Внутри уже загружены все 11 разделов словаря, прописи Hanzi Writer, грамматика с пар, диалог «В аптеке» и планировщик.</span>
        </div>
      </div>
    </div>
  );
}
