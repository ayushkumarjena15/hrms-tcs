/** Sample accounts, sign-up and browser-only data. On in "npm run dev", never in a normal build. */
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE
  ? import.meta.env.VITE_DEMO_MODE === 'true'
  : import.meta.env.DEV;
