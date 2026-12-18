import React, { useState } from 'react';
import { CalendarCheck, CheckCircle2, Circle, Play, Plus, RotateCcw, Trash2, Trophy } from 'lucide-react';
import { createDefaultPlan } from '../services/storage';
import { getWordStatusKey } from '../utils/tts';

const TAB_OPTIONS = [
  { value: 'cards', label: 'Карточки (карусель)' },
  { value: 'writing', label: 'Прописи и черты' },
  { value: 'grammar', label: 'Грамматика' },
  { value: 'scenes', label: 'Диалоги' },
  { value: 'games', label: 'Мини-игры' },
  { value: 'dict', label: 'Словарь' }
];

export default function PlannerView({ userState, words, onUpdatePlan, onNavigate }) {
  const plan = userState.plan;
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('Мой учебный план');
  const [newTasks, setNewTasks] = useState([
    { id: 'c1', label: 'Повторить 20 слов по карточкам', targetTab: 'cards', done: false },
    { id: 'c2', label: 'Прописать 6 сложных иероглифов', targetTab: 'writing', done: false },
    { id: 'c3', label: 'Решить тест на счётные слова', targetTab: 'grammar', done: false }
  ]);
  const [draftLabel, setDraftLabel] = useState('');
  const [draftTab, setDraftTab] = useState('cards');

  const learnedCount = words.filter((w) => getWordStatusKey(userState.progress, w.id) === 'known').length;
  const doneTasks = plan ? plan.tasks.filter((t) => t.done).length : 0;
  const totalTasks = plan ? plan.tasks.length : 0;
  const pct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const nextTask = plan?.tasks.find((t) => !t.done);

  function toggleTask(taskId) {
    if (!plan) return;
    onUpdatePlan({
      ...plan,
      tasks: plan.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t))
    });
  }

  function cancelPlan() {
    onUpdatePlan(null);
  }

  function addDraftTask() {
    if (!draftLabel.trim()) return;
    setNewTasks((prev) => [
      ...prev,
      { id: 't_' + Date.now(), label: draftLabel.trim(), targetTab: draftTab, done: false }
    ]);
    setDraftLabel('');
  }

  function saveNewPlan() {
    if (!newTasks.length) return;
    onUpdatePlan({
      title: newTitle.trim() || 'Мой план',
      date: new Date().toISOString().slice(0, 10),
      tasks: newTasks.map((t) => ({ ...t, done: false }))
    });
    setIsCreating(false);
  }

  return (
    <div className="page-stack">
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Всего слов</span>
          <strong className="stat-value">{words.length}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Знаю уверенно</span>
          <strong className="stat-value accent">{learnedCount}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Рекорд «Спринт»</span>
          <strong className="stat-value"><Trophy size={18} /> {userState.records?.sprint || 0}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Рекорд «Сч. слова»</span>
          <strong className="stat-value"><Trophy size={18} /> {userState.records?.measure || 0}</strong>
        </div>
      </div>

      {!isCreating && plan ? (
        <section className="card">
          <div className="card-header-row">
            <div>
              <div className="pill-tag"><CalendarCheck size={14} /> Сегодня по плану · {plan.date}</div>
              <h2>{plan.title}</h2>
            </div>
            <div className="row-actions">
              <button className="btn btn-outline btn-sm" onClick={() => setIsCreating(true)}>
                Новый план
              </button>
              <button className="btn btn-ghost btn-sm danger" onClick={cancelPlan} title="Отменить план">
                <Trash2 size={16} />
              </button>
            </div>
          </div>

          <div className="progress-wrap">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
            <span className="progress-text">{doneTasks} из {totalTasks} ({pct}%)</span>
          </div>

          {nextTask && (
            <div className="next-action-banner">
              <div className="banner-text">
                <div className="muted-sm">Следующий шаг по плану:</div>
                <strong>{nextTask.label}</strong>
              </div>
              <button className="btn btn-primary" onClick={() => onNavigate(nextTask.targetTab)}>
                <Play size={16} /> Открыть
              </button>
            </div>
          )}

          <div className="checklist">
            {plan.tasks.map((task) => (
              <div key={task.id} className={`check-item ${task.done ? 'done' : ''}`}>
                <button className="check-toggle" onClick={() => toggleTask(task.id)}>
                  {task.done ? <CheckCircle2 size={20} className="shrink-0" /> : <Circle size={20} className="shrink-0" />}
                  <span>{task.label}</span>
                </button>
                <button className="btn btn-ghost btn-sm shrink-0" onClick={() => onNavigate(task.targetTab)}>
                  Перейти →
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : !isCreating && !plan ? (
        <section className="card empty-box">
          <h3>Активного плана нет</h3>
          <p>Задайте ежедневный маршрут — при каждом входе сайт будет сразу открывать ваши задачи.</p>
          <div className="row-actions center">
            <button className="btn btn-primary" onClick={() => onUpdatePlan(createDefaultPlan())}>
              <RotateCcw size={16} /> Взять базовый план
            </button>
            <button className="btn btn-outline" onClick={() => setIsCreating(true)}>
              <Plus size={16} /> Собрать свой план
            </button>
          </div>
        </section>
      ) : (
        <section className="card">
          <div className="card-header-row">
            <h2>Конструктор плана</h2>
            <button className="btn btn-ghost btn-sm" onClick={() => setIsCreating(false)}>Отмена</button>
          </div>

          <label className="field-label">
            Название плана
            <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          </label>

          <div className="add-task-row">
            <input
              placeholder="Например: Повторить раздел «Еда»"
              value={draftLabel}
              onChange={(e) => setDraftLabel(e.target.value)}
            />
            <select value={draftTab} onChange={(e) => setDraftTab(e.target.value)}>
              {TAB_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <button className="btn btn-outline" onClick={addDraftTask}>
              <Plus size={16} /> Добавить
            </button>
          </div>

          <div className="checklist">
            {newTasks.map((t) => (
              <div key={t.id} className="check-item">
                <span className="check-text-only">
                  {t.label} <small className="muted-sm">({TAB_OPTIONS.find((x) => x.value === t.targetTab)?.label})</small>
                </span>
                <button
                  className="btn btn-ghost btn-sm danger shrink-0"
                  onClick={() => setNewTasks((prev) => prev.filter((x) => x.id !== t.id))}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>

          <div className="row-actions" style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={saveNewPlan}>Сохранить план</button>
          </div>
        </section>
      )}
    </div>
  );
}
