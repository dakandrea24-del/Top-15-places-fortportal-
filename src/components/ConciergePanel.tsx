import React, { useState } from 'react';
import { ExternalLink, Loader2, MapPin, Send, Sparkles, X } from 'lucide-react';
import { ConciergeMessage, PlaceItem } from '../types';
import { VoiceSearchButton } from './VoiceSearchButton';

interface ConciergePanelProps {
  open: boolean;
  onClose: () => void;
  places: PlaceItem[];
}

const SUGGESTED_PROMPTS = [
  'Best places for a 35k UGX Christmas roast lunch in Fort Portal?',
  'Cozy mountain lodges with fireplace views near Crater Lakes or Kibale',
  'Where can I book festive holiday braids and dinner nearby?',
  'Plan a 1-day Fort Portal Christmas Eve itinerary for a family of 4',
];

export const ConciergePanel: React.FC<ConciergePanelProps> = ({ open, onClose, places }) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ConciergeMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Ask by typing or using your microphone for Fort Portal Christmas 2026 recommendations—mountain lodges, 35k UGX festive meals, salons, or December day trips grounded with Google Maps.',
    },
  ]);

  if (!open) return null;

  const sendQuery = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: ConciergeMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const knownPlacesSummary = places
      .slice(0, 15)
      .map((p) => `${p.name} (${p.category}, ${p.address}, Rating: ${p.rating ?? 'N/A'})`)
      .join('\n');

    try {
      const response = await fetch('/api/gemini/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: trimmed,
          knownPlacesSummary,
        }),
      });

      const payload = (await response.json()) as {
        answer?: string;
        mapLinks?: Array<{ title: string; uri: string; reviewSnippets: string[] }>;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || 'Could not reach the Festive Concierge.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: payload.answer || 'Here are verified options around Fort Portal City.',
          mapLinks: payload.mapLinks ?? [],
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch recommendations.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="concierge-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-[#F8F7F3] dark:bg-[#0b1410] text-[#112219] dark:text-emerald-50 border-l border-emerald-950/15 dark:border-emerald-100/15 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-emerald-950/10 dark:border-emerald-100/10 bg-[#123524] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[#E4B65B]" />
            <div>
              <h2 id="concierge-title" className="font-display text-lg font-semibold">
                Fort Portal Festive Concierge
              </h2>
              <p className="text-xs text-emerald-100/80">
                Grounded with Google Maps · Voice-enabled
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Festive Concierge"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10 text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.length <= 1 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-950/55 dark:text-emerald-100/55">
                Quick Festive Questions
              </p>
              <div className="grid grid-cols-1 gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendQuery(prompt)}
                    className="rounded-lg border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] px-3.5 py-2.5 text-left text-xs font-medium text-[#112219] dark:text-emerald-50 transition-colors hover:border-[#C8922B] cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-xl p-4 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'ml-8 bg-[#123524] text-white'
                  : 'mr-4 border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] text-[#112219] dark:text-emerald-50'
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.content}</div>

              {msg.mapLinks && msg.mapLinks.length > 0 && (
                <div className="mt-3.5 border-t border-emerald-950/10 dark:border-emerald-100/10 pt-3 space-y-2">
                  <p className="text-xs font-semibold text-[#A16D10] dark:text-[#E4B65B]">
                    Verified Google Maps Locations
                  </p>
                  <div className="space-y-2">
                    {msg.mapLinks.map((link, i) => (
                      <div
                        key={`${link.uri}-${i}`}
                        className="rounded-lg bg-[#F8F7F3] dark:bg-[#0b1410] p-2.5 text-xs"
                      >
                        <a
                          href={link.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-[#15803D] dark:text-[#E4B65B] hover:underline"
                        >
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span>{link.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                        {link.reviewSnippets.length > 0 && (
                          <p className="mt-1 text-[11px] text-emerald-950/70 dark:text-emerald-100/70 italic">
                            “{link.reviewSnippets[0]}”
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="mr-4 flex items-center gap-2 rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4 text-xs font-medium text-emerald-950/75 dark:text-emerald-100/75">
              <Loader2 className="h-4 w-4 animate-spin text-[#15803D] dark:text-[#E4B65B]" />
              <span>Finding verified Fort Portal places...</span>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-lg bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-700 dark:text-rose-200">
              {error}
            </p>
          )}
        </div>

        {/* Input Footer with Voice Transcription */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendQuery(input);
          }}
          className="border-t border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4"
        >
          <div className="flex items-center gap-2">
            <VoiceSearchButton
              size="sm"
              onTranscript={(text) => {
                setInput(text);
                void sendQuery(text);
              }}
              onError={(msg) => setError(msg)}
            />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about lodges, 35k meals, or plans..."
              aria-label="Ask Fort Portal Festive Concierge"
              className="flex-1 rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm text-[#112219] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C8922B]"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send question"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#15803D] text-white transition-colors hover:bg-[#166534] disabled:opacity-45 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
