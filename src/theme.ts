import { StatusBar, Style } from '@capacitor/status-bar';
import { getState, subscribe } from './store';
import { isNative } from './native';

export type Theme = 'auto' | 'light' | 'dark';

const media = window.matchMedia('(prefers-color-scheme: dark)');

export const isDark = () => {
  const t = getState().theme;
  return t === 'dark' || (t === 'auto' && media.matches);
};

let applied: boolean | null = null;

/** Put the chosen theme on <html> and match the browser bar / Android status-bar icons to it. */
function apply() {
  const dark = isDark();
  if (dark === applied) return;
  applied = dark;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0F1A14' : '#D9EDDF');
  // Style.Dark = light icons for a dark background.
  if (isNative) StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {});
}

export function initTheme() {
  apply();
  subscribe(apply);
  media.addEventListener('change', apply);
}
