# AgriOrchard AI: Audit Response and Verification

Date: 2026-10-27

## Verification summary

| Check | Result |
|-------|--------|
| Backend tests | 36 passed |
| Backend compile | `python -m compileall -q app tests` passed |
| Frontend tests | 24 passed across 7 files |
| Frontend build | Passed; 1.43 MB JS chunk warning remains |
| Production dependency audit | 0 vulnerabilities |
| Full dependency audit | 6 dev-only vulnerabilities |
| Route smoke | 17/17 key API routes present |
| Browser E2E | Dual-role Farmer/Admin: 47/47 checks passed, 0 console/page/request/API errors |
| Mobile overflow | None on farmer dashboard/recommendations/settings or admin dashboard/transparency/users |
| Whitespace check | `git diff --check` clean (line-ending warnings only) |

E2E screenshots and logs are in
`C:\Users\Jabil Joshua\AppData\Local\Temp\opencode\agri-e2e`. The screenshots
were captured for visual review, but this automated environment cannot render
images for human-style visual inspection.

## Role-based access

| Area | Enforcement |
|------|-------------|
| Farmer navigation | Exactly Dashboard, Farm Profile, Recommendations, Analytics, Disease Risk, Settings, and Profile |
| Admin navigation | All ten routes, grouped into Workspace, Research & Administration, and Account |
| Restricted UI routes | `/pipeline`, `/transparency`, `/research-transparency`, and `/users` |
| Restricted APIs | `/api/transparency/*` and `/api/users` |
| Direct URL denial | Redirects to `/` and displays `You do not have permission to view this page.` for six seconds |
| Admin-only settings | The Settings page's Multi-Agent Pipeline card is hidden from Farmers |
| Unauthenticated access | Remains redirected to `/login` |

Enforcement is centralized in `frontend/src/config/access.js`; the sidebar,
header, route guard, and app shell all use the same role rules. Backend
transparency routes use router-level `Depends(require_admin)`, and `/api/users`
continues to use `require_admin`. Farmer requests to these APIs return `403`;
unauthenticated requests return `401`.

## Research Transparency changes

Retained sections: System Overview, Dataset Provenance, Data Preprocessing &
Sensor Quality, Five-Agent Pipeline, Model Evaluation, Forecasting Method,
Conflict Resolution, Weights & Sensitivity, Related Work & Positioning,
Performance & Scalability, and Limitations & Roadmap.

- Merged the separate Scalability tab into Performance & Scalability and wired
  scaling dimensions to `/api/transparency/scalability`.
- Removed the duplicate provenance registry while retaining the portfolio
  summary, primary-dataset metadata, and expanded provenance for every dataset.
- Removed dead imports, the unused top-level forecast-actions fetch, and stale
  component state.
- Derived overview KPIs from loaded model metrics instead of hardcoded values.
- Fixed Action Logic to use `getForecastActions()` and the server `actions`
  response without a duplicated `/api` prefix.
- Fixed provenance formatters that could render objects as React children and
  fixed null benchmark rows that crashed the scalability table.
- Benchmark latency values remain the documented sequential test results and
  stay explicitly labeled simulated/conceptual.

## Reviewer response matrix

| Reviewer concern | Finding | Resolution | Status |
|------------------|---------|------------|--------|
| Async request races and state updates after unmount | Several pages could apply stale responses | Added request IDs and unmount guards in dashboard, recommendations, analytics, disease risk, pipeline, transparency, and app shell | Fixed |
| Provenance and "agentic AI" claims | Demo traces could be confused with real farm execution | Added explicit `is_demo`, `data_provenance`, owner scoping, and sequential-pipeline wording | Fixed |
| Missing related-work API | Frontend called an unimplemented `/api/transparency/related-work` endpoint and logged a 404 | Related work now returns the reviewed static positioning data without a failing request | Fixed |
| Recommendations runtime failure | Duplicate `illustrative_factors` keyword caused HTTP 500 | Replaced duplicate constructor argument with `model_copy(update=...)` | Fixed |
| Analytics runtime failure | Same pipeline path failed after the recommendation fix | Covered by recommendation/analytics regression tests | Fixed |
| Legacy vs new farm routes | Orchestrator assumed nested farm fields; `/farms` creates flat fields | Added a single `build_context()` normalizer supporting both formats | Fixed |
| Farm ownership checks | New farms store `user_id`; legacy farms store `owner_id` | Ownership checks now accept either identifier | Fixed |
| First farm activation | Legacy creation left the first farm inactive | First legacy farm is now active; subsequent farms remain inactive | Fixed |
| Health check accuracy | MQTT status could report connected without a reachable broker | Health route performs a real TCP reachability check | Fixed |
| Accessibility | Dialog focus, tabs, accordion, map controls, and labels had gaps | Added keyboard handling, ARIA state, focus management, and labels | Fixed |
| Role separation | Farmers could see and open pipeline, transparency, and users areas | Added centralized role rules, filtered navigation, guarded routes, and admin-only Settings content | Fixed |
| API authorization | Authenticated Farmers could call research/admin endpoints | Applied `require_admin` to all transparency routes and retained it on `/api/users`; added 401/403 tests | Fixed |
| Permission feedback | Direct restricted URLs gave no clear explanation | Redirect to Dashboard with a localized six-second permission alert | Fixed |
| Transparency duplication | Separate scalability and duplicate provenance sections made the audit UI redundant | Consolidated into 11 sections with one portfolio table and retained full provenance | Fixed |
| Transparency runtime integrity | Provenance fields could render objects, and null benchmark rows crashed the table | Added primitive metadata formatters and safe metric formatting, covered by unit and browser tests | Fixed |
| Service fallback masking | Transparency `401/403` responses could be replaced by demo fallback data | Client now rethrows authentication/authorization errors | Fixed |
| Synthetic data disclosure | Datasets and telemetry are simulated | README, data dictionary, transparency route, and report state this explicitly | Documented |
| Metric consistency | 87.63% deployed result and 91.47% paper benchmark were easy to conflate | Both are documented separately with provenance | Documented |
| Production dependency risk | Older axios, react-router-dom, geoman, and follow-redirects | Updated; production audit is now clean | Fixed |
| Dev dependency advisories | Vitest/Vite advisories remain | Fix requires major Vite 8 / Vitest 5 upgrade; tracked as remaining work | Open |
| Manuscript section corrections | No manuscript with Sections III/IV is present | Cannot apply exact section-number edits without the source document | Blocked |
| Backend virtual environment | `backend/venv` references a missing Python 3.14 installation | Tests run with system Python 3.12; environment rebuild needs approval | Blocked |

