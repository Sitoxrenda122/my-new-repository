import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { subscribe } from '../store';

/** Re-render the caller whenever the store changes. */
export function useStore() {
  const [, set] = useState(0);
  useEffect(() => subscribe(() => set((n) => n + 1)), []);
}

export function useRoute(): string[] {
  const read = () => (location.hash.replace(/^#\/?/, '') || 'home').split('/').map(decodeURIComponent);
  const [r, setR] = useState(read);
  useEffect(() => {
    const on = () => {
      setR(read());
      window.scrollTo(0, 0);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return r;
}

export const go = (path: string) => {
  location.hash = '/' + path;
};

export function Header({ title, back }: { title: string; back?: boolean }) {
  return (
    <header class="header">
      {back && (
        <button class="back" aria-label="Back" onClick={() => history.back()}>
          <Icon name="back" />
        </button>
      )}
      <h1>{title}</h1>
    </header>
  );
}

export function Bar({ value }: { value: number }) {
  return (
    <div class="bar" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div class="bar-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Row(props: {
  title: string;
  sub?: string;
  right?: ComponentChildren;
  icon?: IconName;
  onClick?: () => void;
  muted?: boolean;
}) {
  const inner = (
    <>
      {props.icon && (
        <span class="row-icon">
          <Icon name={props.icon} />
        </span>
      )}
      <span class="row-text">
        <span class="row-title">{props.title}</span>
        {props.sub && <span class="row-sub">{props.sub}</span>}
      </span>
      {props.right ?? (props.onClick && <Icon name="chevron" />)}
    </>
  );
  return props.onClick ? (
    <button class={`row ${props.muted ? 'muted' : ''}`} onClick={props.onClick}>
      {inner}
    </button>
  ) : (
    <div class={`row ${props.muted ? 'muted' : ''}`}>{inner}</div>
  );
}

export type IconName =
  | 'home' | 'book' | 'pencil' | 'user' | 'back' | 'chevron' | 'paper' | 'notes' | 'cards' | 'clock' | 'check';

const paths: Record<IconName, string> = {
  home: 'M3 11 12 3l9 8M5 9.5V21h5v-6h4v6h5V9.5',
  book: 'M3 5c3-1 6-1 9 1v14c-3-2-6-2-9-1zM21 5c-3-1-6-1-9 1v14c3-2 6-2 9-1z',
  pencil: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  user: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM3.5 21c1-4.5 4.5-6.5 8.5-6.5s7.5 2 8.5 6.5',
  back: 'M15 5l-7 7 7 7',
  chevron: 'M9 5l7 7-7 7',
  paper: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  notes: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
  cards: 'M4 7h12v13H4zM8 4h12v13',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  check: 'M5 12.5l4.5 4.5L19 7',
};

export function Icon({ name }: { name: IconName }) {
  return (
    <svg class="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d={paths[name]} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

export function Logo({ size = 96 }: { size?: number }) {
  return <img src="/icon.svg" width={size} height={size} alt="ShuleVibes" class="logo" />;
}

export function Timer({ seconds, onEnd }: { seconds: number; onEnd: () => void }) {
  const [left, setLeft] = useState(seconds);
  const endRef = useRef(onEnd);
  endRef.current = onEnd; // always call the latest handler (it closes over current answers)
  useEffect(() => {
    const end = Date.now() + seconds * 1000;
    const id = setInterval(() => {
      const l = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(l);
      if (l === 0) {
        clearInterval(id);
        endRef.current();
      }
    }, 500);
    return () => clearInterval(id);
  }, []);
  const m = Math.floor(left / 60);
  const s = String(left % 60).padStart(2, '0');
  return (
    <span class={`timer ${left < 60 ? 'low' : ''}`}>
      <Icon name="clock" /> {m}:{s}
    </span>
  );
}
