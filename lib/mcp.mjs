// The Model Context Protocol over standard input and output: one message a line. This is how Claude reaches the tools.
import readline from 'node:readline';
import { ABOUT, call, PROMPTS, TOOLS } from './tools.mjs';
import { guest } from './store.mjs';
import { Trouble } from './net.mjs';

const KNOWN = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
export function mcp({ version, input = process.stdin, output = process.stdout }) {
  const send = m => output.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n'); console.log = (...x) => console.error(...x); let open = 0, over = false; const leave = () => over && !open && process.exit(0);
  const answer = {
    initialize: p => { if (p.clientInfo?.name) try { guest.set(p.clientInfo.name) } catch { /* only for opening the right Claude later */ } return { protocolVersion: KNOWN.includes(p.protocolVersion) ? p.protocolVersion : KNOWN[0], capabilities: { tools: {}, prompts: {} }, serverInfo: { name: 'recomposer', title: 'Recomposer', version }, instructions: ABOUT } },
    ping: () => ({}),
    'tools/list': () => ({ tools: TOOLS.map(t => ({ name: t.name, title: t.title, description: t.description, inputSchema: t.input, annotations: { title: t.title, readOnlyHint: !!t.reads, destructiveHint: !!t.destroys, idempotentHint: !!t.reads, openWorldHint: !!t.outside } })) }),
    'tools/call': async p => { try { const r = await call(p.name, p.arguments); return { content: [{ type: 'text', text: r.text }, ...(r.images ?? []).map(i => ({ type: 'image', data: i.data, mimeType: i.type }))], isError: !!r.bad } } catch (e) { if (!(e instanceof Trouble)) console.error(e); return { content: [{ type: 'text', text: e instanceof Trouble ? e.message : `Something went wrong here: ${e.message}` }], isError: true } } },
    'prompts/list': () => ({ prompts: PROMPTS.map(({ text, ...p }) => p) }),
    'prompts/get': p => { const x = PROMPTS.find(x => x.name === p.name); if (!x) throw Object.assign(new Error('No such prompt'), { code: -32602 }); return { description: x.description, messages: [{ role: 'user', content: { type: 'text', text: x.text(p.arguments ?? {}) } }] } },
  };
  readline.createInterface({ input }).on('line', async line => {
    if (!line.trim()) return; let m; try { m = JSON.parse(line) } catch { return send({ id: null, error: { code: -32700, message: 'Not JSON' } }) } if (m.id === undefined || !m.method) return;
    open++; try { if (!answer[m.method]) throw Object.assign(new Error(`${m.method} is not here`), { code: -32601 }); send({ id: m.id, result: await answer[m.method](m.params ?? {}) }) } catch (e) { send({ id: m.id, error: { code: e.code ?? -32603, message: e.message } }) } finally { open--; leave() }
  }).on('close', () => { over = true; leave() });
}
