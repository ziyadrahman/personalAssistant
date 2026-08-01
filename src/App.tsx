import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { StoreProvider } from './store/store';
import { Sidebar } from './components/Sidebar';
import { CommandPalette } from './components/CommandPalette';
import { Dashboard } from './pages/Dashboard';
import { BrainDump } from './pages/BrainDump';
import { TodaysPlan } from './pages/TodaysPlan';
import { EveningPlanning } from './pages/EveningPlanning';
import { TomorrowsPlan } from './pages/TomorrowsPlan';
import { WorkMode } from './pages/WorkMode';
import { History } from './pages/History';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';

function Shell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const pendingG = useRef(false);
  const fullscreen = location.pathname === '/work';

  const openPalette = useCallback(() => setPaletteOpen(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
      target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (typing) return;

      if (pendingG.current) {
        const map: Record<string, string> = {
          d: '/',
          b: '/brain-dump',
          t: '/today',
          e: '/evening',
          m: '/tomorrow',
          w: '/work',
          h: '/history',
          a: '/analytics',
          s: '/settings'
        };
        const to = map[e.key.toLowerCase()];
        pendingG.current = false;
        if (to) {
          e.preventDefault();
          navigate(to);
        }
        return;
      }
      if (e.key.toLowerCase() === 'g') {
        pendingG.current = true;
        window.setTimeout(() => pendingG.current = false, 1200);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  return (
    <div className="relative flex h-full min-h-full w-full bg-canvas font-sans text-ink selection:bg-accent/30 selection:text-white">
      {/* Subtle, calm atmospheric cosmic glow background layers */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-40">
        <div className="absolute -top-[20%] left-1/2 -translate-x-1/2 h-[500px] w-[800px] rounded-full bg-gradient-to-b from-purple-900/20 via-indigo-900/10 to-transparent blur-[120px]" />
        <div className="absolute top-[60%] -right-[10%] h-[400px] w-[600px] rounded-full bg-gradient-to-tl from-sky-900/15 via-purple-950/10 to-transparent blur-[140px]" />
      </div>

      <div className="relative z-10 flex h-full min-h-full w-full">
        {!fullscreen && <Sidebar onOpenPalette={openPalette} />}
        <main className="min-w-0 flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/brain-dump" element={<BrainDump />} />
            <Route path="/today" element={<TodaysPlan />} />
            <Route path="/evening" element={<EveningPlanning />} />
            <Route path="/tomorrow" element={<TomorrowsPlan />} />
            <Route path="/work" element={<WorkMode />} />
            <Route path="/history" element={<History />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );

}

export function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </StoreProvider>);

}