export function detectDemoMode(): boolean {
  if (typeof window === 'undefined') return false;
  const val = new URLSearchParams(window.location.search).get('demo');
  return val === 'true' || val === '1';
}

export const IS_DEMO_MODE = detectDemoMode();
