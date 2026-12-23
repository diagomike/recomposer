#!/usr/bin/env node
// Recomposer. Without a word behind it, it starts the app and says where it is.
import { running, serve, idle, PORT } from './lib/web.mjs';

const [what, ...rest] = process.argv.slice(2), address = `http://127.0.0.1:${PORT}`;
if (what === undefined || what === 'serve') {
  if (await running()) console.log(`Recomposer is already open at ${address}`);
  else { await serve(); console.log(`Recomposer is at ${address}`); if (rest[0] === '--until-idle') setInterval(() => idle() > 3*3600e3 && process.exit(), 60000) }
}
