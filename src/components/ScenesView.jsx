import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  History,
  ImagePlus,
  RotateCcw,
  Sparkles,
  Volume2,
  X
} from 'lucide-react';
import { speakChinese } from '../utils/tts';

export default function ScenesView({ scenes }) {
  const [activeSceneId, setActiveSceneId] = useState(null);
  const [nodeId, setNodeId] = useState(null);
  const [playerBubble, setPlayerBubble] = useState(null); // { hanzi, pinyin, translation, next }
  const [wrongReaction, setWrongReaction] = useState(null); // NPC funny reaction on wrong choice
  const [disabledWrong, setDisabledWrong] = useState([]);
  const [history, setHistory] = useState([]);
  const [score, setScore] = useState({ right: 0, mistakes: 0 });

  const [showPinyin, setShowPinyin] = useState(true);
  const [showTrans, setShowTrans] = useState(true);
  const [autoAudio, setAutoAudio] = useState(false);
  const [drawer, setDrawer] = useState(null); // null | 'vocab' | 'history'
  const [brokenImages, setBrokenImages] = useState({});
  const [customImages, setCustomImages] = useState({});

  const scene = scenes.find((s) => s.id === activeSceneId) || null;
  const currentNode = scene && nodeId ? scene.nodes[nodeId] : null;

  function openScene(sc) {
    setActiveSceneId(sc.id);
    setNodeId(sc.startNode);
    setPlayerBubble(null);
    setWrongReaction(null);
    setDisabledWrong([]);
    setHistory([]);
    setScore({ right: 0, mistakes: 0 });
    setDrawer(null);
  }

  function restartScene() {
    if (!scene) return;
    openScene(scene);
  }

  useEffect(() => {
    if (!autoAudio) return;
    if (playerBubble) {
      speakChinese(playerBubble.hanzi, 0.9);
    } else if (wrongReaction) {
      speakChinese(wrongReaction.hanzi, 0.9);
    } else if (currentNode) {
      speakChinese(currentNode.hanzi, 0.9);
    }
  }, [nodeId, playerBubble, wrongReaction, autoAudio]);

  function handleChoiceClick(choice, idx) {
    if (choice.wrongReply) {
      setWrongReaction(choice.wrongReply);
      setDisabledWrong((prev) => [...prev, idx]);
      setScore((s) => ({ ...s, mistakes: s.mistakes + 1 }));
      speakChinese(choice.wrongReply.hanzi, 0.9);
      return;
    }

    // Valid choice: log current NPC line and show player's spoken line with left tail
    setWrongReaction(null);
    setDisabledWrong([]);
    setScore((s) => ({ ...s, right: s.right + 1 }));
    setHistory((prev) => [
      ...prev,
      {
        role: 'npc',
        speaker: currentNode.speakerLabel,
        hanzi: currentNode.hanzi,
        pinyin: currentNode.pinyin,
        translation: currentNode.translation
      },
      {
        role: 'user',
        speaker: scene.playerName || 'Вы (你)',
        hanzi: choice.hanzi,
        pinyin: choice.pinyin,
        translation: choice.translation
      }
    ]);
    speakChinese(choice.hanzi, 0.9);
    setPlayerBubble({
      hanzi: choice.hanzi,
      pinyin: choice.pinyin,
      translation: choice.translation,
      next: choice.next
    });
  }

  function advanceFromPlayerBubble() {
    if (!playerBubble) return;
    const nextId = playerBubble.next;
    setPlayerBubble(null);
    setNodeId(nextId);
  }

  function handleCustomImageUpload(sceneId, e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomImages((prev) => ({ ...prev, [sceneId]: url }));
    setBrokenImages((prev) => ({ ...prev, [sceneId]: false }));
  }

  // 1. Episode / Scene Gallery Screen
  if (!scene || !currentNode) {
    return (
      <div className="page-stack">
        <section className="card compact-card">
          <h2>Интерактивные диалоги</h2>
          <p className="muted-sm">
            Выберите историю: слушайте реплики собеседника, отвечайте на китайском и следите за живой реакцией персонажей.
          </p>
        </section>

        <div className="vn-gallery-grid">
          {scenes.map((sc) => {
            const imgSrc = customImages[sc.id] || sc.image;
            const isBroken = brokenImages[sc.id];
            return (
              <div key={sc.id} className="vn-poster-card" onClick={() => openScene(sc)}>
                <div
                  className="vn-poster-cover"
                  style={{ background: sc.fallbackGradient }}
                >
                  {!isBroken && (
                    <img
                      src={imgSrc}
                      alt={sc.title}
                      onError={() => setBrokenImages((p) => ({ ...p, [sc.id]: true }))}
                    />
                  )}
                  <div className="vn-poster-overlay">
                    <span className="vn-poster-badge">{sc.emoji} {sc.vocab.length} слов</span>
                    <h3>{sc.title}</h3>
                    <p>{sc.subtitle}</p>
                    <span className="vn-play-pill">Начать диалог →</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 2. Active Visual Novel Stage (Romance Club style)
  const imgSrc = customImages[scene.id] || scene.image;
  const isImgBroken = brokenImages[scene.id];

  const activeSpeaker = playerBubble ? 'user' : 'npc';
  const activeSpeakerLabel = playerBubble
    ? (scene.playerName || 'Вы (你)')
    : currentNode.speakerLabel;
  const activeBubble = playerBubble || wrongReaction || currentNode;

  return (
    <div className="vn-wrapper">
      <div
        className={`vn-stage speak-${activeSpeaker}`}
        style={{ background: scene.fallbackGradient }}
      >
        {/* Full-bleed Illustrated Scene Background */}
        {!isImgBroken ? (
          <img
            src={imgSrc}
            alt={scene.title}
            className="vn-bg-img"
            onError={() => setBrokenImages((p) => ({ ...p, [scene.id]: true }))}
          />
        ) : (
          <div className="vn-fallback-stage">
            <div className="vn-fallback-avatars">
              <div className={`vn-fb-char ${activeSpeaker === 'user' ? 'speaking' : ''}`}>
                <span>👩</span>
                <small>{scene.playerName}</small>
              </div>
              <div className={`vn-fb-char ${activeSpeaker === 'npc' ? 'speaking' : ''}`}>
                <span>{scene.emoji}</span>
                <small>{scene.npcName}</small>
              </div>
            </div>
            <label className="vn-upload-hint">
              <ImagePlus size={15} /> Выбрать фон сцены (или добавьте {scene.image})
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => handleCustomImageUpload(scene.id, e)}
              />
            </label>
          </div>
        )}

        {/* Dynamic speaker spotlight gradient */}
        <div className={`vn-spotlight ${activeSpeaker}`} />

        {/* Top HUD Bar */}
        <div className="vn-hud-top">
          <div className="vn-hud-group">
            <button className="vn-hud-btn" onClick={() => setActiveSceneId(null)} title="К списку диалогов">
              <ArrowLeft size={18} />
            </button>
            <button
              className={`vn-hud-btn ${drawer === 'vocab' ? 'active' : ''}`}
              onClick={() => setDrawer(drawer === 'vocab' ? null : 'vocab')}
              title="Слова сцены"
            >
              <BookOpen size={17} />
              <span className="hud-txt">Слова</span>
            </button>
            <button
              className={`vn-hud-btn ${drawer === 'history' ? 'active' : ''}`}
              onClick={() => setDrawer(drawer === 'history' ? null : 'history')}
              title="История реплик"
            >
              <History size={17} />
            </button>
          </div>

          <div className="vn-hud-group">
            <button
              className={`vn-hud-btn ${showPinyin ? 'active' : ''}`}
              onClick={() => setShowPinyin((v) => !v)}
              title="Показать/скрыть пиньинь"
            >
              Пин.
            </button>
            <button
              className={`vn-hud-btn ${showTrans ? 'active' : ''}`}
              onClick={() => setShowTrans((v) => !v)}
              title="Показать/скрыть перевод"
            >
              Рус.
            </button>
            <button
              className={`vn-hud-btn ${autoAudio ? 'active' : ''}`}
              onClick={() => setAutoAudio((v) => !v)}
              title="Автоозвучка реплик"
            >
              <Volume2 size={16} />
            </button>
            <button className="vn-hud-btn" onClick={restartScene} title="Начать заново">
              <RotateCcw size={16} />
            </button>
          </div>
        </div>

        {/* Bottom Visual Novel Dialogue & Choice Overlay */}
        <div className="vn-bottom-layer">
          {/* Speech Bubble with floating nameplate & directional tail */}
          <div className={`vn-dialogue-box tail-${activeSpeaker} ${wrongReaction ? 'is-reaction' : ''}`}>
            <div className="vn-nameplate-row">
              <span className={`vn-nameplate ${activeSpeaker}`}>
                {activeSpeakerLabel}
              </span>
              <div className="vn-audio-mini">
                <button
                  type="button"
                  onClick={() => speakChinese(activeBubble.hanzi, 0.9)}
                  title="Озвучить"
                >
                  <Volume2 size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => speakChinese(activeBubble.hanzi, 0.55)}
                  title="Медленно"
                >
                  🐢
                </button>
              </div>
            </div>

            <div className="vn-bubble-hanzi">{activeBubble.hanzi}</div>
            {showPinyin && <div className="vn-bubble-pinyin">{activeBubble.pinyin}</div>}
            {showTrans && <div className="vn-bubble-trans">{activeBubble.translation}</div>}
          </div>

          {/* Choice Stack OR Continue / End Controls */}
          {playerBubble ? (
            <div className="vn-choices-stack">
              <button className="vn-choice-pill vn-continue-pill" onClick={advanceFromPlayerBubble}>
                Продолжить диалог →
              </button>
            </div>
          ) : currentNode.isEnd ? (
            <div className="vn-end-card">
              <div className="vn-end-title">
                <Sparkles size={18} /> Диалог пройден! (Верных реплик: {score.right}, ошибок: {score.mistakes})
              </div>
              <div className="vn-end-actions">
                <button className="vn-choice-pill" onClick={restartScene}>
                  Пройти ещё раз (другим маршрутом)
                </button>
                <button className="vn-choice-pill secondary" onClick={() => setActiveSceneId(null)}>
                  Выбрать другую историю
                </button>
              </div>
            </div>
          ) : (
            <div className="vn-choices-stack">
              {(currentNode.choices || []).map((ch, idx) => {
                const isUsedWrong = disabledWrong.includes(idx);
                return (
                  <button
                    key={idx}
                    disabled={isUsedWrong}
                    className={`vn-choice-pill ${isUsedWrong ? 'used-wrong' : ''}`}
                    onClick={() => handleChoiceClick(ch, idx)}
                  >
                    <span className="vn-choice-hz">{ch.hanzi}</span>
                    {showPinyin && <span className="vn-choice-py">{ch.pinyin}</span>}
                    {showTrans && <span className="vn-choice-tr">{ch.translation}</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Overlay Drawer: Scene Vocab or Dialogue History */}
        {drawer && (
          <div className="vn-drawer-backdrop" onClick={() => setDrawer(null)}>
            <div className="vn-drawer" onClick={(e) => e.stopPropagation()}>
              <div className="vn-drawer-head">
                <strong>{drawer === 'vocab' ? `Словарь: ${scene.title}` : 'История диалога'}</strong>
                <button className="btn btn-ghost btn-sm" onClick={() => setDrawer(null)}>
                  <X size={18} />
                </button>
              </div>

              {drawer === 'vocab' ? (
                <div className="scene-vocab-grid">
                  {scene.vocab.map((v, idx) => (
                    <button key={idx} className="scene-vocab-tile" onClick={() => speakChinese(v.hanzi)}>
                      <span className="sv-emoji">{v.emoji}</span>
                      <strong className="sv-hz">{v.hanzi}</strong>
                      <span className="sv-py">{v.pinyin}</span>
                      <span className="sv-tr">{v.translation}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="chat-log">
                  {history.length === 0 ? (
                    <p className="muted-sm">История пока пуста — выберите первую реплику.</p>
                  ) : (
                    history.map((turn, i) => (
                      <div key={i} className={`chat-bubble ${turn.role}`}>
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
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
