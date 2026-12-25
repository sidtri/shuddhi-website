import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  Clock3,
  Download,
  Eye,
  FolderHeart,
  Images,
  Layers,
  Lock,
  Quote,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
  Zap,
} from 'lucide-react';
import {
  fallbackStats,
  fallbackTestimonials,
  links,
  type Stats,
  type Testimonial,
} from './data';

type LiveStats = {
  activeUsers: number;
  eventsLast30Min: number;
  cleanupsLast30Min: number;
  updatedAt?: string;
};

function useStats(): Stats {
  const [data, setData] = useState<Stats>(fallbackStats);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const api = await fetch('/api/stats');
        if (api.ok) {
          const json = await api.json();
          if (alive && json && typeof json.imagesProcessed === 'number') {
            setData(json as Stats);
            return;
          }
        }
      } catch {
        // Fall back to the static stats file.
      }
      try {
        const staticRes = await fetch('/stats.json');
        if (staticRes.ok) {
          const json = await staticRes.json();
          if (alive && json) setData(json as Stats);
        }
      } catch {
        // Keep fallback stats.
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, []);
  return data;
}

function useLiveStats(): LiveStats | null {
  const [live, setLive] = useState<LiveStats | null>(null);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch('/api/live');
        if (!res.ok) return;
        const json = await res.json();
        if (alive && json?.available) setLive(json as LiveStats);
      } catch {
        // Live endpoint is optional (static hosting).
      }
    };
    void load();
    const timer = window.setInterval(load, 15_000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);
  return live;
}

function CountUp({
  value,
  format,
}: {
  value: number;
  format: (value: number) => string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -60px 0px' });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let frame = 0;
    const duration = 1500;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, value]);

  return <span ref={ref}>{format(display)}</span>;
}

const integer = (value: number) => Math.round(value).toLocaleString('en-IN');

const SHOW_TESTIMONIALS = false;

const features = [
  {
    icon: ShieldCheck,
    title: '100% offline & private',
    body: 'The AI runs on your phone. Photos never leave your device, and there is no account to create.',
  },
  {
    icon: Sparkles,
    title: 'Finds the photos worth letting go',
    body: 'Spots blurry, dark, low-resolution, screenshots, duplicates and burst extras — without deleting anything for you.',
  },
  {
    icon: Layers,
    title: 'Smart groups, not endless grids',
    body: 'Groups photos into events, bursts and near-duplicates, and keeps the best shot from each set.',
  },
  {
    icon: Eye,
    title: 'Review at your pace',
    body: 'Keep, Look again, or Let go. Marking trash starts a safe 7-day countdown before anything is cleared.',
  },
  {
    icon: FolderHeart,
    title: 'Albums with your own names',
    body: 'Save a day, event or hand-picked set as a named album — and move it into Pictures/Shuddhi on Android.',
  },
  {
    icon: Zap,
    title: 'Fast, free, forever',
    body: 'No subscription, no ads, no sign-up. Built to be the simplest way to clean up a phone full of memories.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Pick a folder',
    body: 'Choose the album or camera folder you want to clean.',
  },
  {
    number: '02',
    title: 'Shuddhi sorts',
    body: 'Quality checks, duplicate grouping and content tags run locally in seconds.',
  },
  {
    number: '03',
    title: 'Review & reclaim',
    body: 'Look through suggestions, keep the good ones, and let the rest go safely.',
  },
];

const faqs = [
  {
    q: 'What is Shuddhi?',
    a: 'Shuddhi is a free, offline AI photo cleanser and organizer for Android. It finds blurry, dark, low-resolution, screenshot, duplicate and burst photos on your phone and lets you review them with Keep, Look again and Let go.',
  },
  {
    q: 'Is Shuddhi really offline?',
    a: 'Yes. Image decoding, quality checks, duplicate grouping, perceptual hashing and on-device CLIP tagging run entirely on your phone. Your photos are never uploaded to a server.',
  },
  {
    q: 'Is Shuddhi free?',
    a: 'Yes. Shuddhi is free with no subscription, no ads and no account or sign-up required.',
  },
  {
    q: 'Does Shuddhi delete photos automatically?',
    a: 'No. Shuddhi only makes suggestions. Photos you mark to let go move into a 7-day Trash countdown, and you can restore them or clear them explicitly.',
  },
  {
    q: 'What phones is Shuddhi available on?',
    a: 'Shuddhi is available for Android now. An iPhone version is coming soon.',
  },
  {
    q: 'How does Shuddhi organize photos into albums?',
    a: 'You can save selected photos from Review as a named album using your own name. On Android, Shuddhi can also move them into Pictures/Shuddhi/<album> using the system permission sheet.',
  },
  {
    q: 'What AI does Shuddhi use?',
    a: 'Shuddhi uses on-device Apple MobileCLIP2-S0 vision tags running via LiteRT, alongside heuristic quality checks, to recognize content like people, food, screenshots, memes and documents. Everything runs locally on the phone.',
  },
  {
    q: 'Who makes Shuddhi?',
    a: 'Shuddhi is built by Siddhartha Dantuluri (sidtri.dev) as a private, offline way to clean up phone memories without giving up privacy.',
  },
];

