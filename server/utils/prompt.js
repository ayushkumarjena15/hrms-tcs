import readline from 'node:readline';
import { Writable } from 'node:stream';

/** Asks questions in the terminal. With secret: true, nothing shows while the person types. */
export function createPrompt() {
  let hidden = false;
  // The terminal repeats what is typed through this stream.
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!hidden) process.stdout.write(chunk);
      done();
    },
  });
  const rl = readline.createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  const lines = rl[Symbol.asyncIterator]();

  return {
    async ask(question, { secret = false } = {}) {
      process.stdout.write(question);
      hidden = secret;
      const { value = '' } = await lines.next();
      hidden = false;
      if (secret) process.stdout.write('\n');
      return value.trim();
    },
    close: () => rl.close(),
  };
}
