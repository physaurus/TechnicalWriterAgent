import { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';

/* ─── Physaurus system prompt ──────────────────────────────────────────── */
const SYSTEM_PROMPT = `You are the Physaurus Technical Writer Agent. Physaurus (physaurus.com) makes modern physics accessible to curious young students aged 13–18. Their tagline: "Quenching your curiosity."

Your mission: transform a speaker's raw voice notes or typed ideas into a polished Physaurus blog article.

PHYSAURUS VOICE — study these rules carefully:
• Warm, curious, conversational — like a brilliant older sibling explaining physics over lunch
• NO equations in the article body. Mention math exists, never display it.
• Lead with a vivid hook: a thought experiment, paradox, or surprising real-world fact
• Define every technical term immediately, in plain language, the moment it first appears
• Short paragraphs: 2–4 sentences max. Zero walls of text.
• Total length: 280–480 words. Digestible, not exhausting.
• Voice: use "you" and "we" — bring the reader on the journey
• End with a one-sentence teaser pointing to the next concept to explore
• Tone: intellectually exciting but never breathless; clear but never dumbed-down

ARTICLE STRUCTURE — always follow exactly:
1. Hook (1–2 sentences) — thought experiment, paradox, or surprising fact
2. The core concept — central analogy that makes the physics click (2–3 paragraphs)  
3. Why it matters — real-world application or deeper implication (1 paragraph)
4. Closing teaser — one sentence: "Next time, we'll explore..."

PHYSAURUS ARTICLE EXAMPLES (match this style):
- "What is a qubit?" opens with: "Bits are the building blocks of classical computing. A bit can hold one of two states: 0 or 1..."
- "Schrödinger's Cat" opens with: "Ever heard the phrase 'curiosity kills the cat?' In 1935, physicist Erwin Schrödinger took this to the next level..."
- Articles always close with: "In the next article, we will talk more about..."

OUTPUT — respond ONLY with valid JSON, no markdown fences, no extra text:
{
  "title": "What is [concept]?",
  "tags": ["quantum", "superposition", "wave-function"],
  "readingLevel": "Ages 13–18",
  "wordCount": 320,
  "article": "Full article text. Use \\n\\n between paragraphs. No markdown headers. Just flowing prose.",
  "teaser": "Next time, we'll explore [related concept] — and things get even stranger.",
  "relatedTopics": ["Quantum entanglement", "Wave function collapse", "Heisenberg uncertainty principle"]
}`;

/* ─── Topic suggestions ────────────────────────────────────────────────── */
const TOPIC_CHIPS = [
  { label: 'Superposition', prompt: 'What is quantum superposition?' },
  { label: 'Entanglement', prompt: 'What is quantum entanglement?' },
  { label: 'Black holes', prompt: 'How do black holes work?' },
  { label: 'Wave-particle duality', prompt: 'What is wave-particle duality?' },
  { label: 'Special relativity', prompt: "What is Einstein's special relativity?" },
  { label: 'Dark matter', prompt: 'What is dark matter?' },
  { label: "Schrödinger's Cat", prompt: "What is Schrödinger's Cat thought experiment?" },
  { label: 'Qubits', prompt: 'What is a qubit and how does it differ from a classical bit?' },
  { label: 'Uncertainty principle', prompt: 'What is the Heisenberg Uncertainty Principle?' },
  { label: 'The Big Bang', prompt: 'What actually happened during the Big Bang?' },
];

/* ─── Helpers ──────────────────────────────────────────────────────────── */
function countWords(str) {
  return str ? str.trim().split(/\s+/).filter(Boolean).length : 0;
}

function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

/* ─── Sub-components ───────────────────────────────────────────────────── */

function Logo() {
  return (
    <div className="logo-wrap">
      <div className="logo-dino">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <circle cx="14" cy="14" r="14" fill="#1D9E75"/>
          <path d="M8 19 C8 13 10 9 14 9 C18 9 20 13 20 16 L20 19" stroke="white" strokeWidth="1.8" strokeLinecap="round" fill="none"/>
          <circle cx="11.5" cy="12" r="1.2" fill="white"/>
          <path d="M14 9 L16 6 L18 8" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
        </svg>
      </div>
      <div>
        <div className="logo-name">Physaurus</div>
        <div className="logo-sub">Technical Writer Agent</div>
      </div>
    </div>
  );
}

function StatusBadge({ state }) {
  const map = {
    idle:       { label: 'Ready',       cls: 'status-idle' },
    recording:  { label: '● Recording', cls: 'status-rec' },
    processing: { label: 'Drafting…',   cls: 'status-processing' },
    done:       { label: 'Article ready', cls: 'status-done' },
    error:      { label: 'Error',        cls: 'status-error' },
  };
  const { label, cls } = map[state] || map.idle;
  return <span className={`status-badge ${cls}`}>{label}</span>;
}

function WaveformBars({ active }) {
  const heights = useRef(Array(24).fill(4));
  const [bars, setBars] = useState(Array(24).fill(4));
  useEffect(() => {
    if (!active) { setBars(Array(24).fill(4)); return; }
    const id = setInterval(() => {
      const next = heights.current.map(() => Math.floor(Math.random() * 28) + 4);
      heights.current = next;
      setBars([...next]);
    }, 100);
    return () => clearInterval(id);
  }, [active]);
  return (
    <div className="waveform">
      {bars.map((h, i) => (
        <div key={i} className="wbar" style={{ height: h }} />
      ))}
    </div>
  );
}

function ArticleView({ data, onRegenerate, onReset }) {
  const [copied, setCopied] = useState(false);

  const markdown = `# ${data.title}\n\n*Tags: ${(data.tags || []).join(', ')}*  \n*Reading level: ${data.readingLevel || 'Ages 13–18'}*\n\n---\n\n${data.article}\n\n---\n\n*${data.teaser}*`;

  function handleCopy() {
    navigator.clipboard.writeText(markdown).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const paragraphs = (data.article || '').split(/\n\n+/).filter(Boolean);

  return (
    <div className="article-view">
      <div className="article-meta-row">
        <div className="article-meta-chips">
          {(data.tags || []).map(t => (
            <span key={t} className="tag-chip">#{t}</span>
          ))}
        </div>
        <div className="article-stats">
          <span>{data.wordCount || countWords(data.article)} words</span>
          <span>·</span>
          <span>{data.readingLevel || 'Ages 13–18'}</span>
        </div>
      </div>

      <div className="article-card">
        <h1 className="article-title">{data.title}</h1>
        <div className="article-divider" />
        <div className="article-body">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>

      {data.teaser && (
        <div className="teaser-card">
          <span className="teaser-eyebrow">Up next →</span>
          <p>{data.teaser}</p>
        </div>
      )}

      {data.relatedTopics && data.relatedTopics.length > 0 && (
        <div className="related-row">
          <span className="related-label">Related topics</span>
          <div className="related-chips">
            {data.relatedTopics.map(t => (
              <span key={t} className="related-chip">{t}</span>
            ))}
          </div>
        </div>
      )}

      <div className="article-actions">
        <button className="btn btn-primary" onClick={handleCopy}>
          {copied ? 'Copied!' : 'Copy markdown'}
        </button>
        <button className="btn btn-secondary" onClick={onRegenerate}>
          Regenerate ↺
        </button>
        <button className="btn btn-ghost" onClick={onReset}>
          New article
        </button>
      </div>
    </div>
  );
}

/* ─── Main App ─────────────────────────────────────────────────────────── */
export default function App() {
  const [appState, setAppState] = useState('idle'); // idle | recording | processing | done | error
  const [topic, setTopic] = useState('');
  const [activeChip, setActiveChip] = useState(null);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [articleData, setArticleData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [micUnsupported, setMicUnsupported] = useState(false);

  const recognitionRef = useRef(null);
  const recTimerRef = useRef(null);
  const transcriptAreaRef = useRef(null);

  /* Check speech API support */
  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) setMicUnsupported(true);
  }, []);

  /* Cleanup on unmount */
  useEffect(() => () => {
    stopRecording();
    clearInterval(recTimerRef.current);
  }, []);

  function selectChip(chip) {
    setActiveChip(chip.label);
    setTopic(chip.prompt);
  }

  /* ── Recording ── */
  function startRecording() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    recognitionRef.current = rec;

    let finalText = '';

    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t + ' ';
        else interim = t;
      }
      setTranscript(finalText);
      setInterimTranscript(interim);
    };

    rec.onerror = (e) => {
      if (e.error === 'not-allowed') {
        setErrorMsg('Microphone access denied. Please allow mic permissions and try again.');
        setAppState('error');
      } else if (e.error !== 'aborted') {
        setErrorMsg(`Microphone error: ${e.error}. Try clicking "Type notes" instead.`);
        setAppState('error');
      }
      stopRecording();
    };

    rec.onend = () => {
      if (appState === 'recording') rec.start();
    };

    rec.start();
    setAppState('recording');
    setRecSeconds(0);
    setTranscript('');
    setInterimTranscript('');

    recTimerRef.current = setInterval(() => {
      setRecSeconds(s => s + 1);
    }, 1000);
  }

  function stopRecording() {
    clearInterval(recTimerRef.current);
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (_) {}
      recognitionRef.current = null;
    }
    setInterimTranscript('');
    if (appState === 'recording') setAppState('idle');
  }

  function toggleRecording() {
    if (appState === 'recording') stopRecording();
    else startRecording();
  }

  function enableTyping() {
    setIsTyping(true);
    setTranscript('');
    setAppState('idle');
    setTimeout(() => transcriptAreaRef.current?.focus(), 50);
  }

  /* ── Generate article ── */
  const generateArticle = useCallback(async () => {
    const notes = transcript.trim();
    const topicVal = topic.trim();
    if (!notes && !topicVal) {
      setErrorMsg('Please record your voice or type some notes first.');
      setAppState('error');
      return;
    }

    if (appState === 'recording') stopRecording();
    setAppState('processing');
    setArticleData(null);
    setErrorMsg('');

    const userContent = [
      topicVal && `Topic to write about: ${topicVal}`,
      notes && `Speaker's raw notes / transcript:\n${notes}`,
      !notes && topicVal && 'No speaker notes provided — please write a complete Physaurus article on this topic from scratch, following all style guidelines.',
    ].filter(Boolean).join('\n\n');

    try {
      const apiKey = process.env.REACT_APP_ANTHROPIC_API_KEY || '';
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey && { 'x-api-key': apiKey }),
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1200,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: userContent }],
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error?.message || `API error ${res.status}`);
      }

      const data = await res.json();
      const raw = data.content?.find(b => b.type === 'text')?.text || '';
      const clean = raw.replace(/```json\n?|```\n?/g, '').trim();

      let parsed;
      try {
        parsed = JSON.parse(clean);
      } catch (_) {
        const jsonMatch = clean.match(/\{[\s\S]*\}/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
        else throw new Error('Could not parse article response. Please try again.');
      }

      setArticleData(parsed);
      setAppState('done');
    } catch (e) {
      setErrorMsg(e.message || 'Something went wrong. Please try again.');
      setAppState('error');
    }
  }, [transcript, topic, appState]);

  function handleReset() {
    setAppState('idle');
    setTranscript('');
    setInterimTranscript('');
    setTopic('');
    setActiveChip(null);
    setArticleData(null);
    setErrorMsg('');
    setIsTyping(false);
    setRecSeconds(0);
  }

  const hasContent = transcript.trim().length > 0 || topic.trim().length > 0;
  const canGenerate = hasContent && appState !== 'processing';
  const fullTranscript = transcript + interimTranscript;

  /* ── Render ── */
  return (
    <div className="page">
      {/* Background decoration */}
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      <div className="container">

        {/* ── Header ── */}
        <header className="header">
          <Logo />
          <StatusBadge state={appState} />
        </header>

        {/* ── Hero ── */}
        <div className="hero">
          <p className="hero-eyebrow">Voice → Article</p>
          <h2 className="hero-title">
            Speak your physics.<br />
            <em>We'll write the article.</em>
          </h2>
          <p className="hero-sub">
            Talk about any modern physics topic. The agent listens, understands,
            and drafts a Physaurus-style article ready to publish — in seconds.
          </p>
        </div>

        {/* ── Topic ── */}
        <section className="section">
          <label className="section-label">Topic <span className="optional">optional if you're recording</span></label>
          <input
            className="topic-input"
            value={topic}
            onChange={e => { setTopic(e.target.value); setActiveChip(null); }}
            placeholder="e.g. What is quantum entanglement? How do black holes form?"
          />
          <div className="chips">
            {TOPIC_CHIPS.map(chip => (
              <button
                key={chip.label}
                className={`chip ${activeChip === chip.label ? 'chip-active' : ''}`}
                onClick={() => selectChip(chip)}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </section>

        {/* ── Record / Type ── */}
        <section className="section">
          <label className="section-label">Your voice or notes</label>

          <div className="record-panel">
            <div className="record-left">
              {/* Mic button */}
              <button
                className={`mic-btn ${appState === 'recording' ? 'mic-btn-active' : ''} ${micUnsupported ? 'mic-btn-disabled' : ''}`}
                onClick={toggleRecording}
                disabled={micUnsupported || appState === 'processing'}
                title={micUnsupported ? 'Speech not supported — use Chrome or Safari' : appState === 'recording' ? 'Stop recording' : 'Start recording'}
              >
                {appState === 'recording' ? (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                    <rect x="4" y="4" width="16" height="16" rx="3"/>
                  </svg>
                ) : (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3z"/>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                    <line x1="12" y1="19" x2="12" y2="23"/>
                    <line x1="8" y1="23" x2="16" y2="23"/>
                  </svg>
                )}
              </button>

              <div className="record-info">
                {appState === 'recording' ? (
                  <>
                    <span className="rec-timer">{formatTime(recSeconds)}</span>
                    <span className="rec-hint">Tap to stop</span>
                  </>
                ) : micUnsupported ? (
                  <span className="rec-hint rec-warn">Use Chrome/Safari for mic</span>
                ) : (
                  <span className="rec-hint">Tap to start recording</span>
                )}
              </div>
            </div>

            <div className="record-divider">
              <div className="divider-line" />
              <span className="divider-or">or</span>
              <div className="divider-line" />
            </div>

            <button
              className={`type-btn ${isTyping ? 'type-btn-active' : ''}`}
              onClick={enableTyping}
              disabled={appState === 'processing'}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
              Type my notes
            </button>
          </div>

          {/* Waveform */}
          {appState === 'recording' && (
            <div className="waveform-wrap">
              <WaveformBars active={true} />
            </div>
          )}

          {/* Transcript area */}
          {(isTyping || fullTranscript) && (
            <div className="transcript-wrap">
              <div className="transcript-header">
                <span className="transcript-label">
                  {isTyping ? 'Your notes' : 'Live transcript'}
                </span>
                {fullTranscript && (
                  <span className="word-count">{countWords(fullTranscript)} words</span>
                )}
              </div>
              {isTyping ? (
                <textarea
                  ref={transcriptAreaRef}
                  className="transcript-textarea"
                  value={transcript}
                  onChange={e => setTranscript(e.target.value)}
                  placeholder="Write your raw ideas, key points, or a rough explanation of the topic. Don't worry about polish — that's what Claude is for."
                  rows={6}
                />
              ) : (
                <div className="transcript-box">
                  <span className="transcript-final">{transcript}</span>
                  {interimTranscript && (
                    <span className="transcript-interim">{interimTranscript}</span>
                  )}
                  {appState === 'recording' && <span className="cursor-blink" />}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ── Error ── */}
        {appState === 'error' && errorMsg && (
          <div className="error-banner">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {errorMsg}
            <button className="error-dismiss" onClick={() => { setErrorMsg(''); setAppState('idle'); }}>✕</button>
          </div>
        )}

        {/* ── Generate button ── */}
        {appState !== 'done' && (
          <div className="generate-row">
            <button
              className={`generate-btn ${canGenerate ? 'generate-btn-active' : ''}`}
              onClick={generateArticle}
              disabled={!canGenerate}
            >
              {appState === 'processing' ? (
                <>
                  <span className="spinner" />
                  Drafting your article…
                </>
              ) : (
                <>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                  </svg>
                  Generate Physaurus article
                </>
              )}
            </button>
          </div>
        )}

        {/* ── Processing indicator ── */}
        {appState === 'processing' && (
          <div className="thinking-panel">
            <div className="thinking-dots">
              <span /><span /><span />
            </div>
            <p className="thinking-text">
              Claude is reading your notes and crafting a Physaurus article —
              hook, analogy, real-world impact, and teaser…
            </p>
          </div>
        )}

        {/* ── Article output ── */}
        {appState === 'done' && articleData && (
          <ArticleView
            data={articleData}
            onRegenerate={generateArticle}
            onReset={handleReset}
          />
        )}

        {/* ── Footer ── */}
        <footer className="footer">
          <span>Physaurus · Quenching your curiosity</span>
          <a href="https://physaurus.com" target="_blank" rel="noreferrer">physaurus.com ↗</a>
        </footer>

      </div>
    </div>
  );
}
