import { useState } from 'preact/hooks';
import { CLASSES, t } from '../i18n';
import { getState, setState, signIn, type User } from '../store';
import { SUBJECTS } from '../content';
import { Header, Icon, Logo, go } from '../components/ui';

export function Onboarding() {
  const [step, setStep] = useState<'welcome' | 'lang' | 'signup'>('welcome');
  if (step === 'welcome') return <Welcome next={() => setStep('lang')} />;
  if (step === 'lang') return <Language next={() => setStep('signup')} />;
  return <SignUp />;
}

function Welcome({ next }: { next: () => void }) {
  return (
    <main class="center">
      <Logo size={112} />
      <h1>{t('welcome')}</h1>
      <p class="lead">{t('tagline')}</p>
      <p class="note">{t('forAll')}</p>
      <div class="spacer" />
      <button class="btn" onClick={next}>
        {t('getStarted')}
      </button>
    </main>
  );
}

function Language({ next }: { next: () => void }) {
  const lang = getState().lang;
  const opt = (id: 'en' | 'sw', label: string) => (
    <button class={`choice ${lang === id ? 'on' : ''}`} aria-pressed={lang === id} onClick={() => setState({ lang: id })}>
      {label}
      {lang === id && <Icon name="check" />}
    </button>
  );
  return (
    <main class="center">
      <Logo size={72} />
      <h1 style={{ fontSize: 22, marginBottom: 24 }}>{t('chooseLang')}</h1>
      {opt('en', 'English')}
      {opt('sw', 'Kiswahili')}
      <div class="spacer" />
      <button class="btn" onClick={next}>
        {t('continue')}
      </button>
    </main>
  );
}

function SignUp() {
  return <AccountForm title={t('signUp')} submitLabel={t('createAccount')} onDone={() => go('home')} />;
}

/** Shared by sign-up and Edit Profile. */
export function AccountForm(props: { initial?: User; title: string; submitLabel: string; back?: boolean; onDone: () => void }) {
  const lang = getState().lang;
  const init = props.initial;
  const [f, setF] = useState({ name: init?.name ?? '', school: init?.school ?? '', cls: init?.cls ?? '', email: init?.email ?? '' });
  const [subjects, setSubjects] = useState<string[]>(init?.subjects ?? []);
  const [tried, setTried] = useState(false);

  const errs = {
    name: !f.name.trim() ? t('required') : '',
    school: !f.school.trim() ? t('required') : '',
    cls: !f.cls ? t('required') : '',
    email: !/^\S+@\S+\.\S+$/.test(f.email.trim()) ? t('badEmail') : '',
    subjects: subjects.length ? '' : t('pickSubject'),
  };
  const valid = Object.values(errs).every((e) => !e);

  const submit = (e: Event) => {
    e.preventDefault();
    setTried(true);
    if (!valid) return;
    const user = { name: f.name.trim(), school: f.school.trim(), cls: f.cls, email: f.email.trim(), subjects };
    // New sign-up may be a returning learner: restore their saved progress. Editing the profile just updates it.
    if (props.initial) setState({ user });
    else signIn(user);
    props.onDone();
  };

  const input = (key: 'name' | 'school' | 'email', type: 'text' | 'email' = 'text', auto = '') => (
    <label class="field">
      <span>{t(key)}</span>
      <input
        class="input"
        type={type as 'text'}
        autoComplete={auto}
        value={f[key]}
        onInput={(e) => setF({ ...f, [key]: (e.target as HTMLInputElement).value })}
      />
      {tried && errs[key] && <small class="err">{errs[key]}</small>}
    </label>
  );

  return (
    <main class="page no-nav">
      <Header title={props.title} back={props.back} />
      <form onSubmit={submit} noValidate>
        {input('name', 'text', 'name')}
        {input('school', 'text', 'organization')}
        <label class="field">
          <span>{t('class')}</span>
          <select class="input" value={f.cls} onChange={(e) => setF({ ...f, cls: (e.target as HTMLSelectElement).value })}>
            <option value="">{t('chooseClass')}</option>
            {CLASSES.map((c) => (
              <option value={c.id}>{c[lang]}</option>
            ))}
          </select>
          {tried && errs.cls && <small class="err">{errs.cls}</small>}
        </label>
        {input('email', 'email', 'email')}
        <div class="field">
          <span>{t('subjectsInterested')}</span>
          <div class="chips">
            {SUBJECTS.map((s) => {
              const on = subjects.includes(s.id);
              return (
                <button
                  type="button"
                  class={`chip ${on ? 'on' : ''}`}
                  aria-pressed={on}
                  onClick={() => setSubjects(on ? subjects.filter((x) => x !== s.id) : [...subjects, s.id])}
                >
                  {s[lang]}
                </button>
              );
            })}
          </div>
          {tried && errs.subjects && <small class="err">{errs.subjects}</small>}
        </div>
        <button class="btn" type="submit">
          {props.submitLabel}
        </button>
        <p class="note" style={{ textAlign: 'center' }}>
          {t('savedOnPhone')}
        </p>
      </form>
    </main>
  );
}
