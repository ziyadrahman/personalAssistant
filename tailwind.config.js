export default {
  content: [
  './index.html',
  './src/**/*.{js,ts,jsx,tsx}'
],
  theme: {
    extend: {
      colors: {
        canvas: '#FAFAF9',
        surface: '#FFFFFF',
        line: '#ECECE8',
        lineStrong: '#DEDED8',
        ink: {
          DEFAULT: '#191919',
          soft: '#4B4B4B',
          muted: '#8A8A85',
          faint: '#B6B6B0',
        },
        accent: {
          DEFAULT: '#5B57D1',
          hover: '#4C48C2',
          soft: '#EFEEFC',
          line: '#D6D4F6',
        },
        signal: {
          critical: '#C4453B',
          criticalSoft: '#FBEDEC',
          high: '#B4700F',
          highSoft: '#FBF3E4',
          medium: '#2F6FB0',
          mediumSoft: '#EBF2F9',
          low: '#6B7280',
          lowSoft: '#F2F2F1',
          done: '#3F7D58',
          doneSoft: '#EDF5F0',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(25,25,25,0.04), 0 0 0 1px rgba(25,25,25,0.035)',
        lift: '0 12px 36px -12px rgba(25,25,25,0.18), 0 0 0 1px rgba(25,25,25,0.05)',
        pop: '0 24px 60px -18px rgba(25,25,25,0.28), 0 0 0 1px rgba(25,25,25,0.06)',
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
