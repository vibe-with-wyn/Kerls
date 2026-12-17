import { createContext, useCallback, useContext, useState } from 'react';
import { PORTFOLIO_DATA, PortfolioData } from '../data/catalog';

const DRAFT_STORAGE_KEY = 'kerls_portal_preview_draft';

function loadInitialPortfolio(): PortfolioData {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PortfolioData;
    }
  } catch {
    // Ignore storage parse failures
  }
  return PORTFOLIO_DATA;
}

interface PortfolioContextValue {
  data: PortfolioData;
  hasDraft: boolean;
  setPreviewDraft: (next: PortfolioData) => void;
  clearPreviewDraft: () => void;
}

const PortfolioContext = createContext<PortfolioContextValue>({
  data: PORTFOLIO_DATA,
  hasDraft: false,
  setPreviewDraft: () => {},
  clearPreviewDraft: () => {},
});

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PortfolioData>(() => loadInitialPortfolio());
  const [hasDraft, setHasDraft] = useState<boolean>(() => {
    try {
      return Boolean(window.sessionStorage.getItem(DRAFT_STORAGE_KEY));
    } catch {
      return false;
    }
  });

  const setPreviewDraft = useCallback((next: PortfolioData) => {
    setData(next);
    setHasDraft(true);
    try {
      window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }, []);

  const clearPreviewDraft = useCallback(() => {
    setData(PORTFOLIO_DATA);
    setHasDraft(false);
    try {
      window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <PortfolioContext.Provider value={{ data, hasDraft, setPreviewDraft, clearPreviewDraft }}>
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  return useContext(PortfolioContext);
}
