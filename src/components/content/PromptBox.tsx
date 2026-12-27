'use client';
// "Asking the right questions is the job": a prompt-composer graphic that types out the questions a good brief
// answers for a role. Works without JavaScript (all questions are in the HTML), animates when visible, and the
// whole brief can be copied as a starting point.
import { useEffect, useRef, useState } from 'react';

export function PromptBox({ role, context, questions, title, compact }: { role: string; context?: string; questions: string[]; title?: string; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(questions.length); // SSR: everything visible
  const [typed, setTyped] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || started.current) return;
        started.current = true;
        io.disconnect();
        let i = 0;
        let c = 0;
        setShown(0);
        setTyped('');
        const tick = () => {
          if (i >= questions.length) {
            setTyped(null);
            setShown(questions.length);
            return;
          }
          const q = questions[i];
          c += Math.max(2, Math.round(q.length / 28));
          if (c >= q.length) {
            i += 1;
            c = 0;
            setShown(i);
            setTyped('');
            timer = window.setTimeout(tick, 220);
          } else {
            setTyped(q.slice(0, c));
            timer = window.setTimeout(tick, 18);
          }
        };
        let timer = window.setTimeout(tick, 250);
        cleanup = () => window.clearTimeout(timer);
      },
      { threshold: 0.35 },
    );
    let cleanup = () => {};
    io.observe(el);
    return () => {
      io.disconnect();
      cleanup();
    };
  }, [questions]);

  const brief = `Role: ${role}\n${context ? `Context: ${context}\n` : ''}\nPlease answer these before we start:\n${questions.map((q, i) => `${i + 1}. ${q}`).join('\n')}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(brief);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the text is still selectable */
    }
  };

  return (
    <figure className={`pbx${compact ? ' pbx-compact' : ''}`} ref={ref} aria-label={`The right questions for a ${role} brief`}>
      <div className="pbx-bar">
        <span className="pbx-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="pbx-title">{title ?? `Brief · ${role}`}</span>
        <button type="button" className="pbx-copy" onClick={copy}>
          {copied ? 'Copied' : 'Copy brief'}
        </button>
      </div>
      <div className="pbx-body">
        <p className="pbx-role">
          <span className="pbx-tag">Role</span> {role}
        </p>
        {context ? (
          <p className="pbx-ctx">
            <span className="pbx-tag">Context</span> {context}
          </p>
        ) : null}
        <ol className="pbx-qs">
          {questions.map((q, i) => (
            <li key={q} className={i < shown ? 'on' : i === shown && typed !== null ? 'typing' : 'off'}>
              <span className="pbx-n">{i + 1}</span>
              <span className="pbx-q">
                {i < shown ? q : i === shown && typed !== null ? (
                  <>
                    {typed}
                    <span className="pbx-caret" aria-hidden="true" />
                  </>
                ) : (
                  <span className="pbx-ghost">{q}</span>
                )}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="pbx-foot">
        <span className="pbx-spark" aria-hidden="true">
          ✦
        </span>
        Asking the right questions is the brief. Answer these and the right professional can start the same day.
      </figcaption>
    </figure>
  );
}
