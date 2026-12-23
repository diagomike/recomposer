// Where the app stands, and where everything of the person is kept.
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const HOME = process.env.RECOMPOSER_HOME?.trim() || path.join(os.homedir(), 'Recomposer');
