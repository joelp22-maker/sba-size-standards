'use strict';

const data = require('./data.json');

const BY_CODE = {};
data.standards.forEach(function (row) {
  (BY_CODE[row.naics] = BY_CODE[row.naics] || []).push(row);
});

function code(naics) {
  const s = String(naics == null ? '' : naics).trim().replace(/[^0-9]/g, '');
  return /^[0-9]{6}$/.test(s) ? s : null;
}

/**
 * Every size standard SBA sets for a NAICS code: the industry itself first,
 * then any named exception within it. Empty array if the code is not in the
 * table (NAICS sector 92, Public Administration, has no size standards).
 */
function lookup(naics) {
  const c = code(naics);
  return c && BY_CODE[c] ? BY_CODE[c].slice() : [];
}

/** The standard for the industry itself, ignoring named exceptions, or null. */
function standard(naics) {
  const rows = lookup(naics).filter(function (r) { return !r.exception; });
  return rows.length ? rows[0] : null;
}

/**
 * Is a business small in this industry? Pass what you know:
 *   isSmall('541330', { receiptsMillions: 20 })
 *   isSmall('336411', { employees: 900 })
 * Returns { small, measure, limit, value, title, source } or
 * { small: null, why } when the table cannot answer from what was passed.
 */
function isSmall(naics, figures) {
  const row = standard(naics);
  const f = figures || {};
  if (!row) return { small: null, why: 'no size standard for NAICS ' + naics };
  const out = { naics: row.naics, title: row.title, source: data.meta.source };
  if (row.receipts_millions != null) {
    if (f.receiptsMillions == null) {
      return Object.assign(out, {
        small: null, measure: 'receipts_millions', limit: row.receipts_millions,
        why: 'this industry is measured by average annual receipts; pass receiptsMillions'
      });
    }
    return Object.assign(out, {
      small: Number(f.receiptsMillions) <= row.receipts_millions,
      measure: 'receipts_millions', limit: row.receipts_millions,
      value: Number(f.receiptsMillions)
    });
  }
  if (row.employees != null) {
    if (f.employees == null) {
      return Object.assign(out, {
        small: null, measure: 'employees', limit: row.employees,
        why: 'this industry is measured by number of employees; pass employees'
      });
    }
    return Object.assign(out, {
      small: Number(f.employees) <= row.employees,
      measure: 'employees', limit: row.employees, value: Number(f.employees)
    });
  }
  if (row.assets_millions != null) {
    if (f.assetsMillions == null) {
      return Object.assign(out, {
        small: null, measure: 'assets_millions', limit: row.assets_millions,
        why: 'this industry is measured by assets; pass assetsMillions'
      });
    }
    return Object.assign(out, {
      small: Number(f.assetsMillions) <= row.assets_millions,
      measure: 'assets_millions', limit: row.assets_millions,
      value: Number(f.assetsMillions)
    });
  }
  return Object.assign(out, { small: null, why: 'the table states no numeric standard' });
}

/** Rows whose industry title contains a string, case-insensitive. */
function byTitle(text) {
  const q = String(text || '').trim().toLowerCase();
  if (!q) return [];
  return data.standards.filter(function (r) {
    return r.title.toLowerCase().indexOf(q) !== -1;
  });
}

/** Every NAICS code the table covers. */
function codes() {
  return Object.keys(BY_CODE).sort();
}

/** Every row, including named exceptions. */
function all() {
  return data.standards.slice();
}

/** The citation, the eCFR address and the day the table was read. */
function sources() {
  return data.meta;
}

module.exports = {
  lookup: lookup,
  standard: standard,
  isSmall: isSmall,
  byTitle: byTitle,
  codes: codes,
  all: all,
  sources: sources,
  meta: data.meta
};
