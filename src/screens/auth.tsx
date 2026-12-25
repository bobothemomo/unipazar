import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { L } from '../i18n';
import { useBackClose } from '../nav';
import { enterDemo, getState, MAIL, mutate, passwordMatches, register, setPassword, showBanner, signIn, strongPassword, useStore } from '../store';
import { Done, Field, Sheet, SheetHead, Wordmark } from '../ui';
import { Rules } from './profile';
import { TermsText } from './texts';

const SLIDES = [
  { img: './tanitim-1.webp', top: '#95dbf4', title: () => L('Kampüsünde alışveriş başlasın', 'Start trading on your campus'), text: () => L('İkinci el eşya alışverişi artık kampüsünün içinde, güvenli ve kolay.', 'Second-hand shopping is now inside your campus, safe and easy.') },
  { img: './tanitim-2.webp', top: '#95dbf4', title: () => L('Tasarruf et, cebini koru', 'Save money'), text: () => L('Ürünlerine yeni sahipler bul, cebini koru.', 'Find new owners for your things and spend less.') },
  { img: './tanitim-3.webp', top: '#8bd7f1', title: () => L('Gerçek üniversite topluluğu', 'A real university community'), text: () => L('Üniversite e-postanla giriş yap, UniPazar topluluğuna katıl.', 'Sign in with your university e-mail and join the UniPazar community.') },
];

export function Splash() {
  return (
    <div className="splash">
      <img src="./logo.png" alt="UniPazar" width={300} height={300} />
    </div>
  );
}

export function Onboarding() {
  const [at, setAt] = useState(0);
  const finish = () => mutate((s) => (s.onboarded = true));
  const start = useRef(0);
  useBackClose(at > 0, () => setAt(at - 1));
  const s = SLIDES[at];
  return (
    <div
      className="onboard"
      onTouchStart={(e) => (start.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - start.current;
        if (dx < -50 && at < SLIDES.length - 1) setAt(at + 1);
        if (dx > 50 && at > 0) setAt(at - 1);
      }}
    >
      <button className="skip" onClick={finish}>
        {L('Geç', 'Skip')}
      </button>
      <div className="onboard-sky" style={{ background: `linear-gradient(#5bc5ec, ${s.top})` }} />
      <img key={at} className="onboard-img" src={s.img} alt="" width={933} height={804} />
      <div className="onboard-body">
        <h1>{s.title()}</h1>
        <p>{s.text()}</p>
        <div className="onboard-foot">
          <span className="dots" role="img" aria-label={L(`${at + 1}. sayfa, toplam 3`, `Page ${at + 1} of 3`)}>
            {SLIDES.map((_, i) => (
              <i key={i} className={i === at ? 'on' : ''} />
            ))}
          </span>
          <button className="btn slim" onClick={() => (at < SLIDES.length - 1 ? setAt(at + 1) : finish())}>
            {at < SLIDES.length - 1 ? L('İleri', 'Next') : L('Başla', 'Start')}
          </button>
        </div>
      </div>
    </div>
  );
}

type Step = 'welcome' | 'signup' | 'signin' | 'forgot' | 'code' | 'reset' | 'twofactor';
const BACK: Partial<Record<Step, Step>> = { signup: 'welcome', signin: 'welcome', forgot: 'signin', code: 'forgot', reset: 'signin', twofactor: 'signin' };
const mailError = () => L('Lütfen geçerli bir e-posta adresi giriniz.', 'Please enter a valid e-mail address.');

export function Auth() {
  const [step, setStep] = useState<Step>('welcome');
  const [email, setEmail] = useState('');
  const prev = BACK[step];
  useBackClose(!!prev, () => prev && setStep(prev));
  return (
    <div className="auth">
      {prev ? (
        <div className="auth-top">
          <button className="icon-btn" onClick={() => setStep(prev)} aria-label={L('Geri', 'Back')}>
            <ArrowLeft size={24} />
          </button>
          <Wordmark tile />
        </div>
      ) : null}
      {step === 'welcome' && <Welcome go={setStep} />}
      {step === 'signup' && <SignUp email={email} setEmail={setEmail} go={setStep} />}
      {step === 'signin' && <SignIn email={email} setEmail={setEmail} go={setStep} />}
      {step === 'forgot' && <Forgot email={email} setEmail={setEmail} go={setStep} />}
      {step === 'code' && <Code email={email} onOk={() => setStep('reset')} mail />}
      {step === 'twofactor' && <Code email={email} onOk={signIn} />}
      {step === 'reset' && <Reset go={setStep} />}
    </div>
  );
}

