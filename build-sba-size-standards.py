#!/usr/bin/env python3
"""Read SBA's table of small business size standards out of 13 CFR 121.201.

Source: https://www.ecfr.gov/current/title-13/chapter-I/part-121/section-121.201
eCFR's robots.txt (read 25 Dec 2026) disallows /search, /on/, /compare/, /my/,
/auth/ and the two developer endpoints /api/renderer/v1/content/ and
/api/versioner/v1/full/. The section page itself is allowed.

The table has four columns: the NAICS U.S. industry code, the industry title,
the size standard in millions of dollars of average annual receipts, and the
size standard in number of employees. Each industry has one or the other, never
both; a handful of codes appear more than once because SBA sets a different
standard for a named exception (a footnote row follows them).

  python3 ops/data/build-sba-size-standards.py            # print a summary
  python3 ops/data/build-sba-size-standards.py --out F    # write the JSON
"""
import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys

URL = "https://www.ecfr.gov/current/title-13/chapter-I/part-121/section-121.201"
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# The code cell is a six-digit NAICS code, sometimes followed by
# "(Exception)" or "(Exception 2)" where SBA sets a separate standard for a
# named part of that industry.
ROW = re.compile(
    r"^\s*(\d{6})(\s*\(Exception(?:\s+\d+)?\))?\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|\s*(.*?)\s*\|?\s*$")
# A value cell may carry a footnote number before or after the value, as
# "1,000 3" or "11 1,000"; the title then carries the same number. Four
# depository-institution rows state the standard in assets, not receipts.
VALUE = re.compile(r"^(?:(\d{1,2})\s+)?\$?([\d,]+(?:\.\d+)?)(\s+million in assets)?(?:\s+(\d{1,2}))?$")


def text() -> str:
    out = subprocess.run(
        [sys.executable, os.path.join(ROOT, "tools", "fetch.py"), "--show", URL],
        capture_output=True, text=True, timeout=300, cwd=ROOT)
    if out.returncode != 0:
        raise SystemExit("fetch.py --show failed: " + out.stderr.strip())
    return out.stdout


def number(cell: str):
    """(value, footnote, is_assets) for a cell, or (None, None, False) if empty."""
    cell = cell.strip()
    if not cell:
        return None, None, False
    m = VALUE.match(cell)
    if not m:
        return None, None, False
    before, raw, assets, after = m.groups()
    v = float(raw.replace(",", ""))
    return (int(v) if v == int(v) else v), (before or after), bool(assets)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out")
    args = ap.parse_args()

    body = text()
    rows = []
    unparsed = []
    for line in body.splitlines():
        m = ROW.match(line)
        if not m:
            if re.match(r"^\s*\d{6}[^|]*\|", line):
                unparsed.append(line[:120])
            continue
        code, exception, title, money, emp = m.groups()
        receipts, fn_r, assets = number(money)
        employees, fn_e, _ = number(emp)
        if receipts is None and employees is None:
            unparsed.append(line[:120])
            continue
        footnote = fn_r or fn_e
        if footnote and title.endswith(" " + footnote):
            title = title[: -(len(footnote) + 1)].rstrip()
        row = {
            "naics": code,
            "title": title,
            "receipts_millions": None if assets else receipts,
            "employees": employees,
            "assets_millions": receipts if assets else None,
        }
        if exception:
            row["exception"] = exception.strip().strip("()")
        if footnote:
            row["footnote"] = int(footnote)
        rows.append(row)

    codes = {}
    for r in rows:
        codes.setdefault(r["naics"], []).append(r)

    print(f"{len(rows)} rows, {len(codes)} distinct NAICS codes")
    print(f"  by receipts: {sum(1 for r in rows if r['receipts_millions'] is not None)}; "
          f"by employees: {sum(1 for r in rows if r['employees'] is not None)}")
    both = [r for r in rows if r["receipts_millions"] is not None and r["employees"] is not None]
    print(f"  rows giving both a dollar and an employee standard: {len(both)}")
    dupes = {c: v for c, v in codes.items() if len(v) > 1}
    print(f"  codes appearing more than once (SBA exceptions): {len(dupes)}")
    for c in list(dupes)[:4]:
        print(f"    {c}: " + "; ".join(
            f"{r['title'][:40]} -> {r['receipts_millions'] or r['employees']}" for r in dupes[c]))
    if unparsed:
        print(f"  lines starting with a six-digit code that did not parse: {len(unparsed)}")
        for line in unparsed[:5]:
            print(f"    {line}")

    if args.out:
        data = {
            "meta": {
                "what": "The US Small Business Administration's size standard for each "
                        "NAICS U.S. industry: the average annual receipts in millions of "
                        "dollars, or the number of employees, at or below which a business "
                        "in that industry counts as small.",
                "source": {
                    "citation": "13 CFR 121.201, table of small business size standards",
                    "url": URL,
                    "read": dt.date.today().isoformat(),
                },
                "note": "Each industry has either a receipts standard or an employee "
                        "standard, never both. A code appears more than once where SBA "
                        "sets a separate standard for a named exception within it.",
            },
            "standards": rows,
        }
        os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
        with open(args.out, "w", encoding="utf-8") as fh:
            json.dump(data, fh, separators=(",", ":"))
            fh.write("\n")
        print(f"wrote {args.out} ({os.path.getsize(args.out)/1000:.0f} kB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
