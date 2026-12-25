import { Check, ChevronDown, ChevronRight, CircleHelp, Clock3, Globe, Info, KeyRound, LogOut, Package, Repeat2, Shield, Star, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { ago, L, show } from '../i18n';
import { go, leave, resetNav } from '../nav';
import { changeLang, deleteAccount, mutate, PASSWORD_RULES, passwordMatches, setPassword, signOut, strongPassword, useStore } from '../store';
import type { Account, Lang, Settings } from '../types';
import { Avatar, Confirm, Done, Field, Header, Page, Row } from '../ui';
import { Rating, ReviewList } from './market';
import { FAQ, PolicyText } from './texts';

export function Rules({ value }: { value: string }) {
  return (
    <ul className="rules">
      {PASSWORD_RULES.map((r, i) => {
        const ok = r.test(value);
        return (
          <li key={i} className={ok ? 'ok' : ''}>
            {ok ? <Check size={18} /> : <X size={18} />}
            {r.text()}
            <span className="sr">{ok ? L(': tamam', ': done') : L(': eksik', ': missing')}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function Profile() {
  const s = useStore();
  const [out, setOut] = useState(false);
  const a = s.account!;
  const waiting = s.offers.filter((o) => o.status === 'accepted' || (o.status === 'pending' && o.by === 'peer')).length;
  const end = <ChevronRight size={20} className="go-mark" aria-hidden />;
  return (
    <Page header={<Header title={L('Profil', 'Profile')} root />}>
      <div className="person">
        <Avatar name={a.name} size={84} />
        <h2>{a.name}</h2>
        <p className="muted">{a.email}</p>
        <Rating id="me" />
      </div>
      <nav className="menu" aria-label={L('Profil', 'Profile')}>
        <Row icon={<UserRound size={22} />} title={L('Hesabım', 'My Account')} onClick={() => go({ name: 'account' })} end={end} />
        <Row icon={<Package size={22} />} title={L('İlanlarım', 'My Listings')} onClick={() => go({ name: 'mine' })} end={end} />
        <Row icon={<Repeat2 size={22} />} title={L('Takaslanan Ürünlerimin Durumu', 'Status of My Swaps')} onClick={() => go({ name: 'swaps' })} end={<>{waiting > 0 && <i className="count">{waiting}</i>}{end}</>} />
        <Row icon={<Clock3 size={22} />} title={L('Geçmiş', 'History')} onClick={() => go({ name: 'history' })} end={end} />
        <Row icon={<Star size={22} />} title={L('Değerlendirmeler', 'Reviews')} onClick={() => go({ name: 'reviews' })} end={end} />
        <Row icon={<Shield size={22} />} title={L('Gizlilik ve Güvenlik', 'Privacy and Security')} onClick={() => go({ name: 'privacy' })} end={end} />
        {!a.demo && <Row icon={<KeyRound size={22} />} title={L('Şifremi Değiştir', 'Change My Password')} onClick={() => go({ name: 'password' })} end={end} />}
        <Row icon={<Globe size={22} />} title={L('Dil Seçenekleri', 'Language')} onClick={() => go({ name: 'language' })} end={end} />
        <Row icon={<CircleHelp size={22} />} title={L('Sıkça Sorulan Sorular', 'Frequently Asked Questions')} onClick={() => go({ name: 'faq' })} end={end} />
        <Row icon={<Info size={22} />} title={L('Hakkımızda', 'About')} onClick={() => go({ name: 'about' })} end={end} />
        <Row icon={<LogOut size={22} />} title={L('Çıkış Yap', 'Sign Out')} danger onClick={() => setOut(true)} />
      </nav>
      <Confirm open={out} onClose={() => setOut(false)} title={L('Çıkış yapmak istediğine emin misin?', 'Do you want to sign out?')} yes={L('Çıkış Yap', 'Sign Out')} onYes={() => { resetNav(); signOut(); }} />
    </Page>
  );
}

const GENDER: [Account['gender'], () => string][] = [
  ['f', () => L('Kadın', 'Woman')],
  ['m', () => L('Erkek', 'Man')],
  ['x', () => L('Belirtmek istemiyorum', 'Prefer not to say')],
];

export function AccountPage() {
  const s = useStore();
  const a = s.account!;
  const [edit, setEdit] = useState(false);
  const [d, setD] = useState(a);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const phoneOk = !d.phone || /^0?5\d{9}$/.test(d.phone.replace(/\D/g, ''));
  const save = () => {
    const e = { name: d.name.trim().length < 3 ? L('Adını ve soyadını yaz.', 'Enter your full name.') : undefined, phone: phoneOk ? undefined : L('05 ile başlayan 11 haneli numara yaz.', 'Enter an 11-digit number starting with 05.') };
    setErrors(e);
    if (e.name || e.phone) return;
    mutate((x) => Object.assign(x.account!, { name: d.name.trim(), phone: d.phone.trim(), gender: d.gender, address: d.address.trim() }));
    setEdit(false);
  };
  const none = L('Eklenmedi', 'Not added');
  return (
    <Page
      header={<Header title={L('Hesabım', 'My Account')} />}
      foot={edit ? (
        <div className="pair">
          <button className="btn line" onClick={() => { setD(a); setErrors({}); setEdit(false); }}>{L('Vazgeç', 'Cancel')}</button>
          <button className="btn" onClick={save}>{L('Uygula', 'Apply')}</button>
        </div>
      ) : (
        <button className="btn" onClick={() => { setD(a); setEdit(true); }}>{L('Değiştir', 'Edit')}</button>
      )}
    >
      {edit ? (
        <div className="edit">
          <Field label={L('Ad Soyad', 'Full Name')} value={d.name} onChange={(name) => setD({ ...d, name })} maxLength={40} error={errors.name} />
          <Field label={L('Telefon', 'Phone')} type="tel" inputMode="tel" value={d.phone} onChange={(phone) => setD({ ...d, phone })} maxLength={16} error={errors.phone} placeholder="05xx xxx xx xx" autoComplete="off" />
          <div className="group">
            <h3>{L('Cinsiyet', 'Gender')}</h3>
            <div className="chips">
              {GENDER.map(([g, text]) => <button key={g} className={`chip ${d.gender === g ? 'on' : ''}`} aria-pressed={d.gender === g} onClick={() => setD({ ...d, gender: d.gender === g ? '' : g })}>{text()}</button>)}
            </div>
          </div>
          <Field label={L('Adres', 'Address')} value={d.address} onChange={(address) => setD({ ...d, address })} maxLength={120} placeholder={L('Örneğin: Beytepe yurtları', 'For example: Beytepe dorms')} autoComplete="off" />
          <p className="demo-note">{L('Bu bilgiler yalnızca bu cihazda durur.', 'These details stay on this device.')}</p>
        </div>
      ) : (
        <dl className="facts tall">
          <div><dt>{L('Ad Soyad', 'Full Name')}</dt><dd>{a.name}</dd></div>
          <div><dt>{L('E-posta', 'E-mail')}</dt><dd>{a.email}</dd></div>
          <div><dt>{L('Telefon', 'Phone')}</dt><dd>{a.phone || none}</dd></div>
          <div><dt>{L('Cinsiyet', 'Gender')}</dt><dd>{GENDER.find(([g]) => g === a.gender)?.[1]() ?? none}</dd></div>
          <div><dt>{L('Adres', 'Address')}</dt><dd>{a.address || none}</dd></div>
        </dl>
      )}
    </Page>
  );
}

const End = () => <ChevronRight size={20} className="go-mark" aria-hidden />;
export const PrivacyPage = () => (
  <Page header={<Header title={L('Gizlilik ve Güvenlik', 'Privacy and Security')} />}>
    <div className="menu">
      <Row title={L('Gizlilik', 'Privacy')} note={L('Bilgilerin nerede ve nasıl tutuluyor', 'Where and how your data is kept')} onClick={() => go({ name: 'policy' })} end={<End />} />
      <Row title={L('Güvenlik', 'Security')} note={L('Giriş ayarları ve hesap geçmişi', 'Sign-in settings and account activity')} onClick={() => go({ name: 'security' })} end={<End />} />
    </div>
  </Page>
);
export const PolicyPage = () => (
  <Page header={<Header title={L('Gizlilik', 'Privacy')} />}>
    <PolicyText />
  </Page>
);

export function SecurityPage() {
  const s = useStore();
  const [ask, setAsk] = useState(false);
  const Toggle = ({ k, title, note }: { k: keyof Settings; title: string; note: string }) => (
    <label className="toggle">
      <span className="row-text"><b>{title}</b><small>{note}</small></span>
      <input type="checkbox" role="switch" checked={s.settings[k]} onChange={(e) => { const on = e.target.checked; mutate((d) => (d.settings[k] = on)); }} />
    </label>
  );
  return (
    <Page header={<Header title={L('Güvenlik', 'Security')} />}>
      <div className="menu">
        {Toggle({ k: 'twoFactor', title: L('İki Adımlı Doğrulama', 'Two-Step Verification'), note: L('Girişte şifreden sonra 4 haneli kod sorulur', 'Asks for a 4-digit code after your password') })}
        {Toggle({ k: 'remember', title: L('Beni Hatırla', 'Remember Me'), note: L('Kapalıyken uygulamayı kapatınca oturum biter', 'When off, closing the app ends your session') })}
        {Toggle({ k: 'loginAlerts', title: L('Giriş Bildirimleri', 'Sign-in Alerts'), note: L('Yeni girişte cihaz bilgisiyle bildirim gelir', 'Get a notification with the device on each sign-in') })}
        <Row title={L('Hesap Aktivite Geçmişi', 'Account Activity')} note={L('Son girişler ve değişiklikler', 'Recent sign-ins and changes')} onClick={() => go({ name: 'activity' })} end={<End />} />
        <Row title={L('Hesabımı Sil', 'Delete My Account')} note={L('Bu cihazdaki tüm bilgilerin silinir', 'Removes all your data from this device')} danger onClick={() => setAsk(true)} />
      </div>
      <Confirm open={ask} onClose={() => setAsk(false)} danger title={L('Hesabın silinsin mi?', 'Delete your account?')} text={L('İlanların, mesajların, takas geçmişin ve ayarların bu cihazdan kalıcı olarak silinir.', 'Your listings, messages, swap history and settings are removed from this device for good.')} yes={L('Hesabımı Sil', 'Delete Account')} onYes={() => { resetNav(); deleteAccount(); }} />
    </Page>
  );
}

export function ActivityPage() {
  const s = useStore();
  return (
    <Page header={<Header title={L('Hesap Aktivitesi', 'Account Activity')} />}>
      <ul className="plain-list">
        {s.activity.map((a) => (
          <li key={a.id}><b>{show(a.text)}</b><small>{a.device}, {ago(a.at)}</small></li>
        ))}
      </ul>
    </Page>
  );
}

export function ReviewsPage() {
  const s = useStore();
  const [mine, setMine] = useState(false);
  return (
    <Page header={<Header title={L('Değerlendirmeler', 'Reviews')} />}>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={!mine} onClick={() => setMine(false)}>{L('Hakkımda', 'About me')}</button>
        <button role="tab" aria-selected={mine} onClick={() => setMine(true)}>{L('Yazdıklarım', 'Written by me')}</button>
      </div>
      <ReviewList items={s.reviews.filter((r) => (mine ? r.by === 'me' : r.about === 'me'))} />
    </Page>
  );
}

export function FaqPage() {
  const [open, setOpen] = useState(-1);
  return (
    <Page header={<Header title={L('Sıkça Sorulan Sorular', 'FAQ')} />}>
      <div className="faq">
        {FAQ().map(([q, a], i) => (
          <div key={i} className={open === i ? 'open' : ''}>
            <button aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<ChevronDown size={20} aria-hidden /></button>
            {open === i && <p>{a}</p>}
          </div>
        ))}
      </div>
    </Page>
  );
}

export function PasswordPage() {
  const [old, setOld] = useState('');
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const save = async () => {
    if (!(await passwordMatches(old))) return setError(L('Şu anki şifren yanlış.', 'Your current password is wrong.'));
    if (!strongPassword(a)) return setError(L('Yeni şifren kurallara uymuyor.', 'Your new password does not follow the rules.'));
    if (a === old) return setError(L('Yeni şifre eskisiyle aynı olamaz.', 'The new password must be different.'));
    if (a !== b) return setError(L('Yeni şifreler aynı değil.', 'The new passwords do not match.'));
    setError('');
    await setPassword(a);
    setDone(true);
  };
  return (
    <Page header={<Header title={L('Şifremi Değiştir', 'Change Password')} />} foot={<button className="btn" onClick={save}>{L('Şifreyi Güncelle', 'Update Password')}</button>}>
      <div className="edit">
        <Field label={L('Şu anki şifre', 'Current password')} type="password" autoComplete="off" value={old} onChange={setOld} />
        <Field label={L('Yeni şifre', 'New password')} type="password" autoComplete="off" maxLength={20} value={a} onChange={setA} />
        <Rules value={a} />
        <Field label={L('Yeni şifre tekrar', 'New password again')} type="password" autoComplete="off" maxLength={20} value={b} onChange={setB} onEnter={save} />
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
      <Done open={done} title={L('Şifre güncellendi', 'Password updated')} onClose={leave} />
    </Page>
  );
}

export function LanguagePage() {
  const s = useStore();
  const all: [Lang, string][] = [['tr', 'Türkçe'], ['en', 'English']];
  return (
    <Page header={<Header title={L('Dil Seçenekleri', 'Language')} />}>
      <div className="menu" role="radiogroup" aria-label={L('Dil', 'Language')}>
        {all.map(([id, name]) => (
          <button key={id} className="row" role="radio" aria-checked={s.lang === id} onClick={() => changeLang(id)}>
            <span className="row-text"><b lang={id}>{name}</b></span>
            {s.lang === id && <Check size={22} className="mark-ok" />}
          </button>
        ))}
      </div>
    </Page>
  );
}

export const AboutPage = () => (
  <Page header={<Header title={L('Hakkımızda', 'About')} />}>
    <div className="prose">
      <img className="about-logo" src="./logo.png" alt="UniPazar" width={150} height={150} />
      <p>{L('UniPazar, Hacettepe öğrencilerinin kullanmadıkları eşyaları kampüste satması ve takas etmesi için tasarlandı. Amaç, dönem sonunda atılan kitap, lamba ve bisikletlerin yeni bir sahibi olması.', 'UniPazar was designed so Hacettepe students can sell and swap things they no longer use on campus. The goal is a new owner for the books, lamps and bikes that are thrown away at the end of term.')}</p>
      <p>{L('Arayüz ve kullanıcı deneyimi tasarımı ile uygulama Barış Değirmenci’ye ait.', 'Interface, user experience and app by Barış Değirmenci.')}</p>
      <p>{L('Bu bir portfolyo demosudur, Hacettepe Üniversitesi ile resmi bir bağı yoktur. İlanlar ve kişiler örnektir, ürün görselleri bu proje için hazırlandı.', 'This is a portfolio demo with no official link to Hacettepe University. Listings and people are samples, the product pictures were made for this project.')}</p>
      <p className="muted">{L('Sürüm', 'Version')} 1.0.0</p>
    </div>
  </Page>
);