function Welcome({ go }: { go: (s: Step) => void }) {
  return (
    <div className="welcome">
      <img src="./logo.png" alt="UniPazar" width={176} height={176} />
      <h1>{L('Hoş geldin Hacettepeli!', 'Welcome, Hacettepe!')}</h1>
      <p>{L('Kampüsünün ikinci el pazarı şimdi cebinde!', 'Your campus second-hand market, now in your pocket!')}</p>
      <button className="btn" onClick={() => go('signup')}>
        {L('Hesap Oluştur', 'Create Account')}
      </button>
      <button className="btn line" onClick={() => go('signin')}>
        {L('Giriş Yap', 'Sign In')}
      </button>
      <button className="link" onClick={enterDemo}>
        {L('Demo hesabıyla dene', 'Try the demo account')}
      </button>
      <DemoNote />
    </div>
  );
}
const DemoNote = () => (
  <p className="demo-note">
    {L(
      'Bu bir tasarım projesinin çalışan demosudur, Hacettepe Üniversitesi’nin resmi uygulaması değildir. Gerçek şifreni yazma. Girdiklerin yalnızca bu cihazda kalır.',
      'This is the working demo of a design project, not an official Hacettepe University app. Do not type a real password. What you enter stays on this device.',
    )}
  </p>
);

type FormProps = { email: string; setEmail: (v: string) => void; go: (s: Step) => void };

function MailField({ value, onChange, onEnter }: { value: string; onChange: (v: string) => void; onEnter?: () => void }) {
  const [left, setLeft] = useState(false);
  const ok = MAIL.test(value.trim());
  return (
    <Field
      label={L('Üniversite e-postası', 'University e-mail')}
      placeholder="isim@hacettepe.edu.tr"
      type="email"
      inputMode="email"
      autoComplete="off"
      value={value}
      onChange={onChange}
      onBlur={() => setLeft(true)}
      onEnter={onEnter}
      ok={ok}
      error={left && value && !ok ? mailError() : null}
      hint={ok ? undefined : L('hacettepe.edu.tr ile biten bir adres', 'An address ending in hacettepe.edu.tr')}
    />
  );
}

function SignUp({ email, setEmail, go }: FormProps) {
  const [password, setPw] = useState('');
  const [name, setName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!MAIL.test(email.trim())) return setError(mailError());
    if (!strongPassword(password)) return setError(L('Şifren kurallara uymuyor.', 'Your password does not follow the rules.'));
    if (name.trim().length < 3) return setError(L('Adını ve soyadını yaz.', 'Enter your full name.'));
    if (!agreed) return setError(L('Devam etmek için koşulları kabul etmelisin.', 'You need to accept the terms to continue.'));
    setError('');
    setBusy(true);
    await register(email.trim().toLowerCase(), name.trim(), password);
    setBusy(false);
    setDone(true);
  };
  return (
    <div className="auth-form">
      <h1>{L('Kaydol', 'Sign Up')}</h1>
      <MailField value={email} onChange={setEmail} />
      <Field label={L('Şifre', 'Password')} type="password" autoComplete="off" maxLength={20} value={password} onChange={setPw} />
      {password && <Rules value={password} />}
      <Field label={L('Ad Soyad', 'Full Name')} value={name} onChange={setName} autoComplete="off" maxLength={40} onEnter={submit} />
      <div className="agree">
        <input id="agree" type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>
          <button className="link inline" onClick={() => setTerms(true)}>
            {L('Şartlar ve Koşulları', 'Terms and Conditions')}
          </button>
          <label htmlFor="agree">{L(' okudum, kabul ediyorum', ', I have read and accept them')}</label>
        </span>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn" onClick={submit} disabled={busy}>
        {L('Kaydol', 'Sign Up')}
      </button>
      <p className="switch">
        {L('Hesabın var mı? ', 'Already have an account? ')}
        <button className="link inline" onClick={() => go('signin')}>
          {L('Giriş Yap', 'Sign In')}
        </button>
      </p>
      <DemoNote />
      <Sheet open={terms} onClose={() => setTerms(false)} title={L('Şartlar ve Koşullar', 'Terms and Conditions')}>
        <SheetHead title={L('Şartlar ve Koşullar', 'Terms and Conditions')} onClose={() => setTerms(false)} />
        <TermsText />
        <button className="btn" onClick={() => { setAgreed(true); setTerms(false); }}>
          {L('Kabul Et', 'Accept')}
        </button>
      </Sheet>
      <Done open={done} title={L('Kayıt Başarılı', 'You are signed up')} text={L('Kampüs pazarına hoş geldin.', 'Welcome to the campus market.')} onClose={signIn} />
    </div>
  );
}

