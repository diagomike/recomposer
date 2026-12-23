/* Goes in before the player. The player asks for /api/edits; the part of the library you chose stands in the address of the page. */
(() => { const ask = window.fetch.bind(window); let ready; window.FlowReady = new Promise(ok => ready = ok); window.flowReady = ready;
  window.fetch = async (what, how) => { if (what !== '/api/edits') return ask(what, how); await window.FlowReady; return ask('/api/edits' + location.search, how) } })();
