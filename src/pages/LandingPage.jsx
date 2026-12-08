import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Check,
  CheckCheck,
  Command,
  Image as ImageIcon,
  LockKeyhole,
  MessageCircle,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  Zap,
} from 'lucide-react';
import { BrandLockup, BrandMark } from '../components/brand/Brand.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

const FEATURES = [
  {
    icon: Zap,
    number: '01',
    title: 'Instant by nature',
    body: 'Live conversations, typing signals and read receipts keep every moment in sync.',
  },
  {
    icon: Users,
    number: '02',
    title: 'Your people, together',
    body: 'Private one-to-one chats and focused group spaces, with clear member controls.',
  },
  {
    icon: Search,
    number: '03',
    title: 'Find the signal',
    body: 'Search conversations and get back to the message that matters without the scroll.',
  },
  {
    icon: ImageIcon,
    number: '04',
    title: 'Share more than words',
    body: 'Send images with previews and keep the context right where the conversation lives.',
  },
  {
    icon: ShieldCheck,
    number: '05',
    title: 'Private by design',
    body: 'Firebase Authentication and membership-aware Firestore rules protect chat access.',
  },
  {
    icon: AudioLines,
    number: '06',
    title: 'A quieter space',
    body: 'No ads, no noisy feed and no algorithm deciding what deserves your attention.',
  },
];

const PREVIEW_CHATS = [
  { initials: 'MK', name: 'Mira K.', message: 'That idea is actually brilliant.', time: 'now', tone: 'mint', active: true },
  { initials: 'DS', name: 'Design squad', message: 'You: sent the new version', time: '2m', tone: 'violet' },
  { initials: 'AR', name: 'Arjun R.', message: 'See you after class 👋', time: '18m', tone: 'blue' },
];