function SignIn({ email, setEmail, go }: FormProps) {
  const s = useStore();
  const [password, setPw] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const known = s.account;
  const submit = async () => {
    const mail = email.trim().toLowerCase();
    if (!MAIL.test(mail)) return setError(mailError());
    if (!known || known.email !== mail) return setError(L('Bu cihazda bu adresle açılmış bir hesap yok. Önce kaydol.', 'There is no account with this address on this device. Sign up first.'));
    if (known.demo) return enterDemo();
    if (!(await passwordMatches(password))) return setError(L('Şifre yanlış.', 'Wrong password.'));
    setError('');
    if (s.settings.twoFactor) return go('twofactor');
    setDone(true);
  };
  return (
    <div className="auth-form">
      <h1>{L('Giriş Yap', 'Sign In')}</h1>
      <MailField value={email} onChange={setEmail} />
      <Field label={L('Şifre', 'Password')} type="password" autoComplete="off" value={password} onChange={setPw} onEnter={submit} />
      <button className="link right" onClick={() => go('forgot')}>
        {L('Şifreni mi unuttun?', 'Forgot your password?')}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn" onClick={submit}>
        {L('Giriş Yap', 'Sign In')}
      </button>
      <p className="switch">
        {L('Hesabın yok mu? ', 'No account yet? ')}
        <button className="link inline" onClick={() => go('signup')}>
          {L('Kaydol', 'Sign Up')}
        </button>
      </p>
      <DemoNote />
      <Done open={done} title={L('Giriş Başarılı', 'Signed in')} onClose={signIn} />
    </div>
  );
}

function Forgot({ email, setEmail, go }: FormProps) {
  const [error, setError] = useState('');
  const submit = () => {
    const mail = email.trim().toLowerCase();
    const a = getState().account;
    if (!MAIL.test(mail)) return setError(mailError());
    if (!a || a.demo || a.email !== mail) return setError(L('Bu cihazda bu adresle açılmış bir hesap yok.', 'There is no account with this address on this device.'));
    go('code');
  };
  return (
    <div className="auth-form">
      <h1>{L('Şifreni mi unuttun?', 'Forgot your password?')}</h1>
      <p className="lead">{L('Hesabının e-postasını yaz, sana 4 haneli bir kod verelim.', 'Enter your account e-mail and we will give you a 4-digit code.')}</p>
      <MailField value={email} onChange={setEmail} onEnter={submit} />
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn" onClick={submit}>
        {L('Kod Gönder', 'Send Code')}
      </button>
    </div>
  );
}

const mask = (mail: string) => mail.replace(/^(.)(.*)@/, (_, a, b) => `${a}${'*'.repeat(Math.max(3, b.length))}@`);

