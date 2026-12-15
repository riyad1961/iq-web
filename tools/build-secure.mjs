// Builds the password-protected, single-file version of IQ Web for public hosting.
//
//   node tools/build-secure.mjs
//
// 1. Bundles index.html with its CSS and JavaScript into one HTML document.
// 2. Asks for a password (typed hidden, never stored) and encrypts the bundle with
//    AES-256-GCM, using a key derived by PBKDF2-SHA256 with 600,000 iterations.
// 3. Writes the unlock page plus icons and manifest to ./secure, ready to publish.
//
// Only ./secure is meant to be public. Without the password its content is unreadable.

import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { webcrypto as crypto } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'secure');
const ITERATIONS = 600000;
const MIN_PASSWORD_LENGTH = 12;

async function bundle() {
  let html = await readFile(path.join(ROOT, 'index.html'), 'utf8');
  const css = /<link rel="stylesheet" href="([^"]+)">/;
  const cssMatch = html.match(css);
  if (!cssMatch) throw new Error('Stylesheet link not found in index.html');
  const cssText = await readFile(path.join(ROOT, cssMatch[1]), 'utf8');
  html = html.replace(css, () => '<style>\n' + cssText + '\n</style>');

  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)];
  if (!scripts.length) throw new Error('No script tags found in index.html');
  for (const m of scripts) {
    const js = (await readFile(path.join(ROOT, m[1]), 'utf8')).replace(/<\/script/gi, '<\\/script');
    html = html.replace(m[0], () => '<script>\n' + js + '\n</script>');
  }
  if (/<script src=|<link rel="stylesheet"/.test(html)) throw new Error('Bundle still references external files');
  return html;
}

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    if (!stdin.isTTY) return reject(new Error('Run this in an interactive terminal so the password can be typed.'));
    process.stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false); stdin.pause(); stdin.off('data', onData);
          process.stdout.write('\n');
          return resolve(value);
        }
        if (ch === '\u0003') { stdin.setRawMode(false); process.stdout.write('\n'); process.exit(1); }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function getPassword() {
  // IQWEB_PASSWORD exists for automated checks only. Prefer the hidden prompt.
  if (process.env.IQWEB_PASSWORD) return process.env.IQWEB_PASSWORD;
  const first = await readHidden('Choose a password (at least ' + MIN_PASSWORD_LENGTH + ' characters): ');
  const second = await readHidden('Type it again: ');
  if (first !== second) throw new Error('The two passwords do not match.');
  return first;
}

const b64 = (bytes) => Buffer.from(bytes).toString('base64');

async function encrypt(plaintext, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const passwordKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    passwordKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext));
  // Round-trip check before anything is written.
  const back = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext));
  if (back !== plaintext) throw new Error('Encryption self-check failed.');
  return { salt: b64(salt), iv: b64(iv), ciphertext: b64(new Uint8Array(ciphertext)) };
}

const MANIFEST = {
  name: 'IQ Web',
  short_name: 'IQ Web',
  description: 'Password-protected reasoning test.',
  id: './',
  start_url: './?app=1',
  scope: './',
  display: 'standalone',
  orientation: 'any',
  background_color: '#f5f6fa',
  theme_color: '#4338ca',
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }
  ]
};

const README = `# Secure IQ Web

This public deployment contains only an encrypted copy of the app. The password is not stored in this repository or sent over the network.

The original source and its history remain in a separate private repository.
`;

async function main() {
  const app = await bundle();
  const password = await getPassword();
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error('Password too short. The encrypted file is public, so anyone can try guesses offline; use at least ' +
      MIN_PASSWORD_LENGTH + ' characters.');
  }
  const enc = await encrypt(app, password);

  const template = await readFile(path.join(ROOT, 'tools', 'unlock-template.html'), 'utf8');
  const page = template
    .replace('{{ITERATIONS}}', String(ITERATIONS))
    .replace('{{SALT}}', enc.salt)
    .replace('{{IV}}', enc.iv)
    .replace('{{CIPHERTEXT}}', () => enc.ciphertext);
  if (page.includes('{{')) throw new Error('Unlock template has unfilled placeholders.');
  if (page.includes('generateQuestions')) throw new Error('Plain app code leaked into the unlock page.');

  await mkdir(OUT, { recursive: true });
  await writeFile(path.join(OUT, 'index.html'), page);
  await writeFile(path.join(OUT, 'manifest.webmanifest'), JSON.stringify(MANIFEST, null, 2) + '\n');
  await writeFile(path.join(OUT, '.nojekyll'), '');
  await writeFile(path.join(OUT, 'README.md'), README);
  for (const icon of ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png']) {
    await copyFile(path.join(ROOT, 'tools', 'icons', icon), path.join(OUT, icon));
  }
  console.log('Encrypted app written to ' + OUT + ' (' + Math.round(page.length / 1024) + ' KB).');
}

main().catch((error) => { console.error('Build failed: ' + error.message); process.exit(1); });
