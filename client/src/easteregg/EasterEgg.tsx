import { useEffect, useRef, useState } from 'react';
import './easterEgg.css';
import { SURRENDER, TAUNTS } from './taunts';

type Phase = 'light' | 'turning' | 'dark';

const DODGES_TO_SURRENDER = 3;
const PROXIMITY_PX = 100; // distance from the button's nearest edge that triggers a dodge
const LIGHT_LABEL = 'Join the Light Side of the Force';
const DARK_LABEL = 'The Dark Lord tricked you';
const SCRAMBLE_CHARS = '!<>-_\\/[]{}—=+*^?#________';
const SUBTITLE = 'There is no escape.';

/** Drifting embers — deterministic spread so they don't re-randomise on re-render. */
const EMBERS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 67 + 5) % 100}%`,
  delay: `${(i % 7) * 0.6}s`,
  duration: `${6 + (i % 5)}s`,
}));

/** Briefly scramble `target` into the node, settling left-to-right. */
function scramble(target: string, set: (s: string) => void): () => void {
  let frame = 0;
  const id = window.setInterval(() => {
    const revealed = Math.floor(frame / 2);
    set(
      target
        .split('')
        .map((ch, i) =>
          i < revealed ? ch : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)],
        )
        .join(''),
    );
    frame += 1;
    if (revealed >= target.length) {
      window.clearInterval(id);
      set(target);
    }
  }, 40);
  return () => window.clearInterval(id);
}

/**
 * First-visit prank. Light "Windows-XP" scene → an Obi-Wan "Hello there" clip →
 * a "Join the Light Side" button that dodges the cursor three times (with taunts),
 * surrenders on the fourth, then betrays the user: the world goes dark, the button
 * morphs into "The Dark Lord tricked you", the Imperial March + Vader breathing play,
 * and Vader appears with "Now you are mine." Shown once per browser.
 */
export default function EasterEgg({ onClose }: { onClose: () => void }) {
  const [phase, setPhase] = useState<Phase>('light');
  const [pos, setPos] = useState({ x: 50, y: 64 }); // viewport %
  const [dodges, setDodges] = useState(0);
  const [taunt, setTaunt] = useState<string | null>(null);
  // Taunts render where the button just WAS (it always flees to the opposite side),
  // so the bubble can never land under the button's new position.
  const [tauntPos, setTauntPos] = useState({ x: 50, y: 64 });
  const [label, setLabel] = useState(LIGHT_LABEL);
  const [subtitle, setSubtitle] = useState('');
  const [exiting, setExiting] = useState(false);
  const [clock] = useState(() => {
    try {
      const d = new Date();
      const ap = d.getHours() >= 12 ? 'PM' : 'AM';
      return `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${ap}`;
    } catch {
      return '4:04 PM';
    }
  });
  const btnRef = useRef<HTMLButtonElement>(null);
  const audiosRef = useRef<HTMLAudioElement[]>([]);
  const cleanupRef = useRef<Array<() => void>>([]);

  const caught = dodges >= DODGES_TO_SURRENDER;

  // Dodge the cursor until the button surrenders. A window-level listener (so it
  // always fires) measuring distance to the button's nearest EDGE — a wide button
  // flees before the cursor reaches it — with a short cooldown = one dodge per approach.
  const lastFleeRef = useRef(0);
  useEffect(() => {
    if (phase !== 'light' || caught) return;
    function onMove(e: MouseEvent) {
      const btn = btnRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
      const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
      if (Math.hypot(dx, dy) > PROXIMITY_PX) return;
      const now = Date.now();
      if (now - lastFleeRef.current < 300) return;
      lastFleeRef.current = now;
      // The taunt appears at the button's CURRENT spot — the one about to be vacated.
      setTauntPos({
        x: Math.max(14, Math.min(86, ((r.left + r.right) / 2 / window.innerWidth) * 100)),
        y: Math.max(15, Math.min(92, (r.bottom / window.innerHeight) * 100 + 4)),
      });
      // Flee to the opposite side of the cursor, with a little jitter.
      const fleeX = (e.clientX < window.innerWidth / 2 ? 72 : 28) + (Math.random() * 14 - 7);
      const fleeY = (e.clientY < window.innerHeight / 2 ? 70 : 30) + (Math.random() * 14 - 7);
      setPos({ x: Math.max(12, Math.min(88, fleeX)), y: Math.max(22, Math.min(82, fleeY)) });
      setDodges((d) => {
        const next = d + 1;
        setTaunt(next > DODGES_TO_SURRENDER ? SURRENDER : TAUNTS[Math.min(next - 1, TAUNTS.length - 1)]);
        return next;
      });
    }
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [phase, caught]);

  useEffect(() => {
    if (caught) setTaunt(SURRENDER);
  }, [caught]);

  // Type the menacing subtitle once the dark scene lands.
  useEffect(() => {
    if (phase !== 'dark') return;
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setSubtitle(SUBTITLE.slice(0, i));
      if (i >= SUBTITLE.length) window.clearInterval(id);
    }, 70);
    return () => window.clearInterval(id);
  }, [phase]);

  // Stop audio + any pending timers if the component goes away.
  useEffect(() => {
    return () => {
      audiosRef.current.forEach((a) => a.pause());
      cleanupRef.current.forEach((fn) => fn());
    };
  }, []);

  function turnToTheDarkSide() {
    if (phase !== 'light') return;
    setPhase('turning');
    // The click is the user gesture that lets audio play.
    const play = (src: string, volume: number, startAt = 0) => {
      const a = new Audio(src);
      a.volume = volume;
      if (startAt > 0) {
        // The iconic part of the march hits around 1:00 — start AND loop from there.
        const seek = () => {
          a.currentTime = startAt;
        };
        a.currentTime = startAt;
        a.addEventListener('loadedmetadata', seek, { once: true });
        a.addEventListener('ended', () => {
          a.currentTime = startAt;
          void a.play().catch(() => undefined);
        });
      } else {
        a.loop = true;
      }
      void a.play().catch(() => undefined); // a missing file just stays silent
      audiosRef.current.push(a);
    };
    play('/easteregg/imperial-march.mp3', 0.7, 60); // Imperial March, from 1:00
    play('/easteregg/breathing.mp3', 0.6);
    const stop = scramble(DARK_LABEL, setLabel);
    const timer = window.setTimeout(() => {
      stop();
      setLabel(DARK_LABEL);
      setPhase('dark');
    }, 1800);
    cleanupRef.current.push(stop, () => window.clearTimeout(timer));
  }

  function escape() {
    if (exiting) return;
    setExiting(true); // overlay fades out (CSS); fade the audio down in step
    const audios = audiosRef.current;
    const startVols = audios.map((a) => a.volume);
    const steps = 26;
    let step = 0;
    const fade = window.setInterval(() => {
      step += 1;
      const k = Math.max(0, 1 - step / steps);
      audios.forEach((a, i) => {
        a.volume = startVols[i] * k;
      });
      if (step >= steps) {
        window.clearInterval(fade);
        audios.forEach((a) => a.pause());
        onClose();
      }
    }, 55); // ~1.4s, matched to the opacity transition
    cleanupRef.current.push(() => window.clearInterval(fade));
  }

  const lightish = phase === 'light' || phase === 'turning';

  return (
    <div
      className={`eg-root eg-${phase} ${exiting ? 'eg-exit' : ''}`}
      role="dialog"
      aria-label="A surprise"
    >
      <div className="eg-xp" aria-hidden="true" />

      {phase === 'light' && (
        <>
          <div className="eg-sound eg-sound-light" role="status">
            <span aria-hidden="true">🔊</span> Turn on sound!
          </div>
          <div className="eg-xpwin">
            <div className="eg-xpwin-bar">
              <span className="eg-xpwin-title">
                <span className="eg-xpwin-ico" aria-hidden="true" /> General Greetings
              </span>
              <span className="eg-xpwin-btns" aria-hidden="true">
                <i className="eg-xpwin-btn eg-min" />
                <i className="eg-xpwin-btn eg-max" />
                <i className="eg-xpwin-btn eg-close" />
              </span>
            </div>
            <div className="eg-xpwin-body">
              <video
                className="eg-hello"
                src="/easteregg/hello-there.mp4"
                autoPlay
                loop
                muted
                playsInline
              />
            </div>
          </div>
          {taunt && (
            <p
              className="eg-taunt"
              key={dodges}
              style={{ left: `${tauntPos.x}%`, top: `${tauntPos.y}%` }}
            >
              {taunt}
            </p>
          )}
          <div className="eg-taskbar" aria-hidden="true">
            <span className="eg-start">
              <span className="eg-start-flag" /> start
            </span>
            <span className="eg-tray">
              <span>🔊</span>
              <span className="eg-clock">{clock}</span>
            </span>
          </div>
        </>
      )}

      {lightish && (
        <button
          ref={btnRef}
          className={`eg-cta ${caught ? 'eg-cta-caught' : ''}`}
          style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
          onClick={turnToTheDarkSide}
        >
          {label}
        </button>
      )}

      {phase === 'dark' && (
        <div className="eg-darkscene">
          <div className="eg-sound eg-sound-dark">
            <span aria-hidden="true">📢</span> Turn on sound
          </div>
          {EMBERS.map((e, i) => (
            <span
              key={i}
              className="eg-ember"
              style={{ left: e.left, animationDelay: e.delay, animationDuration: e.duration }}
            />
          ))}
          <div className="eg-vader-wrap">
            <img className="eg-vader" src="/easteregg/vader.gif" alt="Darth Vader" />
          </div>
          <h1 className="eg-vader-text">Now you are mine.</h1>
          <p className="eg-subtitle">{subtitle}</p>
          <button className="eg-escape" onClick={escape}>
            ✕ Escape his grasp
          </button>
        </div>
      )}
    </div>
  );
}
