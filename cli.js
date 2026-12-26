#!/usr/bin/env node
'use strict';

const s = require('./index.js');

const args = process.argv.slice(2);
const cmd = args[0];

function out(v) { console.log(JSON.stringify(v, null, 2)); }

if (!cmd || cmd === '--help' || cmd === '-h') {
  console.log('sba-size-standards <naics>                  every standard for a NAICS code');
  console.log('sba-size-standards title <text>             industries whose title contains text');
  console.log('sba-size-standards small <naics> <figure>   is a business this size small?');
  console.log('                                            figure: 20m receipts, 900 employees');
  console.log('sba-size-standards sources                  the citation and the day it was read');
  process.exit(0);
}

if (cmd === 'title') {
  out(s.byTitle(args[1]));
} else if (cmd === 'sources') {
  out(s.sources());
} else if (cmd === 'small') {
  const row = s.standard(args[1]);
  const v = Number(String(args[2] || '').replace(/[^0-9.]/g, ''));
  if (!row) { console.error('no size standard for NAICS ' + args[1]); process.exit(1); }
  const key = row.receipts_millions != null ? 'receiptsMillions'
    : row.employees != null ? 'employees' : 'assetsMillions';
  const f = {};
  f[key] = v;
  out(s.isSmall(args[1], f));
} else {
  const rows = s.lookup(cmd);
  if (!rows.length) {
    console.error('no size standard for NAICS ' + cmd +
      ' (sector 92, Public Administration, has none)');
    process.exit(1);
  }
  out(rows);
}
