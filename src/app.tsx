import { t } from './i18n';
import { getState } from './store';
import { Icon, type IconName, go, useRoute, useStore } from './components/ui';
import { Onboarding } from './screens/Onboarding';
import { Home } from './screens/Home';
import { Study } from './screens/Study';
import { Exercise } from './screens/Exercise';
import { Profile } from './screens/Profile';

const TABS: { id: string; icon: IconName; label: () => string }[] = [
  { id: 'home', icon: 'home', label: () => t('home') },
  { id: 'study', icon: 'book', label: () => t('study') },
  { id: 'exercise', icon: 'pencil', label: () => t('exercise') },
  { id: 'profile', icon: 'user', label: () => t('profile') },
];

export function App() {
  useStore();
  const route = useRoute();
  document.documentElement.lang = getState().lang;

  if (!getState().user) return <Onboarding />;

  const tab = TABS.some((x) => x.id === route[0]) ? route[0] : 'home';
  // Hide the tab bar while taking a quiz or exam so it can't be left by accident.
  const focus = tab === 'exercise' && (route[1] === 'quiz' || route[1] === 'mock') && route[2];

  return (
    <>
      {tab === 'home' && <Home />}
      {tab === 'study' && <Study route={route} />}
      {tab === 'exercise' && <Exercise route={route} />}
      {tab === 'profile' && <Profile route={route} />}
      {!focus && (
        <nav class="tabs" aria-label="Main">
          <div class="tabs-inner">
            {TABS.map((x) => (
              <button class={`tab ${tab === x.id ? 'active' : ''}`} aria-current={tab === x.id ? 'page' : undefined} onClick={() => go(x.id)}>
                <span class="tab-pill">
                  <Icon name={x.icon} />
                </span>
                {x.label()}
              </button>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
