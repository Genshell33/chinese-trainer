import React, { useState } from 'react';
import { Check, Copy, Download, FileJson, FileText, Upload } from 'lucide-react';
import {
  buildWordsMarkdown,
  downloadWordsJson,
  downloadWordsMarkdown
} from '../utils/exportWords';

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

export default function ImportJsonView({ allWords, sections, progress, customWords, onImportWords }) {
  const [raw, setRaw] = useState(EXAMPLE_JSON);
  const [status, setStatus] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);
  const [exportScope, setExportScope] = useState('all'); // all | custom | unknown

  const targetWords = exportScope === 'custom'
    ? customWords
    : exportScope === 'unknown'
      ? allWords.filter((w) => (progress?.[w.id]?.level ?? 0) === 0)
      : allWords;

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
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  }

  function copyMarkdown() {
    const md = buildWordsMarkdown(targetWords, sections, progress);
    navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  }

  return (
    <div className="page-stack narrow">
      {/* EXPORT SECTION */}
      <section className="card">
        <div className="card-header-row">
          <div>
            <h2>Экспорт словаря (JSON и Markdown)</h2>
            <p className="muted-sm">
              Скачайте текущую базу слов с сайта, чтобы обновлять свой электронный словарь, передавать контекст ИИ или сверять с бумажной тетрадью.
            </p>
          </div>
        </div>

        <div className="export-scope-row">
          <button
            type="button"
            className={`scope-pill ${exportScope === 'all' ? 'active' : ''}`}
            onClick={() => setExportScope('all')}
          >
            Все слова ({allWords.length})
          </button>
          <button
            type="button"
            className={`scope-pill ${exportScope === 'custom' ? 'active' : ''}`}
            onClick={() => setExportScope('custom')}
          >
            Только добавленные ({customWords.length})
          </button>
          <button
            type="button"
            className={`scope-pill ${exportScope === 'unknown' ? 'active' : ''}`}
            onClick={() => setExportScope('unknown')}
          >
            Статус «Не помню» ({allWords.filter((w) => (progress?.[w.id]?.level ?? 0) === 0).length})
          </button>
        </div>

        <div className="export-buttons-grid">
          <button
            className="btn btn-primary"
            disabled={targetWords.length === 0}
            onClick={() => downloadWordsJson(targetWords, `hanzilab-${exportScope}`)}
          >
            <FileJson size={16} /> Скачать .JSON ({targetWords.length})
          </button>
          <button
            className="btn btn-accent"
            disabled={targetWords.length === 0}
            onClick={() => downloadWordsMarkdown(targetWords, sections, progress, `hanzilab-${exportScope}`)}
          >
            <FileText size={16} /> Скачать .MD ({targetWords.length})
          </button>
          <button
            className="btn btn-outline full-span"
            disabled={targetWords.length === 0}
            onClick={copyMarkdown}
          >
            {copiedMd ? (
              <><Check size={15} /> Markdown-таблица скопирована в буфер!</>
            ) : (
              <><Copy size={15} /> Скопировать словарь как Markdown</>
            )}
          </button>
        </div>
      </section>

      {/* IMPORT SECTION */}
      <section className="card">
        <div className="card-header-row">
          <div>
            <h2>Импорт новых слов через JSON</h2>
            <p className="muted-sm">Подготовьте JSON вручную или через ИИ и загрузите ниже — слова сразу попадут в словарь, карусель «Не помню», игры и прописи.</p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={copyPrompt}>
            {copiedPrompt ? <><Check size={14} /> Скопировано</> : <><Copy size={14} /> Промпт для ИИ</>}
          </button>
        </div>

        <label className="upload-row">
          <Upload size={16} /> Загрузить .json файл с устройства
          <input type="file" accept=".json,application/json" onChange={handleFileUpload} hidden />
        </label>

        <textarea
          className="json-area"
          rows={10}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
        />

        {status && <div className="feedback-box ok" style={{ marginTop: 10 }}>{status}</div>}

        <div className="row-actions" style={{ marginTop: 12 }}>
          <button className="btn btn-primary" onClick={handleImport}>Добавить слова в базу</button>
          <span className="muted-sm">Добавлено вами: {customWords.length}</span>
        </div>
      </section>
    </div>
  );
}
