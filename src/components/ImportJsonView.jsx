import React, { useState } from 'react';
import { Check, Copy, Upload } from 'lucide-react';

const AI_PROMPT_TEMPLATE = `Сформируй JSON-массив новых китайских слов для импорта в тренажёр HanziLab.
Формат каждого объекта:
{
  "hanzi": "图书馆",
  "pinyin": "túshūguǎn",
  "translation": "библиотека",
  "sectionId": 7,
  "example": "我常去图书馆借书。",
  "measureWord": "个",
  "emoji": "📚"
}
Верни только чистый JSON-массив без пояснений. Вот список новых слов:`;

const EXAMPLE_JSON = `[
  {
    "hanzi": "地铁",
    "pinyin": "dìtiě",
    "translation": "метро",
    "sectionId": 8,
    "example": "我坐地铁去大学。",
    "measureWord": "",
    "emoji": "🚇"
  }
]`;

export default function ImportJsonView({ customWords, onImportWords }) {
  const [raw, setRaw] = useState(EXAMPLE_JSON);
  const [status, setStatus] = useState('');
  const [copied, setCopied] = useState(false);

  function handleImport() {
    try {
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const valid = list
        .filter((item) => item && item.hanzi && item.translation)
        .map((item, idx) => ({
          id: 'cw_' + Date.now() + '_' + idx,
          sectionId: Number(item.sectionId) || 11,
          hanzi: String(item.hanzi).trim(),
          pinyin: String(item.pinyin || '').trim(),
          translation: String(item.translation).trim(),
          example: String(item.example || '').trim(),
          measureWord: String(item.measureWord || '').trim(),
          emoji: item.emoji || '🀄'
        }));

      if (!valid.length) {
        setStatus('Не найдено валидных слов (нужны поля hanzi и translation).');
        return;
      }
      onImportWords(valid);
      setStatus(`Добавлено слов: ${valid.length}! Все новые слова автоматически получили статус «Не помню» и готовы к повторению.`);
    } catch (err) {
      setStatus('Ошибка JSON: ' + err.message);
    }
  }

  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setRaw(String(reader.result || ''));
    reader.readAsText(file, 'utf-8');
  }

  function copyPrompt() {
    navigator.clipboard.writeText(AI_PROMPT_TEMPLATE);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="page-stack narrow">
      <section className="card">
        <div className="card-header-row">
          <div>
            <h2>Импорт новых слов через JSON</h2>
            <p className="muted-sm">Подготовьте JSON вручную или через ИИ и загрузите ниже — слова сразу попадут в словарь, карусель «Не помню» и прописи.</p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={copyPrompt}>
            {copied ? <><Check size={14} /> Скопировано</> : <><Copy size={14} /> Промпт для ИИ</>}
          </button>
        </div>

        <label className="upload-row">
          <Upload size={16} /> Загрузить .json файл с устройства
          <input type="file" accept=".json,application/json" onChange={handleFileUpload} hidden />
        </label>

        <textarea
          className="json-area"
          rows={11}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
        />

        {status && <div className="feedback-box ok" style={{ marginTop: 10 }}>{status}</div>}

        <div className="row-actions" style={{ marginTop: 12 }}>
          <button className="btn btn-primary" onClick={handleImport}>Добавить слова в базу</button>
          <span className="muted-sm">Всего добавлено вами: {customWords.length}</span>
        </div>
      </section>
    </div>
  );
}
