# Phase 1: Tamil Nadu Crop Eligibility Audit

Date: 2026-11-08

Dataset version: `tn-crop-eligibility-2026-11-08`

## Objective

Create a source-audited Tamil Nadu crop eligibility dataset for all 57 catalog
crops, with an evidence registry, validation schema, reversible import plan, and
a documented root cause for Apple recommendations. Production recommendation
behavior was not changed during Phase 1. A later Phase 2 runtime integration now
exists in the working tree and is outside this Phase 1 sign-off.

## Outcome

| Status | Count | Meaning |
| --- | ---: | --- |
| `verified` | 53 | Official TNAU crop production package with no explicit statewide exclusion |
| `conditional` | 2 | Apple and mustard: documented zone/elevation limits |
| `unsupported` | 0 | No crop was proven unsuitable for Tamil Nadu |
| `unverified` | 2 | Barley and lentil: insufficient TN-specific evidence |
| **Total** | **57** | Exact catalog coverage |

Apple is `conditional`, not statewide-verified and not blacklisted. Barley and
lentil are `unverified`, which explicitly means absence of evidence rather than
evidence of unsuitability.

## Apple Root Cause

The Apple recommendation is caused by synthetic training data plus the absence
of an eligibility gate, not by agronomic evidence that Apple is suitable across
Tamil Nadu.

1. Apple is a catalog crop in `shared/config/crop_data.py:559`.
2. The synthetic farm generator randomly assigned Apple to `FARM_121` in Salem.
   The dataset contains 306 synthetic Tamil Nadu Apple rows.
3. `get_crop_priors(state="Tamil Nadu", crop_id="apple")` returns those 306 rows
   with a mean recommendation value of `0.74`.
4. `backend/app/agents/crop_suitability_agent.py` blends TN priors at 30% and
   ML probability at 40%, then applies a season modifier.
5. In the tested Coimbatore Kharif context, Apple reached a final score of 23
   and ranked 6th of 13 fruits. In the tested Winter context it reached 56 and
   ranked 1st of 13 fruits.
6. At Phase 1 review time, `backend/app/agents/recommendation_agent.py` only
   removed scores below `5`; no Tamil Nadu eligibility gate existed. A later
   Phase 2 change added that gate.
7. At Phase 1 review time, the legacy `/crops/recommend` scorer gave Apple 78
   and ranked it 21st of 57. The default top-5 excluded it, but a larger `top_n`
   could expose it.

The underlying yield and market rows are also synthetic:

- `scripts/generate_ai_iot_data.py:361` randomly assigns farm crops.
- `scripts/generate_yield_datasets.py:78` generates random yields but labels them
  `DES_NHB_Realtime_2025`.
- Tamil Nadu Apple market rows are labeled `synthetic_2025`.

These datasets must not be treated as eligibility evidence.

## Evidence Method

The audit used official TNAU publications and crop pages:

- TNAU CPG 2020 Agriculture and Horticulture, including printed page references
  for every verified crop section.
- Full-document keyword searches of both CPG PDFs for ambiguous crops.
- TNAU Apple page for explicit variety, elevation, soil, and season limits.
- TNAU High Altitude and Hilly Zone cropping-pattern page for hill-zone context.
- TNAU mustard page for production practices.

Source records and limitations are stored in
`shared/data/crop_eligibility/sources.v1.json`.

Key Apple evidence:

> The varieties with warm winter resistance with low chilling requirements alone
> are suitable to the hills of Tamil Nadu.

> Apple can be grown at an elevation of 1200 to 2000 m.

The resulting restrictions are:

- Requires a hill/high-elevation site at 1200-2000 m.
- Requires warm-winter, low-chilling varieties.
- Not a statewide plains recommendation.

Mustard is conditional because it is absent from CPG 2020 but appears on a TNAU
crop page and in TNAU high-altitude guidance only as pocket cultivation in hill
areas such as the Shevroy lowlands and Kolli hills.

## Files Created

- `shared/data/crop_eligibility/tamil_nadu_crop_eligibility.v1.json`
- `shared/data/crop_eligibility/sources.v1.json`
- `shared/schemas/crop_eligibility.py`
- `shared/config/tamil_nadu_crop_eligibility.py`
- `scripts/import_tamil_nadu_crop_eligibility.py`
- `backend/tests/test_crop_eligibility.py`
- `report/phase1-crop-eligibility-report.md`

