import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createPrompt } from './prompt.js';

const { values: options } = parseArgs({
  options: {
    live: { type: 'boolean', default: false },
    host: { type: 'string', default: 'smtp.gmail.com' },
    port: { type: 'string', default: '465' },
  },
});
const envName = options.live ? '.env.live' : '.env';
const envPath = fileURLToPath(new URL(`../${envName}`, import.meta.url));
const prompt = createPrompt();

/** Sends a test email from the company mailbox, then saves its settings. */
async function main() {
  if (!fs.existsSync(envPath)) throw new Error(`server/${envName} does not exist yet. Start the app once first.`);
  const user = await prompt.ask('Gmail address that sends the codes: ');
  const typed = await prompt.ask('Gmail app password (hidden while you type): ', { secret: true });
  // Google shows the app password in groups of four letters. The spaces are not part of it.
  const password = options.host === 'smtp.gmail.com' ? typed.replace(/\s+/g, '') : typed;
  if (!user || !password) throw new Error('Address or password is empty. Nothing was changed.');
  if (/['\r\n]/.test(user + password)) throw new Error("The address and password cannot contain the character '. Nothing was changed.");

  const settings = { EMAIL_HOST: options.host, EMAIL_PORT: options.port, EMAIL_USER: user, EMAIL_PASSWORD: password };
  // Set before the server code is loaded.
  Object.assign(process.env, settings);
  const { sendEmail } = await import('./mailer.js');
  await sendEmail({ to: user, subject: 'HRMS Portal: email is connected', text: 'HRMS Portal can now send verification codes from this address.' });

  const kept = fs.readFileSync(envPath, 'utf8').split(/\r?\n/).filter((line) => !/^EMAIL_(HOST|PORT|USER|PASSWORD)=/.test(line));
  const added = Object.entries(settings).map(([key, value]) => `${key}='${value}'`);
  fs.writeFileSync(envPath, `${[kept.join('\n').trimEnd(), ...added].join('\n')}\n`, { mode: 0o600 });
  console.log(`Done. A test email was sent to ${user}, and the settings are saved in server/${envName}. Restart the app now.`);
}

main()
  .catch((err) => {
    console.error(
      err.code === 'EAUTH'
        ? 'The mailbox refused this address or password. For Gmail use an app password, not your normal password. Nothing was changed.'
        : err.message
    );
    process.exitCode = 1;
  })
  .finally(prompt.close);
