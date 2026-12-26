#!/usr/bin/env python3
"""Write sba-size-standards.csv from the package's data.json.

A package is for software that imports it; an analyst wants a file. One row per
row of the 13 CFR 121.201 table, with the measure spelled out in words so a
spreadsheet reader does not have to know that a blank employees column means
the industry is measured by receipts.

  python3 ops/data/sba-csv.py
"""
import argparse
import csv
import json
import os
import sys

FIELDS = ["naics", "title", "exception", "measure", "limit",
          "receipts_millions", "employees", "assets_millions", "footnote"]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="ops/packages/sba-size-standards/npm/data.json")
    ap.add_argument("--out", default="ops/packages/sba-size-standards/npm/sba-size-standards.csv")
    args = ap.parse_args()

    with open(args.data, encoding="utf-8") as fh:
        rows = json.load(fh)["standards"]

    with open(args.out, "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(FIELDS)
        for r in rows:
            if r["receipts_millions"] is not None:
                measure = "average annual receipts, millions of dollars"
                limit = r["receipts_millions"]
            elif r["employees"] is not None:
                measure, limit = "number of employees", r["employees"]
            else:
                measure = "assets, millions of dollars"
                limit = r["assets_millions"]
            w.writerow([
                r["naics"], r["title"], r.get("exception", ""), measure, limit,
                r["receipts_millions"] if r["receipts_millions"] is not None else "",
                r["employees"] if r["employees"] is not None else "",
                r["assets_millions"] if r["assets_millions"] is not None else "",
                r.get("footnote", ""),
            ])
    print(f"{args.out}  {len(rows)} rows  {os.path.getsize(args.out)/1000:.0f} kB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
