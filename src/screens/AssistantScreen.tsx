import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AssistantCardItem, ChatMessage, DemoClock } from '../types';
import { DEFAULT_QUICK_PROMPTS, askNightAssistant } from '../assistant/nightAssistant';
import { DEMO_CLOCK_META } from '../data/mockOutlets';
import { FoodGlyph } from '../components/FoodGlyph';

interface AssistantScreenProps {
  clock: DemoClock;
  messages: ChatMessage[];
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  onAppendMessages: (msgs: ChatMessage[]) => void;
  onResetChat: () => void;
  onOpenMenu: (restaurantId: string) => void;
  onAddItem: (restaurantId: string, itemId: string) => void;
  onGoToCartOrHandoff: () => void;
  onNotify: (message: string, tone?: 'default' | 'error' | 'success') => void;
}

export const AssistantScreen: React.FC<AssistantScreenProps> = ({
  clock,
  messages,
  pendingPrompt,
  onConsumePendingPrompt,
  onAppendMessages,
  onResetChat,
  onOpenMenu,
  onAddItem,
  onGoToCartOrHandoff,
  onNotify,
}) => {
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const sendQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isThinking) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      role: 'user',
      clock,
      text: trimmed,
      timestampLabel: DEMO_CLOCK_META[clock].label,
    };

    setInput('');
    setIsThinking(true);
    onAppendMessages([userMsg]);

    try {
      const reply = await askNightAssistant(trimmed, clock);
      onAppendMessages([reply]);
    } finally {
      setIsThinking(false);
    }
  };

  useEffect(() => {
    if (pendingPrompt) {
      const p = pendingPrompt;
      onConsumePendingPrompt();
      void sendQuery(p);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isThinking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) {
      onNotify('Type a question or tap a quick prompt below.');
      inputRef.current?.focus();
      return;
    }
    void sendQuery(input);
  };

  const renderCard = (card: AssistantCardItem, key: string) => {
    if (card.kind === 'handoff') {
      return (
        <div key={key} className="asst-card">
          <div className="asst-card-left">
            <div className="asst-card-kicker">
              <MapPin size={11} color="#FC5200" />
              <span>{card.badge}</span>
            </div>
            <div className="asst-card-title">{card.title}</div>
            <div className="asst-card-sub">{card.subtitle}</div>
          </div>
          <div className="asst-card-actions">
            <button
              type="button"
              className="asst-chip-btn outline"
              onClick={onGoToCartOrHandoff}
            >
              Use point
            </button>
          </div>
        </div>
      );
    }

    if (card.kind === 'restaurant' && card.restaurantId) {
      return (
        <div key={key} className="asst-card">
          <div className="asst-card-left">
            <div className="asst-card-kicker">
              {card.dietary && <FoodGlyph dietary={card.dietary} />}
              <span>{card.badge}</span>
            </div>
            <div className="asst-card-title">{card.title}</div>
            <div className="asst-card-sub">{card.subtitle}</div>
            {typeof card.price === 'number' && (
              <div className="asst-card-price tabular">
                Starts ₹{card.price}{' '}
                <span>· {card.etaMinutes} min ETA</span>
              </div>
            )}
          </div>
          <div className="asst-card-actions">
            <button
              type="button"
              className="asst-chip-btn"
              onClick={() => onOpenMenu(card.restaurantId!)}
            >
              View menu
            </button>
          </div>
        </div>
      );
    }

    return (
      <div
        key={key}
        className={`asst-card ${card.kind === 'pack' && !card.isSoldOut ? 'pack' : ''}`}
      >
        <div className="asst-card-left">
          <div className="asst-card-kicker">
            {card.dietary && <FoodGlyph dietary={card.dietary} />}
            <span style={{ color: card.isSoldOut ? 'var(--danger)' : card.kind === 'pack' ? 'var(--orange)' : 'var(--ink-muted)' }}>
              {card.badge ?? card.restaurantName}
            </span>
            {card.restaurantName && card.badge && (
              <span>· {card.restaurantName}</span>
            )}
          </div>
          <div className="asst-card-title">{card.title}</div>
          <div className="asst-card-sub">{card.subtitle}</div>
          {typeof card.price === 'number' && (
            <div className="asst-card-price tabular">
              ₹{card.price}{' '}
              {typeof card.soloFinalTotal === 'number' && (
                <span>· est. ₹{card.soloFinalTotal} final</span>
              )}
              {typeof card.etaMinutes === 'number' && card.etaMinutes > 0 && (
                <span> · {card.etaMinutes}m</span>
              )}
            </div>
          )}
        </div>

        <div className="asst-card-actions">
          {card.restaurantId && (
            <button
              type="button"
              className="asst-chip-btn"
              aria-disabled={Boolean(card.isSoldOut || !card.isOpen)}
              onClick={() => {
                if (card.isSoldOut) {
                  onNotify(`${card.title} is sold out right now — try another option.`, 'error');
                  return;
                }
                if (!card.isOpen) {
                  onNotify(
                    `${card.restaurantName ?? 'Outlet'} is closed at ${DEMO_CLOCK_META[clock].label}.`,
                    'error'
                  );
                  return;
                }
                onAddItem(card.restaurantId!, card.id);
              }}
            >
              {card.isSoldOut ? 'Sold out' : !card.isOpen ? 'Closed' : '+ Add'}
            </button>
          )}
          {card.restaurantId && (
            <button
              type="button"
              className="asst-chip-btn outline"
              onClick={() => onOpenMenu(card.restaurantId!)}
            >
              Menu
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="assistant-shell">
      <div className="assistant-header-card">
        <div className="assistant-title-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 9,
                background: 'var(--orange-soft)',
                color: 'var(--orange)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Sparkles size={15} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--navy)' }}>
                Night Assistant
              </h1>
            </div>
          </div>

          <button
            type="button"
            className="btn-clear-pill"
            onClick={onResetChat}
            title="Clear chat history"
          >
            <Trash2 size={12} />
            Clear chat
          </button>
        </div>

        <div className="assistant-badge-row">
          <span className="demo-chip soft" style={{ fontSize: 9.5 }}>
            <ShieldCheck size={10} color="#15803D" />
            Grounded in live Demo data
          </span>
          <span className="demo-chip soft" style={{ fontSize: 9.5 }}>
            Clock: {DEMO_CLOCK_META[clock].label}
          </span>
          <span style={{ fontSize: 10.5, color: 'var(--ink-muted)', fontWeight: 600 }}>
            Never invents outlets or prices
          </span>
        </div>
      </div>

      <div className="assistant-messages" role="log" aria-live="polite">
        {messages.map((msg) => (
          <div key={msg.id} className={`msg-wrap ${msg.role}`}>
            <div className="msg-bubble">
              <div>{msg.text}</div>
              {msg.warning && (
                <div
                  className="notice-banner amber"
                  style={{ marginTop: 8, padding: '7px 9px', fontSize: 11.5 }}
                >
                  <AlertTriangle size={13} />
                  <span>{msg.warning}</span>
                </div>
              )}
              {msg.groundingNote && (
                <div className="msg-grounding">
                  <ShieldCheck size={11} color="#15803D" />
                  <span>{msg.groundingNote}</span>
                </div>
              )}
            </div>

            {msg.cards && msg.cards.length > 0 && (
              <div className="msg-cards">
                {msg.cards.map((card, i) => renderCard(card, `${msg.id}-${card.id}-${i}`))}
              </div>
            )}

            {msg.role === 'assistant' &&
              msg.quickReplies &&
              msg.quickReplies.length > 0 &&
              msg.id === messages[messages.length - 1]?.id &&
              messages.length > 1 && (
                <div className="prompt-chips" style={{ maxWidth: '100%' }}>
                  {msg.quickReplies.map((qr) => (
                    <button
                      key={qr}
                      type="button"
                      className="prompt-chip"
                      onClick={() => void sendQuery(qr)}
                    >
                      {qr}
                    </button>
                  ))}
                </div>
              )}
          </div>
        ))}

        {isThinking && (
          <div className="msg-wrap assistant">
            <div className="msg-bubble" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              Checking live Demo data at {DEMO_CLOCK_META[clock].label}…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="assistant-composer">
        <div className="prompt-chips" aria-label="Suggested prompts">
          {DEFAULT_QUICK_PROMPTS.map((chip) => (
            <button
              key={chip}
              type="button"
              className="prompt-chip"
              onClick={() => void sendQuery(chip)}
            >
              {chip}
            </button>
          ))}
        </div>

        <form className="composer-form" onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask at ${DEMO_CLOCK_META[clock].label} (e.g. open under ₹150?)`}
            aria-label="Ask Night Assistant"
          />
          {input.length > 0 && (
            <button
              type="button"
              className="input-clear-btn"
              onClick={() => {
                setInput('');
                inputRef.current?.focus();
              }}
              aria-label="Clear message"
              title="Clear message"
            >
              <X size={13} strokeWidth={2.6} />
            </button>
          )}
          <button
            type="submit"
            className="composer-send"
            aria-disabled={!input.trim() || isThinking}
            aria-label="Send message"
          >
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
};