function Code({ email, onOk, mail = false }: { email: string; onOk: () => void; mail?: boolean }) {
  const [digits, setDigits] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const code = useRef('');
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const send = () => {
    code.current = String(1000 + Math.floor(Math.random() * 9000));
    setDigits(['', '', '', '']);
    setError('');
    boxes.current[0]?.focus();
    showBanner({
      kind: 'code', sticky: true,
      title: mail ? L('Örnek e-posta: Şifre sıfırlama', 'Sample e-mail: Password reset') : L('Örnek e-posta: Giriş kodu', 'Sample e-mail: Sign-in code'),
      text: L(`Kodun: ${code.current}`, `Your code: ${code.current}`),
    });
  };
  useEffect(() => {
    send();
    return () => showBanner(null);
  }, []);
  const check = (all: string[]) => {
    if (all.join('').length < 4) return setError(L('4 haneli kodu gir.', 'Enter the 4-digit code.'));
    if (all.join('') === code.current) return onOk();
    setError(L('Kod yanlış, tekrar dene.', 'Wrong code, try again.'));
    setDigits(['', '', '', '']);
    boxes.current[0]?.focus();
  };
  const type = (i: number, v: string) => {
    const only = v.replace(/\D/g, '');
    const next = [...digits];
    if (only.length > 1) only.slice(0, 4).split('').forEach((d, k) => (next[Math.min(3, i + k)] = d));
    else next[i] = only;
    setDigits(next);
    setError('');
    if (only) boxes.current[Math.min(3, i + only.length)]?.focus();
    if (next.every(Boolean)) check(next);
  };
  return (
    <div className="auth-form centre">
      <h1>{L('4 Haneli Kodu Girin', 'Enter the 4-Digit Code')}</h1>
      <p className="lead">{L(`E-postana (${mask(email)}) gelen 4 haneli kodu gir.`, `Enter the 4-digit code sent to your e-mail (${mask(email)}).`)}</p>
      <div className="code">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => { boxes.current[i] = el; }}
            value={d}
            inputMode="numeric"
            autoComplete="off"
            aria-label={L(`${i + 1}. hane`, `Digit ${i + 1}`)}
            onChange={(e) => type(i, e.target.value)}
            onFocus={(e) => e.target.select()}
            onKeyDown={(e) => e.key === 'Backspace' && !digits[i] && boxes.current[i - 1]?.focus()}
          />
        ))}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <p className="switch">
        {L('E-posta almadın mı? ', 'No e-mail? ')}
        <button className="link inline" onClick={send}>
          {L('Kodu tekrar gönder', 'Send the code again')}
        </button>
      </p>
      <button className="btn" onClick={() => check(digits)}>
        {L('Devam Et', 'Continue')}
      </button>
      <p className="demo-note">{L('Demo gerçek e-posta göndermez, kod ekranın üstünde görünür.', 'The demo sends no real e-mail, the code appears at the top of the screen.')}</p>
    </div>
  );
}

function Reset({ go }: { go: (s: Step) => void }) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const submit = async () => {
    if (!strongPassword(a)) return setError(L('Şifren kurallara uymuyor.', 'Your password does not follow the rules.'));
    if (a !== b) return setError(L('Şifreler aynı değil.', 'The passwords do not match.'));
    await setPassword(a);
    setDone(true);
  };
  return (
    <div className="auth-form">
      <h1>{L('Yeni Şifre Belirle', 'Set a New Password')}</h1>
      <Field label={L('Yeni şifre', 'New password')} type="password" autoComplete="off" maxLength={20} value={a} onChange={setA} />
      <Rules value={a} />
      <Field label={L('Yeni şifre tekrar', 'New password again')} type="password" autoComplete="off" maxLength={20} value={b} onChange={setB} ok={!!b && a === b} onEnter={submit} />
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn" onClick={submit}>
        {L('Şifreyi Güncelle', 'Update Password')}
      </button>
      <Done open={done} title={L('Şifre güncellendi', 'Password updated')} text={L('Yeni şifrenle giriş yapabilirsin.', 'You can sign in with your new password.')} onClose={() => go('signin')} />
    </div>
  );
}
