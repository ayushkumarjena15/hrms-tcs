/** An error whose message is safe to show to the person using the site. */
export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}
