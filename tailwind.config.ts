import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: { extend: { colors: { cobalt: '#1240e0' }, fontFamily: { display: ['Space Grotesk', 'Inter', 'sans-serif'], sans: ['Inter', 'system-ui', 'sans-serif'] } } },
  // Ansible inventory text like [all:vars] in the simulators looks like an arbitrary Tailwind property
  blocklist: ['[all:vars]'],
  plugins: [],
};
export default config;
