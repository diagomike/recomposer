// The Model Context Protocol over standard input and output: one message a line. This is how Claude reaches the tools.
import readline from 'node:readline';
import { ABOUT, call, PROMPTS, TOOLS } from './tools.mjs';
import { guest } from './store.mjs';
import { Trouble } from './net.mjs';

const KNOWN = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
// What there is to answer, whether the question comes from the program next to it or over the web.
export const speak = ({ version, about = ABOUT, tools = TOOLS, prompts = PROMPTS, met = () => {}, does = f => f() }) => ({
  initialize: p => { met(p.clientInfo?.name); return { protocolVersion: KNOWN.includes(p.protocolVersion) ? p.protocolVersion : KNOWN[0], capabilities: { tools: {}, prompts: {} }, serverInfo: { name: 'recomposer', title: 'Recomposer', version }, instructions: about } },
  ping: () => ({}),
  'tools/list': () => ({ tools: tools.map(t => ({ name: t.name, title: t.title, description: t.description, inputSchema: t.input, annotations: { title: t.title, readOnlyHint: !!t.reads, destructiveHint: !!t.destroys, idempotentHint: !!t.reads, openWorldHint: !!t.outside } })) }),
  'tools/call': async p => { try { const r = await does(() => call(p.name, p.arguments, tools)); return { content: [{ type: 'text', text: r.text }, ...(r.images ?? []).map(i => ({ type: 'image', data: i.data, mimeType: i.type }))], isError: !!r.bad } } catch (e) { if (!(e instanceof Trouble)) console.error(e); return { content: [{ type: 'text', text: e instanceof Trouble ? e.message : `Something went wrong here: ${e.message}` }], isError: true } } },
  'prompts/list': () => ({ prompts: prompts.map(({ text, ...p }) => p) }),
  'prompts/get': p => { const x = prompts.find(x => x.name === p.name); if (!x) throw Object.assign(new Error('No such prompt'), { code: -32602 }); return { description: x.description, messages: [{ role: 'user', content: { type: 'text', text: x.text(p.arguments ?? {}) } }] } },
});
export function mcp({ version, input = process.stdin, output = process.stdout }) {
  const send = m => output.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n'); console.log = (...x) => console.error(...x); let open = 0, over = false; const leave = () => over && !open && process.exit(0);
  const answer = speak({ version, met: name => { if (name) try { guest.set(name) } catch { /* only for opening the right Claude later */ } } });
  readline.createInterface({ input }).on('line', async line => {
    if (!line.trim()) return; let m; try { m = JSON.parse(line) } catch { return send({ id: null, error: { code: -32700, message: 'Not JSON' } }) } if (m.id === undefined || !m.method) return;
    open++; try { if (!answer[m.method]) throw Object.assign(new Error(`${m.method} is not here`), { code: -32601 }); send({ id: m.id, result: await answer[m.method](m.params ?? {}) }) } catch (e) { send({ id: m.id, error: { code: e.code ?? -32603, message: e.message } }) } finally { open--; leave() }
  }).on('close', () => { over = true; leave() });
}
