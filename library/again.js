// On a shaky line YouTube's own script sometimes does not come, and without it there is no picture and no sound. It is asked for again until it is there.
addEventListener('error', ({ target: { src } }) => /^https:\/\/www\.youtube\.com\/(iframe_api|s\/player\/)/.test(src ?? '') && setTimeout(() => document.head.append(Object.assign(document.createElement('script'), { src })), 2500), true);
