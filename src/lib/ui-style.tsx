'use client';

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from 'react';

export type UiStyle = 'glass' | 'solid';

const STORAGE_KEY = 'ironlens-ui-style';
const CHANGE_EVENT = 'ironlens-ui-style-change';

function subscribeUiStyle(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function getUiStyleSnapshot(): UiStyle {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'solid' ? 'solid' : 'glass';
  } catch {
    return 'glass';
  }
}

function getServerUiStyleSnapshot(): UiStyle {
  return 'glass';
}

interface UiStyleContextValue {
  uiStyle: UiStyle;
  setUiStyle: (next: UiStyle) => void;
  toggleUiStyle: () => void;
}

const UiStyleContext = createContext<UiStyleContextValue>({
  uiStyle: 'glass',
  setUiStyle: () => {},
  toggleUiStyle: () => {},
});

export function UiStyleProvider({ children }: { children: React.ReactNode }) {
  const uiStyle = useSyncExternalStore(
    subscribeUiStyle,
    getUiStyleSnapshot,
    getServerUiStyleSnapshot
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-ui-style', uiStyle);
  }, [uiStyle]);

  const setUiStyle = useCallback((next: UiStyle) => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-ui-style', next);
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, []);

  const toggleUiStyle = useCallback(() => {
    setUiStyle(uiStyle === 'glass' ? 'solid' : 'glass');
  }, [setUiStyle, uiStyle]);

  return (
    <UiStyleContext.Provider value={{ uiStyle, setUiStyle, toggleUiStyle }}>
      {children}
    </UiStyleContext.Provider>
  );
}

export function useUiStyle() {
  return useContext(UiStyleContext);
}
