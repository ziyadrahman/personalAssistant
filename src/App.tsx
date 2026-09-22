import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CommandIcon, MenuIcon, XIcon } from 'lucide-react';
import { StoreProvider, useStore } from './store/store';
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
import { RemoteJobs } from './pages/RemoteJobs';

function Shell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = useStore();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pendingG = useRef(false);
  const fullscreen = location.pathname === '/work';

  const openPalette = useCallback(() => setPaletteOpen(true), []);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target && (
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable
        );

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
          r: '/remote-jobs',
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
        window.setTimeout(() => (pendingG.current = false), 1200);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  return (
    <div className="relative flex h-full min-h-full w-full flex-col md:flex-row bg-canvas font-sans text-ink selection:bg-accent/30 selection:text-white">
      {/* Subtle, calm atmospheric cosmic glow background layers */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-40">
        <div className="absolute -top-[20%] left-1/2 -translate-x-1/2 h-[500px] w-[800px] rounded-full bg-gradient-to-b from-purple-900/20 via-indigo-900/10 to-transparent blur-[120px]" />
        <div className="absolute top-[60%] -right-[10%] h-[400px] w-[600px] rounded-full bg-gradient-to-tl from-sky-900/15 via-purple-950/10 to-transparent blur-[140px]" />
      </div>

      {/* Mobile Top Header */}
      {!fullscreen && (
        <header className="sticky top-0 z-30 flex md:hidden items-center justify-between border-b border-white/[0.08] bg-[#0E0F17]/90 backdrop-blur-xl px-4 py-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 text-[13px] font-semibold text-white shadow-[0_0_12px_rgba(139,92,246,0.35)] border border-violet-400/30">
              {settings.userName.slice(0, 1)}
            </div>
            <div>
              <p className="text-[13px] font-medium leading-tight text-ink">{settings.userName}</p>
              <p className="text-[10px] leading-tight text-ink-faint">Execution System</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={openPalette}
              aria-label="Open Command Palette"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-300 active:scale-95 transition-transform">
              <CommandIcon size={14} />
            </button>
            <button
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-300 active:scale-95 transition-transform">
              {mobileNavOpen ? <XIcon size={16} /> : <MenuIcon size={16} />}
            </button>
          </div>
        </header>
      )}

      {/* Mobile Drawer Overlay */}
      <AnimatePresence>
        {mobileNavOpen && !fullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 flex md:hidden bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}>
            <motion.div
              initial={{ x: -270 }}
              animate={{ x: 0 }}
              exit={{ x: -270 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="h-full">
              <Sidebar
                onOpenPalette={openPalette}
                onItemClick={() => setMobileNavOpen(false)}
                className="w-[270px] h-full shadow-2xl"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 flex h-full min-h-full w-full flex-1 overflow-hidden">
        {!fullscreen && <Sidebar onOpenPalette={openPalette} className="hidden md:flex" />}
        <main className="min-w-0 flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/brain-dump" element={<BrainDump />} />
            <Route path="/today" element={<TodaysPlan />} />
            <Route path="/evening" element={<EveningPlanning />} />
            <Route path="/tomorrow" element={<TomorrowsPlan />} />
            <Route path="/work" element={<WorkMode />} />
            <Route path="/remote-jobs" element={<RemoteJobs />} />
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