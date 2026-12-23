import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
globalThis.window = globalThis; globalThis.localStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
const log = console.log; console.log = () => {};
for (const f of ['core', 'data_moss', 'data_tide', 'data_flame', 'data_bolt', 'data_rock', 'data_gale', 'data_star', 'planets', 'abilities', 'battle']) (0, eval)(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'));
console.log = log;
export const G = globalThis.G;