## Key implementation evidence

- `backend/app/agents/recommendation_agent.py`: removed duplicate keyword argument.
- `backend/app/agents/orchestrator.py`: added legacy/new farm context normalization.
- `backend/app/routes/farm_profile.py`: owner compatibility and first-farm activation.
- `backend/app/routes/analytics.py`, `recommendations.py`, `transparency.py`: unified ownership checks.
- `backend/app/routes/transparency.py`: router-level Admin enforcement for every transparency endpoint.
- `backend/tests/test_recommendations.py`: covers first-farm activation, recommendation output, legacy analytics, and new-route analytics.
- `backend/tests/test_transparency.py`: covers unauthenticated `401`, Farmer `403`, Admin report access, real/demo traces, and unknown-farm `404`.
- `frontend/src/config/access.js`: centralized roles, restricted paths, and role-filtered navigation.
- `frontend/src/components/Sidebar.jsx`, `Header.jsx`, `ProtectedRoute.jsx`, `App.jsx`: consistent role-aware navigation, guards, and permission feedback.
- `frontend/src/pages/Settings.jsx`: Admin-only technical pipeline card.
- `frontend/src/pages/ResearchTransparency.jsx`: consolidated 11-section audit, removed duplicate registry, live scalability data, corrected Action Logic, and fixed provenance rendering.
- `frontend/src/components/transparency/PerformanceScalabilityPanel.jsx`: safe benchmark rendering and backend scalability dimensions.
- `frontend/src/config/datasetMetadata.js`: primitive-safe provenance formatters for every dataset.
- `frontend/src/config/__tests__/access.test.js`: Farmer navigation and Admin path rules.
- `frontend/src/config/__tests__/datasetMetadata.test.js`: guards against object-valued provenance rendering.
- `frontend/src/services/__tests__/transparencyService.test.js`: covers static related work and `401/403` rethrowing.
- `frontend/src/components/common/PageHeader.jsx`, `PageSkeleton.jsx`, `SkeletonCard.jsx`: shared page headers and stable loading placeholders.
- `frontend/src/pages/Dashboard.jsx`, `Analytics.jsx`, `DiseaseRisk.jsx`, `CropRecommendations.jsx`, `Users.jsx`: consistent page headers, skeletons, empty states, and error handling.
- `frontend/src/index.css`: reduced-motion support.
- Browser E2E observed HTTP 200 for registration/login, farms, dashboard, recommendations, analytics, profile, Admin transparency/scalability/report, and users APIs; Farmer research/users calls returned `403`.

## Verification commands

```powershell
cd backend
python -m pytest tests -q
python -m compileall -q app tests

cd ..\frontend
npm test
npm run build

cd C:\Users\Jabil Joshua\AppData\Local\Temp\opencode\agri-e2e
.\run-role-smoke.ps1
```

## Remaining work

1. Human visual review of the captured desktop and mobile screenshots.
2. Upgrade Vite and Vitest in a dedicated change to clear dev-only advisories.
3. Rebuild or replace the broken backend virtual environment.
4. Apply manuscript-specific section corrections when the source manuscript is available.
5. Consider route-level code splitting for the 1.43 MB frontend bundle.
6. Optionally extend the shared `PageHeader` treatment to Farm Profile and Profile for complete visual consistency.
