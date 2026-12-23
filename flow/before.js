/* Goes in before the player. The player asks for /api/edits; the part of the library you chose stands in the address of the page. */
(() => { const ask = window.fetch.bind(window); let ready; window.FlowReady = new Promise(ok => ready = ok); window.flowReady = ready;
  window.fetch = async (what, how) => { if (what !== '/api/edits') return ask(what, how); await window.FlowReady; const r = await ask('/api/edits' + location.search, how), d = await r.clone().json();
    // Nothing to play, in this group or at all: to the library, where you can choose or add something.
    if (!d.voices.length && !Object.values(d.songs).some(s => s.only?.length)) { location.replace('/library'); return new Promise(() => {}) } return r } })();
