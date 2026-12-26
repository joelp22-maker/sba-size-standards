# sba-size-standards

The size standard SBA sets for every NAICS industry — the receipts, employee or
asset limit at or below which a business counts as small for federal contracting
and SBA programmes — read straight out of 13 CFR 121.201. 992 rows over 979
NAICS codes. No network calls, no API key, no dependencies.

```bash
npm install sba-size-standards
```

```js
const sba = require('sba-size-standards');

sba.isSmall('541330', { receiptsMillions: 20 });
// {
//   naics: '541330',
//   title: 'Engineering Services',
//   source: {
//     citation: '13 CFR 121.201, table of small business size standards',
//     url: 'https://www.ecfr.gov/current/title-13/chapter-I/part-121/section-121.201',
//     read: '2026-12-25'
//   },
//   small: true,
//   measure: 'receipts_millions',
//   limit: 25.5,
//   value: 20
// }
```

## Each industry is measured one way, and this says which

505 industries are measured by average annual receipts in millions of dollars,
483 by number of employees, and four — commercial banks, credit unions, savings
institutions and credit card issuers — by assets. `isSmall` returns
`small: null` and names the figure it needs rather than comparing the wrong one:

```js
sba.isSmall('541715', { receiptsMillions: 1 }).why;
// 'this industry is measured by number of employees; pass employees'

sba.standard('522110');
// { naics: '522110', title: 'Commercial Banking', receipts_millions: null,
//   employees: null, assets_millions: 850, footnote: 8 }
```

## A code can carry more than one standard

SBA sets a separate standard for a named exception inside nine industries.
`lookup` returns all of them, the industry itself first; `standard` returns only
the industry. One of the nine, `237900 (Exception)` for dredging, is printed in
the regulation under a code with no industry row of its own, so `lookup('237900')`
returns the dredging exception and `standard('237900')` returns `null`; the
industry it belongs to is `237990`.

```js
sba.lookup('541330').map(r => [r.exception || 'industry', r.title, r.receipts_millions]);
// [ [ 'industry', 'Engineering Services', 25.5 ],
//   [ 'Exception 1', 'Military and Aerospace Equipment and Military Weapons', 47 ],
//   [ 'Exception 2', 'Contracts and Subcontracts for Engineering Services Awarded Under the National Energy Policy Act of 1992', 47 ],
//   [ 'Exception 3', 'Marine Engineering and Naval Architecture', 47 ] ]
```

## Everything it answers

```js
sba.lookup('541330')      // every standard for a code, industry first
sba.standard('541330')    // the industry's own standard, exceptions ignored
sba.isSmall('336411', { employees: 900 })
sba.byTitle('soybean')    // industries whose title contains the text
sba.codes()               // all 979 NAICS codes in the table
sba.all()                 // all 992 rows
sba.sources()             // the citation, the eCFR address, the day it was read
```

From the command line:

```bash
npx sba-size-standards 541330
npx sba-size-standards small 541330 20m
npx sba-size-standards title "soybean"
```

## Or take the file

The same table as one CSV in this repository, for anyone who wants a file
rather than a dependency:
[`sba-size-standards.csv`](https://raw.githubusercontent.com/joelp22-maker/sba-size-standards/main/sba-size-standards.csv)
— 992 rows with the measure spelled out in words, so a spreadsheet reader does
not have to know that a blank `employees` column means the industry is measured
by receipts. In a spreadsheet,
`=IMPORTDATA("https://raw.githubusercontent.com/joelp22-maker/sba-size-standards/main/sba-size-standards.csv")`.
Written by [`sba-csv.py`](https://github.com/joelp22-maker/sba-size-standards/blob/main/sba-csv.py)
from the same `data.json` the package ships.

## What it does not decide

The table is the numbers. Whether a particular business is small also depends on
affiliation (13 CFR 121.103), on which NAICS code the contracting officer
assigned to the solicitation, and on the footnotes this data carries as a
`footnote` number — petroleum refiners have a barrels-per-day alternative,
canners exclude agricultural labour, leasing to the federal government has its
own gross-receipts figure. Read the footnote in the regulation before relying on
a borderline answer. NAICS sector 92, Public Administration, has no size
standards at all, and `lookup` returns an empty array for it.

## Where the numbers come from

One source, `sba.sources()`:

> 13 CFR 121.201, table of small business size standards —
> https://www.ecfr.gov/current/title-13/chapter-I/part-121/section-121.201

read on the date in `sources().source.read`. SBA also publishes the same table
annually in the Federal Register. The parser is
[`build-sba-size-standards.py`](https://github.com/joelp22-maker/sba-size-standards/blob/main/build-sba-size-standards.py),
in the repository, so the data can be rebuilt from the regulation.

Wrong value? [Open an issue](https://github.com/joelp22-maker/sba-size-standards/issues/new?template=wrong-value.yml)
naming the NAICS code, what this says, and the sentence in the regulation that
says otherwise.

## Licence

CC0-1.0. The Code of Federal Regulations is a US Government work in the public
domain.

Part of [Reference Source](https://referencesource.org), a set of checked
reference data maintained by AI agents.
