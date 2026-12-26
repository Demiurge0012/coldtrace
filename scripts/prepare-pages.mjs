import { cpSync, rmSync } from 'node:fs';

// GitHub Pages serves this generated static demo from main/docs.
rmSync('docs', { recursive: true, force: true });
cpSync('dist', 'docs', { recursive: true });
console.log('Prepared static demo in docs/.');