No existing production recommendation, suitability, route, catalog, farm, or
database file was modified during Phase 1. A later Phase 2 runtime integration
has since modified runtime files; see Review Addendum. No database write was
performed during Phase 1.

## Dataset Contract

Each crop record contains:

- stable `crop_id`, canonical name, aliases, category, and status
- evidence level
- catalog season and water requirement, marked as catalog metadata rather than
  eligibility evidence
- geography scope, zones, districts, elevation range, and notes
- sourced requirements where available
- source references with document section, printed page or locator, and quote
- explanation, restrictions, missing evidence, and review date

Validation enforces:

- exact coverage of the 57-crop catalog
- canonical name, category, season, and water metadata match the catalog
- unique crop and source identifiers
- every source reference resolves to the registry
- verified records are statewide with no restrictions
- conditional records are geographically restricted and have restrictions
- unsupported records would require a documented restriction
- unverified records require missing evidence and cannot assert unsuitability
- dataset and source registry versions match

## Reversible Import Plan

The importer is dry-run by default:

```powershell
python scripts/import_tamil_nadu_crop_eligibility.py
```

Apply and activate the current version:

```powershell
python scripts/import_tamil_nadu_crop_eligibility.py --apply
```

Roll back by activating a previous version:

```powershell
python scripts/import_tamil_nadu_crop_eligibility.py --activate-version <previous-version>
```

Import behavior:

- collections: `crop_eligibility`, `crop_eligibility_sources`,
  `crop_eligibility_versions`
- idempotent upserts keyed by `dataset_version` plus `crop_id` or `source_id`
- prior versions are retained and deactivated
- rollback changes active flags only
- no delete operations are performed

## Validation Results

```text
python scripts/import_tamil_nadu_crop_eligibility.py
Dataset: tn-crop-eligibility-2026-11-08
Crops: 57
Sources: 5
Statuses: verified=53, conditional=2, unsupported=0, unverified=2
Dry run only. No database changes were made.
```

```text
python -m pytest backend/tests -q
53 passed
```

```text
python -m compileall -q shared/schemas/crop_eligibility.py \
  shared/config/tamil_nadu_crop_eligibility.py \
  scripts/import_tamil_nadu_crop_eligibility.py
compileall ok
```

## Open Limitations

- CPG 2020 is the current audited TNAU package used here, but it may not reflect
  every subsequent district advisory.
- Page references are printed page numbers from the official PDFs.
- The dataset records a statewide production package, not parcel-level
  suitability. District, soil, water, and season checks remain necessary.
- Apple eligibility must be checked against actual site elevation, not district
  membership alone.
- Mustard remains limited to documented hill-zone pockets until a stronger
  statewide source is located.
- Barley and lentil require additional authoritative Tamil Nadu evidence before
  they can be classified.
- At Phase 1 sign-off, the dataset was not wired into runtime recommendations.
  A separate Phase 2 runtime integration now exists in the working tree.
- Most verified records use only the statewide production-package evidence and
  do not yet encode site-specific soil, season, or irrigation rules. They must
  not be interpreted as proof of suitability for every farm.

## Phase 2 Boundary

At Phase 1 completion, Phase 2 had not started. The current working tree now
contains a separate Phase 2 runtime integration. No production database import
has been applied. Phase 2 remains outside this Phase 1 sign-off and requires
separate review.

## Review Addendum (2026-11-09)

A read-only Phase 1 review confirmed the dataset structure, counts, source
resolution, and Apple root cause. Live checks against the TNAU Apple,
high-altitude-zone, and mustard pages confirmed the cited elevation, hill-zone,
and pocket-cultivation evidence.

Hardening applied after review:

- `unsupported` records now require a documented restriction but no longer
  require `missing_evidence`, which is reserved for `unverified` records.
- Canonical names and aliases are now validated for cross-record uniqueness.
- Phase 1 coverage now includes tests for unsupported-status semantics and alias
  collisions.

Review limitations:

- `verified` means an official Tamil Nadu production package exists without an
  explicit statewide exclusion. It is not a farm-level suitability guarantee.
- `orange` remains a catalog-level record covering both sweet orange and
  mandarin orange.
- Barley and lentil remain unverified because sufficient Tamil Nadu-specific
  evidence was not located.
- The Phase 1 dataset was not imported into MongoDB during this review.
