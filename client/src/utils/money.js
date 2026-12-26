const digits = (value) => Math.abs(Math.round(value || 0)).toLocaleString('en-IN');
const sign = (value) => (Math.round(value || 0) < 0 ? '−' : '');

/** 129397 -> "₹1,29,397" */
export const rupees = (value) => `${sign(value)}₹${digits(value)}`;
/** 129397 -> "1,29,397" */
export const plain = (value) => `${sign(value)}${digits(value)}`;
