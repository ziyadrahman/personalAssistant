export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#0B0C10',
        surface: 'rgba(18, 20, 29, 0.65)',
        surfaceElevated: 'rgba(24, 27, 40, 0.85)',
        line: 'rgba(255, 255, 255, 0.08)',
        lineStrong: 'rgba(255, 255, 255, 0.14)',
        ink: {
          DEFAULT: '#F8FAFC',
          soft: '#CBD5E1',
          muted: '#94A3B8',
          faint: '#64748B',
        },
        accent: {
          DEFAULT: '#A78BFA',
          hover: '#C4B5FD',
          soft: 'rgba(167, 139, 250, 0.12)',
          line: 'rgba(167, 139, 250, 0.35)',
        },
        cosmic: {
          blue: '#38BDF8',
          purple: '#8B5CF6',
          indigo: '#6366F1',
          navy: '#0F172A',
        },
        signal: {
          critical: '#F87171',
          criticalSoft: 'rgba(239, 68, 68, 0.14)',
          high: '#FBBF24',
          highSoft: 'rgba(245, 158, 11, 0.14)',
          medium: '#60A5FA',
          mediumSoft: 'rgba(59, 130, 246, 0.14)',
          low: '#94A3B8',
          lowSoft: 'rgba(148, 163, 184, 0.12)',
          done: '#34D399',
          doneSoft: 'rgba(16, 185, 129, 0.14)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 8px 32px 0 rgba(0, 0, 0, 0.36), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)',
        lift: '0 16px 40px -8px rgba(0, 0, 0, 0.6), 0 0 20px 0 rgba(167, 139, 250, 0.08), inset 0 1px 0 0 rgba(255, 255, 255, 0.12)',
        pop: '0 25px 60px -12px rgba(0, 0, 0, 0.85), 0 0 35px 0 rgba(167, 139, 250, 0.15), inset 0 1px 0 0 rgba(255, 255, 255, 0.16)',
        glow: '0 0 25px -5px rgba(167, 139, 250, 0.35)',
      },
      borderRadius: {
        xl: '14px',
        '2xl': '18px',
        '3xl': '24px',
      },
    },
  },
  plugins: [],
}
