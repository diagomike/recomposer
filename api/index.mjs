// Vercel's door: every address that is not a file comes in here.
import { website } from '../cloud/serve.mjs';
let site; export default { fetch: async req => (await (site ??= website(process.env)))(req) };