export function LandingPage() {
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    document.title = 'Chazter — your conversations, in sync';
  }, []);

  return (
    <div className="landing landing--future">
      <div className="future-grid" aria-hidden="true" />
      <div className="future-orb future-orb--one" aria-hidden="true" />
      <div className="future-orb future-orb--two" aria-hidden="true" />

      <header className="future-nav">
        <Link to="/" className="future-brand" aria-label="Chazter home">
          <BrandLockup size={34} />
        </Link>
        <nav className="future-nav__links" aria-label="Main navigation">
          <a href="#features">Platform</a>
          <a href="#privacy">Privacy</a>
        </nav>
        <div className="future-nav__actions">
          <button
            className="future-icon-button"
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            title={isDark ? 'Light mode' : 'Dark mode'}
          >
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <Link to="/signin" className="future-signin">Log in</Link>
          <Link to="/signup" className="future-button future-button--small">
            Get started <ArrowUpRight size={15} />
          </Link>
        </div>
      </header>

      <main>
        <section className="future-hero">
          <div className="future-hero__copy">
            <div className="future-kicker">
              <span className="future-kicker__pulse" />
              <Sparkles size={13} />
              A new signal for staying close
            </div>
            <h1>
              Less noise.
              <br />
              <span>More connection.</span>
            </h1>
            <p className="future-hero__lede">
              Your conversations deserve a space that feels as good as it works.
              Meet Chazter — real-time messaging, thoughtfully redesigned.
            </p>
            <div className="future-hero__actions">
              <Link to="/signup" className="future-button">
                Create your space <ArrowRight size={17} />
              </Link>
              <Link to="/signin" className="future-text-link">
                I already have an account <ArrowUpRight size={15} />
              </Link>
            </div>
            <div className="future-proof">
              <div className="future-proof__avatars" aria-hidden="true">
                <span>M</span><span>A</span><span>J</span><span>+</span>
              </div>
              <div>
                <strong>Made for your circle</strong>
                <small>Private chats. Real people. No feed.</small>
              </div>
              <div className="future-proof__divider" />
              <div className="future-proof__secure">
                <LockKeyhole size={15} />
                <span>Privacy-first</span>
              </div>
            </div>
          </div>

          <div className="future-stage" aria-label="Preview of the Chazter messaging interface">
            <div className="future-stage__halo" />
            <div className="future-orbit future-orbit--a" />
            <div className="future-orbit future-orbit--b" />
            <div className="future-float future-float--top">
              <span className="future-float__icon"><Zap size={14} /></span>
              <span><strong>Live sync</strong><small>Everything in real time</small></span>
              <span className="future-live-dot" />
            </div>
            <div className="future-window">
              <div className="future-window__top">
                <div className="future-window__lights"><i /><i /><i /></div>
                <div className="future-window__address"><LockKeyhole size={10} /> app.chazter</div>
                <div className="future-window__menu"><Command size={13} /></div>
              </div>
              <div className="future-app">
                <aside className="future-rail">
                  <div className="future-rail__logo"><BrandMark size={25} /></div>
                  <span className="future-rail__item is-active"><MessageCircle size={17} /></span>
                  <span className="future-rail__item"><Users size={17} /></span>
                  <span className="future-rail__item"><Search size={17} /></span>
                  <span className="future-rail__spacer" />
                  <span className="future-rail__profile">D</span>
                </aside>
                <section className="future-inbox">
                  <div className="future-inbox__heading">
                    <div><small>YOUR SPACE</small><h3>Messages<span>03</span></h3></div>
                    <span className="future-compose"><ArrowUpRight size={15} /></span>
                  </div>
                  <div className="future-search"><Search size={13} /><span>Find a conversation</span><kbd>/</kbd></div>
                  <div className="future-inbox__label">RECENT</div>
                  {PREVIEW_CHATS.map((chat) => (
                    <div className={`future-chat-row ${chat.active ? 'is-active' : ''}`} key={chat.name}>
                      <span className={`future-avatar future-avatar--${chat.tone}`}>{chat.initials}</span>
                      <span className="future-chat-row__body">
                        <span className="future-chat-row__top"><strong>{chat.name}</strong><small>{chat.time}</small></span>
                        <span className="future-chat-row__message">{chat.message}</span>
                      </span>
                      {chat.active && <i className="future-chat-row__unread" />}
                    </div>
                  ))}
                </section>
                <section className="future-conversation">
                  <div className="future-conversation__head">
                    <span className="future-avatar future-avatar--mint">MK</span>
                    <span><strong>Mira K.</strong><small><i /> Online now</small></span>
                    <span className="future-conversation__more">•••</span>
                  </div>
                  <div className="future-date"><span /> TODAY <span /></div>
                  <div className="future-message future-message--in">Hey! Did you see the new Chazter space?</div>
                  <div className="future-message future-message--out">Just opened it. The flow feels so clean.</div>
                  <div className="future-message future-message--in">Right? Finally a place without all the noise ✨</div>
                  <div className="future-typing"><i /><i /><i /><span>Mira is typing</span></div>
                  <div className="future-composer"><span>Write something...</span><span className="future-composer__send"><ArrowUpRight size={14} /></span></div>
                  <div className="future-delivered"><CheckCheck size={11} /> Delivered securely</div>
                </section>
              </div>
            </div>
            <div className="future-float future-float--bottom">
              <span className="future-float__check"><Check size={14} /></span>
              <span><strong>Your space, your rules</strong><small>Membership checked on every request</small></span>
            </div>
          </div>
        </section>

        <section className="future-marquee" aria-label="Chazter features">
          <span>REAL-TIME MESSAGING</span><i />
          <span>PRIVATE BY DESIGN</span><i />
          <span>MADE FOR YOUR PEOPLE</span><i />
          <span>NO FEED. NO NOISE.</span>
        </section>

        <section className="future-features" id="features">
          <div className="future-section-heading">
            <div><span className="future-eyebrow">THE CHAZTER EXPERIENCE / 01</span><h2>Everything clicks.<br /><em>Nothing gets in the way.</em></h2></div>
            <p>All the essentials for better conversations, wrapped in an interface that stays out of your way.</p>
          </div>
          <div className="future-feature-grid">
            {FEATURES.map(({ icon: Icon, number, title, body }) => (
              <article className="future-feature" key={number}>
                <div className="future-feature__top"><span><Icon size={19} /></span><small>{number}</small></div>
                <h3>{title}</h3>
                <p>{body}</p>
                <div className="future-feature__line" />
              </article>
            ))}
          </div>
        </section>

        <section className="future-privacy" id="privacy">
          <div className="future-privacy__symbol"><ShieldCheck size={30} /></div>
          <div className="future-privacy__copy">
            <span className="future-eyebrow">THE FOUNDATION / 02</span>
            <h2>Your conversations<br /><em>stay yours.</em></h2>
            <p>Chazter uses Firebase Authentication and Cloud Firestore. Access is controlled by security rules, with conversation membership checked by the database — not just by the interface.</p>
          </div>
          <div className="future-privacy__checks">
            <div><Check size={15} /> Member-only conversations</div>
            <div><Check size={15} /> Owner-controlled profiles</div>
            <div><Check size={15} /> Protected username claims</div>
            <div><Check size={15} /> No admin keys in the browser</div>
          </div>
        </section>

        <section className="future-cta">
          <div className="future-cta__glow" />
          <span className="future-eyebrow">YOUR NEXT CONVERSATION STARTS HERE</span>
          <h2>Make room for<br /><em>what matters.</em></h2>
          <p>Bring your people. The rest is just conversation.</p>
          <Link to="/signup" className="future-button">Join Chazter <ArrowRight size={17} /></Link>
          <ArrowDownRight className="future-cta__arrow" size={44} />
        </section>
      </main>

      <footer className="future-footer">
        <BrandLockup size={27} />
        <span>© {new Date().getFullYear()} CHAZTER</span>
        <span>Built for real connection.</span>
        <Link to="/signin">Log in <ArrowUpRight size={13} /></Link>
      </footer>
    </div>
  );
}
