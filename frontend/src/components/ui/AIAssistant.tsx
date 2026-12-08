import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, Send, Bot, User as UserIcon, BrainCircuit, Database, AlertCircle, Zap } from 'lucide-react';
import { cn } from '../../utils';
import api from '../../services/api';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_COMMANDS = [
  { label: 'Suggest a model', icon: BrainCircuit, prompt: 'What model should I use for my classification dataset?' },
  { label: 'Clean my data', icon: Database, prompt: 'How do I handle missing values in my dataset?' },
  { label: 'Improve accuracy', icon: Zap, prompt: 'How can I improve my model accuracy?' },
  { label: 'Explain an error', icon: AlertCircle, prompt: 'I got an error during training. Can you help?' },
];

export function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: 'init', role: 'assistant', text: 'Hi! I am your ML assistant. I can help with model selection, data preprocessing, debugging, and more. How can I help you today?' },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, typing]);

  const send = async (text: string) => {
    if (!text.trim()) return;
    const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', text };
    setMessages((p) => [...p, userMsg]);
    setInput('');
    setTyping(true);

    try {
      const res = await api.post('/assistant/ask', { message: text });
      const responseText =
        res.data?.response ||
        res.data?.message ||
        res.data?.text ||
        (typeof res.data === 'string' ? res.data : null) ||
        'I am sorry, I could not generate a response right now.';
      const aiMsg: Message = { id: `a-${Date.now()}`, role: 'assistant', text: responseText };
      setMessages((p) => [...p, aiMsg]);
    } catch (err: any) {
      console.error('AI Assistant error:', err);
      const serverErr = err?.response?.data?.error || err?.response?.data?.message || err?.message;
      const fallbackText = serverErr
        ? `Error: ${serverErr}`
        : 'I am sorry, I am having trouble connecting to my brain right now. Please verify backend & Python service deployment.';
      const errorMsg: Message = { id: `e-${Date.now()}`, role: 'assistant', text: fallbackText };
      setMessages((p) => [...p, errorMsg]);
    } finally {
      setTyping(false);
    }
  };

  return (
    <>
      {/* Floating button */}
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setOpen(true)}
            className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-2xl gradient-bg shadow-glow flex items-center justify-center text-white"
            aria-label="AI Assistant"
          >
            <Sparkles className="h-6 w-6" />
            <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-success-500 ring-2 ring-white dark:ring-ink-900 animate-pulse" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat window */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-6 right-6 z-50 w-[calc(100vw-3rem)] sm:w-96 h-[32rem] max-h-[80vh] rounded-2xl bg-white dark:bg-ink-900 shadow-2xl border border-ink-200 dark:border-ink-800 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="gradient-bg p-4 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-sm">ML Assistant</p>
                  <p className="text-xs text-white/70 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-success-400 animate-pulse" /> Online
                  </p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 hover:bg-white/20 transition">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => (
                <div key={m.id} className={cn('flex gap-2.5', m.role === 'user' && 'flex-row-reverse')}>
                  <div className={cn(
                    'h-7 w-7 rounded-lg flex items-center justify-center shrink-0',
                    m.role === 'assistant' ? 'bg-primary-100 dark:bg-primary-500/20 text-primary-600' : 'bg-ink-100 dark:bg-ink-800 text-ink-500',
                  )}>
                    {m.role === 'assistant' ? <Bot className="h-4 w-4" /> : <UserIcon className="h-4 w-4" />}
                  </div>
                  <div className={cn(
                    'max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm',
                    m.role === 'assistant'
                      ? 'bg-ink-50 dark:bg-ink-800/60 text-ink-700 dark:text-ink-200 rounded-tl-sm'
                      : 'bg-primary-600 text-white rounded-tr-sm',
                  )}>
                    {m.text}
                  </div>
                </div>
              ))}
              {typing && (
                <div className="flex gap-2.5">
                  <div className="h-7 w-7 rounded-lg bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center shrink-0">
                    <Bot className="h-4 w-4 text-primary-600" />
                  </div>
                  <div className="bg-ink-50 dark:bg-ink-800/60 rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <motion.span
                        key={i}
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                        className="h-1.5 w-1.5 rounded-full bg-ink-400"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Quick commands */}
            {messages.length <= 1 && (
              <div className="px-4 pb-2 grid grid-cols-2 gap-2 shrink-0">
                {QUICK_COMMANDS.map((cmd) => (
                  <button
                    key={cmd.label}
                    onClick={() => send(cmd.prompt)}
                    className="flex items-center gap-2 rounded-xl border border-ink-200 dark:border-ink-700 px-3 py-2 text-xs font-medium text-ink-600 dark:text-ink-300 hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-500/10 transition"
                  >
                    <cmd.icon className="h-3.5 w-3.5 text-primary-500" />
                    {cmd.label}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="p-3 border-t border-ink-100 dark:border-ink-800 shrink-0">
              <div className="flex items-center gap-2 rounded-xl border border-ink-200 dark:border-ink-700 bg-ink-50 dark:bg-ink-800/60 px-3 py-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && send(input)}
                  placeholder="Ask anything…"
                  className="flex-1 bg-transparent text-sm text-ink-900 dark:text-ink-50 placeholder:text-ink-400 focus:outline-none"
                />
                <button
                  onClick={() => send(input)}
                  disabled={!input.trim()}
                  className="rounded-lg p-1.5 text-primary-600 hover:bg-primary-100 dark:hover:bg-primary-500/20 disabled:opacity-30 transition"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
