import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, MessageCircle, RotateCcw, Volume2 } from 'lucide-react';
import { speakChinese } from '../utils/tts';

export default function ScenesView({ scenes }) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [step, setStep] = useState(0);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showTrans, setShowTrans] = useState(true);
  const [wrongMsg, setWrongMsg] = useState('');

  const scene = scenes[sceneIdx] || scenes[0];
  const history = scene.dialogue.slice(0, step);
  const currentTurn = scene.dialogue[step];

  const userOptions = useMemo(() => {
    if (!currentTurn || currentTurn.role !== 'user') return [];
    const list = [
      { hanzi: currentTurn.hanzi, pinyin: currentTurn.pinyin, correct: true },
      ...(currentTurn.distractors || []).map((d) => ({ ...d, correct: false }))
    ];
    return list.sort((a, b) => a.hanzi.localeCompare(b.hanzi));
  }, [scene.id, step]);

  function pickOption(opt) {
    if (opt.correct) {
      setWrongMsg('');
      speakChinese(opt.hanzi);
      setStep((s) => s + 1);
    } else {
      setWrongMsg('Эта реплика не подходит по смыслу — попробуйте другую!');
    }
  }

  return (
    <div className="page-stack">
      <div className="pill-tabs">
        {scenes.map((sc, i) => (
          <button
            key={sc.id}
            className={i === sceneIdx ? 'active' : ''}
            onClick={() => { setSceneIdx(i); setStep(0); setWrongMsg(''); }}
          >
            {sc.emoji} {sc.title}
          </button>
        ))}
      </div>

      <section className="card scene-hero" style={{ borderTop: `4px solid ${scene.themeColor || '#b91c1c'}` }}>
        <div className="card-header-row">
          <div>
            <h2>{scene.emoji} {scene.title}</h2>
            <p className="muted-sm">{scene.subtitle}</p>
          </div>
          <div className="row-actions">
            <button className="btn btn-outline btn-sm" onClick={() => setShowPinyin((v) => !v)}>
              {showPinyin ? <EyeOff size={14} /> : <Eye size={14} />} Пиньинь
            </button>
            <button className="btn btn-outline btn-sm" onClick={() => setShowTrans((v) => !v)}>
              {showTrans ? <EyeOff size={14} /> : <Eye size={14} />} Перевод
            </button>
          </div>
        </div>

        <h4 className="subhead">Ключевая лексика (нажмите, чтобы услышать)</h4>
        <div className="scene-vocab-grid">
          {scene.vocab.map((v, idx) => (
            <button key={idx} className="scene-vocab-tile" onClick={() => speakChinese(v.hanzi)}>
              <span className="sv-emoji">{v.emoji}</span>
              <strong className="sv-hz">{v.hanzi}</strong>
              {showPinyin && <span className="sv-py">{v.pinyin}</span>}
              {showTrans && <span className="sv-tr">{v.translation}</span>}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="card-header-row">
          <h3><MessageCircle size={18} /> Ролевой диалог</h3>
          <button className="btn btn-ghost btn-sm" onClick={() => { setStep(0); setWrongMsg(''); }}>
            <RotateCcw size={14} /> Сначала
          </button>
        </div>

        <div className="chat-log">
          {history.map((turn, idx) => (
            <div key={idx} className={`chat-bubble ${turn.role}`}>
              <div className="chat-meta">
                <span>{turn.speaker}</span>
                <button className="icon-mini" onClick={() => speakChinese(turn.hanzi)}>
                  <Volume2 size={14} />
                </button>
              </div>
              <div className="chat-hz">{turn.hanzi}</div>
              {showPinyin && <div className="chat-py">{turn.pinyin}</div>}
              {showTrans && <div className="chat-tr">{turn.translation}</div>}
            </div>
          ))}
        </div>

        {!currentTurn ? (
          <div className="feedback-box ok">
            Диалог полностью разыгран! Попробуйте отключить пиньинь или перевод и пройти его ещё раз.
          </div>
        ) : currentTurn.role === 'npc' ? (
          <div className="npc-step">
            <div className="chat-bubble npc">
              <div className="chat-meta">
                <span>{currentTurn.speaker}</span>
                <button className="icon-mini" onClick={() => speakChinese(currentTurn.hanzi)}>
                  <Volume2 size={14} />
                </button>
              </div>
              <div className="chat-hz">{currentTurn.hanzi}</div>
              {showPinyin && <div className="chat-py">{currentTurn.pinyin}</div>}
              {showTrans && <div className="chat-tr">{currentTurn.translation}</div>}
            </div>
            <button
              className="btn btn-primary"
              onClick={() => {
                speakChinese(currentTurn.hanzi);
                setStep((s) => s + 1);
              }}
            >
              Продолжить →
            </button>
          </div>
        ) : (
          <div className="user-choice-box">
            <div className="muted-sm"><strong>Ваш ход:</strong> {currentTurn.prompt}</div>
            {wrongMsg && <div className="error-box">{wrongMsg}</div>}
            <div className="choice-list">
              {userOptions.map((opt, idx) => (
                <button key={idx} className="choice-btn" onClick={() => pickOption(opt)}>
                  <div className="choice-hz">{opt.hanzi}</div>
                  {showPinyin && <div className="choice-py">{opt.pinyin}</div>}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
