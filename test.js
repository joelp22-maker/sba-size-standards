'use strict';

const assert = require('assert');
const s = require('./index.js');

let n = 0;
function check(name, fn) { fn(); n++; console.log('ok ' + name); }

check('a receipts industry gives its dollar limit', function () {
  const r = s.standard('541330');
  assert.strictEqual(r.title, 'Engineering Services');
  assert.strictEqual(r.receipts_millions, 25.5);
  assert.strictEqual(r.employees, null);
});

check('an employee industry gives its headcount limit', function () {
  const r = s.standard('541715');
  assert.strictEqual(r.employees, 1000);
  assert.strictEqual(r.receipts_millions, null);
  assert.strictEqual(r.footnote, 11);
});

check('a bank is measured in assets, not receipts', function () {
  const r = s.standard('522110');
  assert.strictEqual(r.title, 'Commercial Banking');
  assert.strictEqual(r.assets_millions, 850);
  assert.strictEqual(r.receipts_millions, null);
  assert.strictEqual(r.employees, null);
});

check('a code with named exceptions lists the industry first', function () {
  const rows = s.lookup('541330');
  assert.ok(rows.length >= 3, 'rows: ' + rows.length);
  assert.strictEqual(rows[0].exception, undefined);
  assert.ok(rows.slice(1).every(function (r) { return !!r.exception; }));
  assert.strictEqual(s.standard('541330').receipts_millions, 25.5);
});

check('isSmall answers by receipts', function () {
  const yes = s.isSmall('541330', { receiptsMillions: 20 });
  assert.strictEqual(yes.small, true);
  assert.strictEqual(yes.limit, 25.5);
  assert.strictEqual(yes.measure, 'receipts_millions');
  assert.strictEqual(s.isSmall('541330', { receiptsMillions: 30 }).small, false);
  assert.strictEqual(s.isSmall('541330', { receiptsMillions: 25.5 }).small, true);
});

check('isSmall answers by employees', function () {
  assert.strictEqual(s.isSmall('541715', { employees: 900 }).small, true);
  assert.strictEqual(s.isSmall('541715', { employees: 1001 }).small, false);
});

check('isSmall says which figure it needs rather than guessing', function () {
  const r = s.isSmall('541715', { receiptsMillions: 1 });
  assert.strictEqual(r.small, null);
  assert.strictEqual(r.measure, 'employees');
  assert.ok(/number of employees/.test(r.why));
  assert.strictEqual(s.isSmall('929999', { employees: 1 }).small, null);
});

check('every row states exactly one numeric standard', function () {
  s.all().forEach(function (r) {
    const set = [r.receipts_millions, r.employees, r.assets_millions]
      .filter(function (v) { return v != null; });
    assert.strictEqual(set.length, 1, r.naics + ' states ' + set.length + ' standards');
    assert.ok(set[0] > 0, r.naics);
    assert.ok(r.title && r.title.length > 2, r.naics + ' has no title');
    assert.ok(/^[0-9]{6}$/.test(r.naics), r.naics);
  });
});

check('the table covers the expected number of industries', function () {
  assert.strictEqual(s.all().length, 992);
  assert.strictEqual(s.codes().length, 979);
});

check('byTitle finds industries by words in their title', function () {
  const hits = s.byTitle('soybean');
  assert.ok(hits.length >= 1);
  assert.ok(hits.some(function (r) { return r.naics === '111110'; }));
  assert.strictEqual(s.byTitle('').length, 0);
});

check('the source is the eCFR section page and a date', function () {
  const m = s.sources().source;
  assert.ok(/13 CFR 121\.201/.test(m.citation), m.citation);
  assert.strictEqual(m.url,
    'https://www.ecfr.gov/current/title-13/chapter-I/part-121/section-121.201');
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(m.read), m.read);
});

console.log('\n' + n + ' checks passed, ' + s.all().length + ' rows over ' +
  s.codes().length + ' NAICS codes');
