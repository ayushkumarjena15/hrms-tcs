const SMALL = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const UNITS = [[10000000, 'crore'], [100000, 'lakh'], [1000, 'thousand'], [100, 'hundred']];

function spell(n) {
  if (n < 20) return SMALL[n];
  const [size, name] = UNITS.find(([unit]) => n >= unit) || [10];
  const rest = n % size;
  const count = Math.floor(n / size);
  if (!name) return TENS[count] + (rest ? `-${SMALL[rest]}` : '');
  return `${spell(count)} ${name}${rest ? ` ${spell(rest)}` : ''}`;
}

/** 126709 -> "One lakh twenty-six thousand seven hundred nine rupees only" */
export function amountInWords(value) {
  const words = spell(Math.max(0, Math.round(Number(value) || 0)));
  return `${words[0].toUpperCase()}${words.slice(1)} rupees only`;
}
