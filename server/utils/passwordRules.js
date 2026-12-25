const MIN_LENGTH = 10;

/** Rules for every new password. The same list is in the server and client folders: change both together. */
export const PASSWORD_RULES = [
  { id: 'length', label: `At least ${MIN_LENGTH} characters`, test: (p) => p.length >= MIN_LENGTH },
  { id: 'upper', label: 'One capital letter (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'One small letter (a-z)', test: (p) => /[a-z]/.test(p) },
  { id: 'number', label: 'One number (0-9)', test: (p) => /[0-9]/.test(p) },
  { id: 'symbol', label: 'One symbol (like @ # $ !)', test: (p) => /[^A-Za-z0-9\s]/.test(p) },
];
