# Soil pH Lookup

## Purpose
Provide a soil pH value for each farm profile by matching the farm's location (village/district/block) against a soil health dataset. The lookup never invents a pH value.

## Data source
- File: `data/soil_health_villages.csv` (loaded once at backend startup / first use).
- Column mapping is configured in `backend/app/services/soil_ph_service.py` (`COLUMN_MAP`): `state`, `district`, `block`, `village`, `year`, `ph`.
- If the real CSV uses different column names, update only `COLUMN_MAP` (or add alternates in `_resolve_column`).

## Cleaning / validation
- `ph` is coerced to numeric.
- Rows with missing pH or pH outside `3.0-10.5` are dropped.
- State/district/village/block are normalized for matching.
- If the file is missing, unreadable, or has no usable rows: service logs a warning and returns `ph_source="unavailable"` (no crash).

## Normalization
`normalize(text)`:
- lowercase + trim
- remove punctuation
- collapse whitespace
- drop generic tokens: `village`, `gram`, `grama`, `grampanchayat`, `gp`, `taluk`, `taluka`, `tehsil`, `block`, `hobli`, `panchayat`, `mandal`

## Matching logic (fallback order)
For `get_soil_ph(state, district, village=None, block=None)`:
1. **Exact village match** within the same district (normalized equality).
2. **Fuzzy village match** within the same district using `difflib.SequenceMatcher` ratio >= `0.85` (best match).
3. **Block average** within the same district/block.
4. **District average**.
5. **State average**.
6. **No match** -> `ph=None`, `ph_source="unavailable"`.

The service never fabricates a pH. When no match/data exists the API/UI must show "pH not available - enter manually".

## Result fields
`ph, ph_class, match_level, matched_name, sample_count, data_year, confidence, ph_source`

- `ph`: rounded mean of matched rows.
- `ph_class`: `<=4.5 Strongly acidic`, `4.5-5.5 Moderately acidic`, `5.5-6.5 Slightly acidic`, `6.5-7.5 Neutral`, `7.5-8.5 Moderately alkaline`, `>8.5 Strongly alkaline`.
- `match_level`: `village_exact | village_fuzzy | block | district | state | manual | null`.
- `confidence`: `high` (exact village/manual), `medium` (fuzzy/block), `low` (district/state), `null` when unavailable.
- `ph_source`: `dataset | manual | unavailable`.

## Manual override
When creating/updating a farm profile, if the user supplies a `soil_ph` value it is kept as-is (`ph_source="manual"`, confidence high) and dataset lookup is not used to overwrite it.

## API endpoints
- `GET /api/soil/ph?state=&district=&village=&block=` - lookup pH for a location.
- `GET /api/soil/villages?state=&district=` - villages available in soil dataset.
- `GET /api/farm-profiles/ph-summary` - per-farm pH summary for the authenticated user's farms (computes on read for legacy records missing stored pH; does not invent values).

## Farm profile fields
Farm profiles store: `block`, `soil_ph`, `ph_class`, `ph_match_level`, `ph_confidence`, `ph_source`, `ph_matched_name`, `ph_sample_count`, `ph_data_year`.