function SectionIntro({
  eyebrow,
  title,
  body,
  align = 'left',
}: {
  eyebrow: string;
  title: string;
  body?: string;
  align?: 'left' | 'center';
}) {
  return (
    <motion.div
      className={`section-intro ${align === 'center' ? 'center' : ''}`}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -80px 0px' }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {body ? <p>{body}</p> : null}
    </motion.div>
  );
}

function testimonialFallback(url: string): Promise<Testimonial[]> {
  return fetch(url)
    .then((res) => (res.ok ? res.json() : fallbackTestimonials))
    .catch(() => fallbackTestimonials);
}

function App() {
  const stats = useStats();
  const live = useLiveStats();
  const [testimonials, setTestimonials] = useState<Testimonial[]>(
    fallbackTestimonials,
  );

  useEffect(() => {
    if (!SHOW_TESTIMONIALS) return;
    let alive = true;
    void testimonialFallback('/testimonials.json').then((data) => {
      if (alive && Array.isArray(data)) setTestimonials(data);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="site">
      <header className="nav">
        <div className="nav-inner">
          <a className="brand" href="#top" aria-label="Shuddhi home">
            <img src="/shuddhi-icon.svg" alt="" width={34} height={34} />
            <span>Shuddhi</span>
          </a>
          <nav className="nav-links" aria-label="Primary">
            <a href="#preview">Preview</a>
            <a href="#stats">Stats</a>
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
            {SHOW_TESTIMONIALS ? <a href="#testimonials">Testimonials</a> : null}
          </nav>
          <div className="nav-actions">
            <a className="btn btn-primary btn-small" href={links.android}>
              <Download size={15} />
              Android
            </a>
            <span className="soon-pill">
              <Smartphone size={13} />
              iPhone soon
            </span>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-glow hero-glow-one" />
          <div className="hero-glow hero-glow-two" />
          <div className="hero-kolam" aria-hidden="true" />
          <div className="container hero-grid">
            <motion.div
              className="hero-copy"
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="eyebrow light">
                <Sparkles size={14} />
                Offline AI · Free · No accounts
              </span>
              <h1>
                Clean your photos.
                <br />
                <em>Keep your memories.</em>
              </h1>
              <p className="hero-lead">
                Shuddhi is a free, 100% offline AI photo cleanser and organizer.
                It finds the blurry shots, duplicates and clutter, then lets you
                decide what stays — all on your phone.
              </p>
              <div className="hero-actions">
                <a className="btn btn-gold btn-large" href={links.android}>
                  <Download size={19} />
                  Download for Android
                </a>
                <span className="btn btn-outline btn-large disabled">
                  <Smartphone size={18} />
                  iPhone — coming soon
                </span>
              </div>
              <div className="trust-row">
                <span>
                  <WifiOff size={15} /> Works offline
                </span>
                <span>
                  <Lock size={15} /> Photos never uploaded
                </span>
                <span>
                  <Check size={15} /> No sign-up
                </span>
              </div>
            </motion.div>

            <motion.div
              className="hero-art"
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: 0.9,
                delay: 0.15,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <div className="art-ring art-ring-outer" aria-hidden="true" />
              <div className="art-ring art-ring-inner" aria-hidden="true" />
              <motion.div
                className="art-glow"
                animate={{ opacity: [0.55, 0.85, 0.55], scale: [1, 1.06, 1] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.img
                className="app-icon"
                src="/shuddhi-icon.svg"
                alt="Shuddhi app icon — a hand-cut photo diya with a glowing flame"
                width={320}
                height={320}
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              />
              <p className="art-caption">
                The Photo Diya — a little light for your camera roll.
              </p>
            </motion.div>
          </div>
        </section>

        <section className="section demo-section" id="preview">
          <div className="container">
            <SectionIntro
              eyebrow="See it in action"
              title="A quick look at how Shuddhi cleans up."
              body="From picking a folder to reviewing with Keep, Look again and Let go — everything happens right on your phone."
              align="center"
            />
            <div className="demo-grid">
              {[
                {
                  gif: '/demo/01-cleanup-flow.gif',
                  step: '01',
                  title: 'Pick a folder & scan',
                  body: 'Choose an album, watch on-device AI check quality, group moments and find duplicates.',
                },
                {
                  gif: '/demo/02-review-and-mark.gif',
                  step: '02',
                  title: 'Review at your pace',
                  body: 'Keep what matters, let go of the rest, select in bulk and inspect EXIF and AI signals.',
                },
                {
                  gif: '/demo/03-keepsakes-and-trash.gif',
                  step: '03',
                  title: 'Save albums, clear safely',
                  body: 'Save named albums and let binned photos wait in a 7-day Trash countdown before clearing.',
                },
              ].map((item, index) => (
                <motion.article
                  className="demo-card"
                  key={item.gif}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '0px 0px -60px 0px' }}
                  transition={{ duration: 0.55, delay: index * 0.08 }}
                >
                  <div className="demo-phone">
                    <img
                      src={item.gif}
                      alt={`${item.title} — Shuddhi app preview`}
                      loading="lazy"
                      width={360}
                      height={640}
                    />
                  </div>
                  <div className="demo-caption">
                    <span className="demo-step">{item.step}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.body}</p>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        <section className="section stats-section" id="stats">
          <div className="container">
            <SectionIntro
              eyebrow="Real impact"
              title="Less clutter. More space. Zero uploads."
              body="A look at what Shuddhi has cleaned up so far. Every number below is from on-device cleanups — not a single photo uploaded."
              align="center"
            />

            {live && (live.activeUsers > 0 || live.eventsLast30Min > 0) ? (
              <div className="live-strip">
                <span className="live-dot" />
                <span>
                  <strong>{integer(live.activeUsers)}</strong> active now
                </span>
                <span className="live-divider" />
                <span>
                  <strong>{integer(live.eventsLast30Min)}</strong> events in
                  last 30 min
                </span>
                {live.cleanupsLast30Min > 0 ? (
                  <>
                    <span className="live-divider" />
                    <span>
                      <strong>{integer(live.cleanupsLast30Min)}</strong>{' '}
                      cleanups in last 30 min
                    </span>
                  </>
                ) : null}
                <span className="live-source">Google Analytics Realtime</span>
              </div>
            ) : null}

            {(() => {
              const cards = [
                {
                  icon: Images,
                  value: stats.imagesProcessed,
                  format: integer,
                  label: 'Images processed',
                  note: 'Sorted on-device by AI',
                  accent: false,
                },
                {
                  icon: Sparkles,
                  value: stats.photosCleansed,
                  format: integer,
                  label: 'Photos cleansed',
                  note: 'Marked to let go without regret',
                  accent: true,
                },
                {
                  icon: Check,
                  value: stats.cleanupsCompleted,
                  format: integer,
                  label: 'Cleanups completed',
                  note: 'Finished AI cleanups',
                  accent: false,
                },
                {
                  icon: ShieldCheck,
                  value: stats.keptSafe,
                  format: integer,
                  label: 'Photos kept safe',
                  note: 'Explicitly marked to keep',
                  accent: false,
                },
                {
                  icon: FolderHeart,
                  value: stats.keepsakes,
                  format: integer,
                  label: 'Albums created',
                  note: 'Named albums saved by you',
                  accent: false,
                },
              ].filter((card) => card.value > 0);

              if (cards.length === 0) {
                return (
                  <div className="stats-empty">
                    Cumulative stats will appear here as Google Analytics
                    processes new cleanups from the app.
                  </div>
                );
              }

              return (
                <div className="stats-grid">
                  {cards.map((card, index) => {
                    const Icon = card.icon;
                    return (
                      <motion.article
                        className={`stat-card${card.accent ? ' accent' : ''}`}
                        key={card.label}
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{
                          once: true,
                          margin: '0px 0px -60px 0px',
                        }}
                        transition={{ duration: 0.55, delay: index * 0.08 }}
                      >
                        <span className="stat-icon">
                          <Icon size={20} />
                        </span>
                        <strong className="stat-value">
                          <CountUp value={card.value} format={card.format} />
                        </strong>
                        <span className="stat-label">{card.label}</span>
                        <span className="stat-note">{card.note}</span>
                      </motion.article>
                    );
                  })}
                </div>
              );
            })()}
            <p className="stats-updated">
              <Clock3 size={14} />
              {stats.source === 'ga4' ? (
                <>
                  <span className="live-dot" />
                  Synced from Google Analytics
                  {stats.updatedAt ? ` · ${stats.updatedAt}` : ''}
                </>
              ) : stats.updatedAt ? (
                <>Stats updated {stats.updatedAt}</>
              ) : (
                <>Live stats connect once Google Analytics data is available</>
              )}
              . Photos stay on your device — we only count anonymous totals.
            </p>
          </div>
        </section>

        <section className="section features-section" id="features">
          <div className="container">
            <SectionIntro
              eyebrow="What Shuddhi does"
              title="A calmer camera roll, without sending it anywhere."
              body="Built for the way we actually take photos — bursts, screenshots, documents and a hundred almost-identical sunsets."
            />
            <div className="features-grid">
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <motion.article
                    className="feature-card"
                    key={feature.title}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '0px 0px -60px 0px' }}
                    transition={{ duration: 0.5, delay: index * 0.05 }}
                  >
                    <span className="feature-icon">
                      <Icon size={21} />
                    </span>
                    <h3>{feature.title}</h3>
                    <p>{feature.body}</p>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section how-section" id="how">
          <div className="container">
            <SectionIntro
              eyebrow="How it works"
              title="Three steps to a lighter phone."
              align="center"
            />
            <div className="steps-grid">
              {steps.map((step, index) => (
                <motion.article
                  className="step-card"
                  key={step.number}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '0px 0px -60px 0px' }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                >
                  <span className="step-number">{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        <section className="section faq-section" id="faq">
          <div className="container">
            <SectionIntro
              eyebrow="Questions, answered"
              title="Everything you need to know about Shuddhi."
              body="Free, private, on-device photo cleanup — here are the details people ask about most."
              align="center"
            />
            <div className="faq-grid">
              {faqs.map((faq, index) => (
                <motion.details
                  className="faq-item"
                  key={faq.q}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '0px 0px -60px 0px' }}
                  transition={{ duration: 0.45, delay: index * 0.04 }}
                >
                  <summary>{faq.q}</summary>
                  <p>{faq.a}</p>
                </motion.details>
              ))}
            </div>
          </div>
        </section>

        {SHOW_TESTIMONIALS ? (
        <section className="section testimonials-section" id="testimonials">
          <div className="container">
            <SectionIntro
              eyebrow="From people who cleaned up"
              title="Photos are memories. They shouldn’t feel like clutter."
              body="A few notes shared from inside the app."
              align="center"
            />
            <div className="testimonials-grid">
              {testimonials.map((testimonial, index) => (
                <motion.figure
                  className="testimonial-card"
                  key={`${testimonial.name}-${testimonial.city}`}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '0px 0px -60px 0px' }}
                  transition={{ duration: 0.5, delay: index * 0.08 }}
                >
                  <Quote className="quote-icon" size={24} />
                  <blockquote>{testimonial.quote}</blockquote>
                  <figcaption>
                    <div>
                      <strong>{testimonial.name}</strong>
                      <span>{testimonial.city}</span>
                    </div>
                    <span className="result-pill">{testimonial.result}</span>
                  </figcaption>
                </motion.figure>
              ))}
            </div>
            <p className="testimonial-note">
              Share yours from Help → Share your feedback inside the app.
            </p>
          </div>
        </section>
        ) : null}

        <section className="section download-section" id="download">
          <div className="container">
            <motion.div
              className="download-card"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '0px 0px -60px 0px' }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="download-glow" aria-hidden="true" />
              <img
                className="download-icon"
                src="/shuddhi-icon.svg"
                alt=""
                width={92}
                height={92}
              />
              <div className="download-copy">
                <span className="eyebrow light">Free · Offline · Private</span>
                <h2>Give your camera roll a little breathing room.</h2>
                <p>
                  Download Shuddhi for Android today. iPhone is on the way.
                  Your photos stay yours — always.
                </p>
                <div className="download-actions">
                  <a className="btn btn-gold btn-large" href={links.android}>
                    <Download size={19} />
                    Get Shuddhi for Android
                  </a>
                  <span className="btn btn-outline btn-large disabled">
                    <Smartphone size={18} />
                    iPhone — coming soon
                  </span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <img src="/shuddhi-icon.svg" alt="" width={38} height={38} />
            <div>
              <strong>Shuddhi</strong>
              <span>Offline AI powered photo cleanser and organizer.</span>
            </div>
          </div>
          <div className="footer-links">
            <a href={links.linkedin} target="_blank" rel="noreferrer">
              LinkedIn <ArrowUpRight size={13} />
            </a>
            <a href="/privacy.html">Privacy</a>
            <a href={`mailto:${links.email}`}>{links.email}</a>
            <a href={links.website} target="_blank" rel="noreferrer">
              sidtri.dev <ArrowUpRight size={13} />
            </a>
          </div>
          <p className="footer-note">
            Built with care by Siddhartha Dantuluri. Photos are processed on
            your phone, never on a server.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
