// The library of whoever is asking. It is worked out once, and every question after that only looks at it.
import { habits } from './habit.mjs';
import { library } from './library.mjs';
import { known, lately, marks, sets, standing, steady } from './store.mjs';

export const here = () => steady('library', () => library(sets(), standing(), known));
// What they use, worked out from their marks. It moves with every one of them, and the library does not.
export const using = () => lately(() => habits(marks(), here()));
// A song without a number means the place it plays from when it comes alone.
export const exactly = (lib, of) => lib.part.has(of) ? of : lib.all.songs[of] ? `${of}~${lib.all.songs[of].lands.length + 1}` : of;
// The key Claude or a person gives: a cut, or a song, which means every place in it.
export const partsOf = (lib, k) => lib.part.has(k) ? [lib.part.get(k)[0]] : lib.all.songs[k] ? [...lib.all.songs[k].lands, ...lib.all.songs[k].only].flatMap((_, i) => lib.part.get(`${k}~${i + 1}`)?.[0] ?? []) : [];
