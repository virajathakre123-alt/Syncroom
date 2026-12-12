import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: { extend: { colors: { ink: '#09090D', panel: '#111119', line: '#262632', muted: '#9292A3', accent: '#B69CFF' }, boxShadow: { glow: '0 0 70px rgba(164,132,255,.16)' } } },
  plugins: [require('@tailwindcss/typography')]
};
export default config;
