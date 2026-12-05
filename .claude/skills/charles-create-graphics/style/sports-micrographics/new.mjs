#!/usr/bin/env node
/* Starts a sports micrographics piece:
     node <skill>/style/sports-micrographics/new.mjs <dir> [--sheet]
   Writes <dir>/piece.html from the template, the style's files beside it (style.css, style.js, fonts/), and makes
   <dir>/pic and <dir>/out. --sheet also writes <dir>/sheet.html, the components sheet: render it once
   (print.mjs render <dir> --html sheet.html) to see every mark with real numbers in it before you place any. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith('--'));
if (!dir) { console.error('usage: new.mjs <dir> [--sheet]'); process.exit(1); }
if (fs.existsSync(path.join(dir, 'piece.html'))) { console.error(`error: ${path.join(dir, 'piece.html')} already exists`); process.exit(1); }
for (const d of ['pic', 'out', 'work']) fs.mkdirSync(path.join(dir, d), { recursive: true });
fs.copyFileSync(path.join(HERE, 'template', 'poster.html'), path.join(dir, 'piece.html'));
fs.copyFileSync(path.join(HERE, 'micro.css'), path.join(dir, 'style.css'));
fs.copyFileSync(path.join(HERE, 'micro.js'), path.join(dir, 'style.js'));
fs.cpSync(path.join(HERE, 'fonts'), path.join(dir, 'fonts'), { recursive: true });
if (args.includes('--sheet')) fs.copyFileSync(path.join(HERE, 'template', 'sheet.html'), path.join(dir, 'sheet.html'));
console.log(`made ${path.join(dir, 'piece.html')}, style.css, style.js, fonts/${args.includes('--sheet') ? ', sheet.html' : ''}, pic/, out/, work/`);
console.log(`next: the frame into ${path.join(dir, 'work')}/, then photo.py fit, blur, grade (sports-micrographics-pictures.md) into ${path.join(dir, 'pic')}/`);
