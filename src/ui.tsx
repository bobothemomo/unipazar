import { AlertCircle, ArrowLeft, Bell, Check, Eye, EyeOff, Heart, Star, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { L, money, show } from './i18n';
import { back, go, useBackClose } from './nav';
import { PEOPLE } from './seed';
import { photoUrl, stageOf, toggleFavourite, useStore } from './store';
import type { Listing } from './types';

export function Wordmark({ tile = false }: { tile?: boolean }) {
  return (
    <span className="wordmark">
      {tile && <img src="./mark.png" alt="" width={44} height={44} />}
      <span aria-label="UniPazar">
        Uni<b>P</b>azar
      </span>
    </span>
  );
}

export function BellButton() {
  const s = useStore();
  const n = s.notices.filter((x) => !x.read).length;
  return (
    <button className="icon-btn" onClick={() => go({ name: 'notices' })} aria-label={n ? L(`Bildirimler, ${n} yeni`, `Notifications, ${n} new`) : L('Bildirimler', 'Notifications')}>
      <Bell size={24} />
      {n > 0 && <i className="dot" />}
    </button>
  );
}

/** Title row of every inner page. */
export function Header({ title, root = false, right, plain = false, onBack }: { title: string; root?: boolean; right?: ReactNode; plain?: boolean; onBack?: () => void }) {
  return (
    <header className="top">
      <Wordmark />
      <div className="top-row">
        {!root && (
          <button className="icon-btn" onClick={() => (onBack ? onBack() : back())} aria-label={L('Geri', 'Back')}>
            <ArrowLeft size={24} />
          </button>
        )}
        <h1 className={root ? 'at-root' : ''}>{title}</h1>
        {right}
        {!plain && (
          <>
            <button className="icon-btn" onClick={() => go({ name: 'favourites' })} aria-label={L('Favoriler', 'Favourites')}>
              <Heart size={24} />
            </button>
            <BellButton />
          </>
        )}
      </div>
    </header>
  );
}

export function Page({ header, children, foot, className = '', scrollRef }: { header?: ReactNode; children: ReactNode; foot?: ReactNode; className?: string; scrollRef?: React.RefObject<HTMLDivElement | null> }) {
  return (
    <>
      {header}
      <div className={`scroll ${className}`} ref={scrollRef}>
        {children}
      </div>
      {foot && <div className="foot">{foot}</div>}
    </>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  error?: string | null;
  ok?: boolean;
  hint?: string;
  autoComplete?: string;
  inputMode?: 'text' | 'email' | 'numeric' | 'tel';
  placeholder?: string;
  maxLength?: number;
  onBlur?: () => void;
  suffix?: string;
  onEnter?: () => void;
};
/** Outlined field whose label sits on the border, as in the design. */
export function Field({ label, value, onChange, type = 'text', error, ok, hint, onEnter, suffix, ...rest }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const secret = type === 'password';
  return (
    <div className={`field ${error ? 'bad' : ok ? 'good' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field-box">
        <input
          id={id}
          type={secret && visible ? 'text' : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onEnter?.()}
          aria-invalid={!!error}
          aria-describedby={error || hint ? `${id}-note` : undefined}
          autoCapitalize={type === 'email' || secret ? 'none' : undefined}
          {...rest}
        />
        {suffix && <span className="suffix">{suffix}</span>}
        {secret && (
          <button type="button" className="icon-btn" onClick={() => setVisible(!visible)} aria-label={visible ? L('Şifreyi gizle', 'Hide password') : L('Şifreyi göster', 'Show password')}>
            {visible ? <EyeOff size={22} /> : <Eye size={22} />}
          </button>
        )}
        {ok && !secret && <Check className="mark-ok" size={22} aria-hidden />}
        {error && !secret && <AlertCircle className="mark-bad" size={22} aria-hidden />}
      </div>
      {(error || hint) && (
        <p id={`${id}-note`} className="note" role={error ? 'alert' : undefined}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useBackClose(open, onClose);
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !box.current) return;
      const all = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled),input,textarea,select,a[href]')];
      if (!all.length) return;
      const at = document.activeElement;
      if (e.shiftKey && (at === all[0] || at === box.current)) {
        e.preventDefault();
        all[all.length - 1].focus();
      } else if (!e.shiftKey && at === all[all.length - 1]) {
        e.preventDefault();
        all[0].focus();
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      before?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  // Drawn over the whole phone, the tab bar included.
  return createPortal(
    <div className="veil" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        {children}
      </div>
    </div>,
    document.querySelector('.phone')!,
  );
}

export function SheetHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="sheet-head">
      <h2>{title}</h2>
      <button className="icon-btn" onClick={onClose} aria-label={L('Kapat', 'Close')}>
        <X size={24} />
      </button>
    </div>
  );
}

export function Confirm({ open, onClose, title, text, yes, danger, onYes }: { open: boolean; onClose: () => void; title: string; text?: string; yes: string; danger?: boolean; onYes: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <h2 className="ask">{title}</h2>
      {text && <p className="ask-text">{text}</p>}
      <div className="pair">
        <button className="btn line" onClick={onClose}>
          {L('Vazgeç', 'Cancel')}
        </button>
        <button className={`btn ${danger ? 'danger' : ''}`} onClick={() => { onClose(); onYes(); }}>
          {yes}
        </button>
      </div>
    </Sheet>
  );
}

export function Done({ open, title, text, onClose }: { open: boolean; title: string; text?: string; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="success">
        <span className="success-mark">
          <Check size={44} strokeWidth={2.6} />
        </span>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        <button className="btn" onClick={onClose}>
          {L('Tamamlandı', 'Done')}
        </button>
      </div>
    </Sheet>
  );
}

export function Stars({ value, size = 18, onChange }: { value: number; size?: number; onChange?: (n: number) => void }) {
  const row = [1, 2, 3, 4, 5];
  if (!onChange)
    return (
      <span className="stars" role="img" aria-label={L(`5 üzerinden ${value.toLocaleString('tr')}`, `${value} out of 5`)}>
        {row.map((n) => (
          <Star key={n} size={size} className={n <= Math.round(value) ? 'on' : ''} />
        ))}
      </span>
    );
  return (
    <div className="stars pick" role="radiogroup" aria-label={L('Puan', 'Rating')}>
      {row.map((n) => (
        <button key={n} role="radio" aria-checked={n === value} aria-label={L(`${n} yıldız`, `${n} stars`)} onClick={() => onChange(n)}>
          <Star size={size} className={n <= value ? 'on' : ''} />
        </button>
      ))}
    </div>
  );
}

const initials = (name: string) => {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1][0] : '')).toLocaleUpperCase('tr');
};
export function Avatar({ name, colour, size = 48 }: { name: string; colour?: string; size?: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: colour ?? '#5bc5ec', fontSize: size * 0.36 }} aria-hidden>
      {initials(name)}
    </span>
  );
}

export function useWho(id: string) {
  const s = useStore();
  const p = PEOPLE.find((x) => x.id === id);
  if (p) return { name: p.name, colour: p.colour, dept: show(p.dept) };
  return { name: s.account?.name ?? L('Sen', 'You'), colour: '#5bc5ec', dept: '' };
}

export function Photo({ src, alt = '' }: { src?: string; alt?: string }) {
  const url = src ? photoUrl(src) : '';
  return url ? <img className="photo" src={url} alt={alt} loading="lazy" draggable={false} /> : <span className="photo none" />;
}

export function HeartButton({ id, big = false }: { id: string; big?: boolean }) {
  const s = useStore();
  const on = s.favourites.includes(id);
  const text = on ? L('Favorilerden çıkar', 'Remove from favourites') : L('Favorilere ekle', 'Add to favourites');
  if (big)
    return (
      <button className={`btn line fav ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => toggleFavourite(id)}>
        <Heart size={20} fill={on ? 'currentColor' : 'none'} />
        {on ? L('Favorilerimde', 'In favourites') : L('Favorilere Ekle', 'Add to Favourites')}
      </button>
    );
  return (
    <button className={`heart ${on ? 'on' : ''}`} aria-pressed={on} aria-label={text} onClick={() => toggleFavourite(id)}>
      <Heart size={20} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}

export function Price({ l }: { l: Listing }) {
  return (
    <span className="price">
      {money(l.price)}
      {!!l.oldPrice && l.oldPrice > l.price && <s>{money(l.oldPrice)}</s>}
    </span>
  );
}

export function Card({ l }: { l: Listing }) {
  const s = useStore();
  const stage = stageOf(s, l.id);
  return (
    <article className="card">
      <button className="card-open" onClick={() => go({ name: 'listing', id: l.id })}>
        <span className="card-photo">
          <Photo src={l.photos[0]} />
          {stage !== 'free' && <span className="flag">{stage === 'held' ? L('Rezerve', 'Reserved') : L('Verildi', 'Gone')}</span>}
        </span>
        <span className="card-title">{show(l.title)}</span>
        <Price l={l} />
      </button>
      {l.owner !== 'me' && <HeartButton id={l.id} />}
    </article>
  );
}
export const Grid = ({ items }: { items: Listing[] }) => (
  <div className="grid">
    {items.map((l) => (
      <Card key={l.id} l={l} />
    ))}
  </div>
);

export function Empty({ title, text, action, onAction }: { title: string; text: string; action?: string; onAction?: () => void }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{text}</p>
      {action && (
        <button className="btn slim" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}

export function Row({ icon, title, note, onClick, danger, end }: { icon?: ReactNode; title: string; note?: string; onClick: () => void; danger?: boolean; end?: ReactNode }) {
  return (
    <button className={`row ${danger ? 'red' : ''}`} onClick={onClick}>
      {icon}
      <span className="row-text">
        <b>{title}</b>
        {note && <small>{note}</small>}
      </span>
      {end}
    </button>
  );
}
