# Blue Devil Index

A dependency-free Duke men's basketball dashboard. Open `public/index.html` directly or deploy the project to GitHub Pages.

## Updating an existing repository

1. Extract this ZIP. Copy its contents into your repository root, including the hidden `.github` directory and `site/reports.js`. Remove old `public/assets/cards` images; the site no longer uses them.
2. Commit to `main`. Under Settings → Pages, ensure Source is GitHub Actions.
3. Run **Duke stats refresh and Pages** in Actions. Pushes build and deploy the stored snapshot. Manual and scheduled runs refresh current-season data; historical refresh and full diagnostics are optional on manual runs. Scheduled refreshes run every six hours.

## Reports

All games use the same nine report views: Box score, Game flow, Shot chart, Duke’s rotation, Duke’s stints and 2-, 3-, 4-, 5-man lineups. Reports are generated as SVG in the browser, not stored screenshots. Download PNG exports at up to 2× resolution; Copy image uses the browser clipboard where supported. Larger lineup tables are paginated at 32 rows. The rotation report includes the top 12 five-man units by minutes, with all units available in the five-man report. The game-level reports are separate from the interactive season and lineup tables.

Rotation charts and stint tables split at halftime and overtime boundaries, even when the same players remain on the floor. Scoring is allocated using actual period scores. Unknown splits are marked unavailable, never prorated.

## Data

The bundled snapshot has 48 completed game results across the 2025–26 and 2026–27 seasons. Five games (Army and all four 2026 NCAA Tournament games) include official player box and rotation data. The NCAA Tournament archive retains all four games and 91 original rotation intervals. Army also includes supplemental numbers transcribed from the supplied reference graphics, with a separate reference source. Georgia (Dec 8, 2026) includes both final player boxes and cross-checked team totals; its detailed events require refresh. Other games require enrichment by refresh.

The refresh pipeline uses ESPN regular- and postseason schedules plus a tournament-date scoreboard fallback. The four 2026 NCAA Tournament games include both teams’ official boxes, all player plus/minus, official lead and half scores, and paint/other two-point/three-point shot counts. The Shot chart report links directly to each team’s original NCAA LiveStats shot-map page. These PDFs have overlapping markers, so exact shot dots are not inferred from the images. It imports player/team box scores, play-by-play, validated rotations, and shooting locations when available and plausible. Shot events are checked independently against official team FGM/FGA and 3PM/3PA, even if the score timeline or lineups fail validation. Court coordinates are in NCAA feet: the hoop is 5.25 feet from the baseline, the three-point radius is 22 ft 1¾ in, and corner distance is 21 ft 7⅞ in. Dots that contradict the recorded shot value or are implausible are excluded, not moved; incomplete plots display location coverage. Old unvalidated cached plots are ignored. Aggregate zone counts are used instead of misleading dots where official shot totals exist. The Army shot-zone splits and shot-level ORB rates are from the supplied reference. Team ORB% is ORB / (ORB + opponent DRB). Shot-zone ORB% is computed only from identified rebound outcomes after missed field goals and is suppressed when fewer than 80% of misses have resolved rebounds. FG points per attempt excludes free throws. Lineup box fields are shown only when event counts reconcile to team totals or reference values are available. Opponent plus/minus is taken from a reconciled official/ESPN box, or independently reconstructed from opponent substitutions and checked against the final margin. Missing values are not inferred from Duke player plus/minus. Shot zones, chance starts, and other advanced fields are unavailable when the source lacks them; dashes are not zeros. Historical official rotation data is preserved when refresh fails. The displayed estimates are not opponent-adjusted.

Sources: [Duke Athletics](https://goduke.com/sports/mbball/schedule/), NCAA LiveStats, ESPN, [ACC 2025–26 results](https://theacc.com/schedule.aspx?schedule=4455), and the supplied [Army report reference](https://x.com/andreweatherman/status/2117434322273681461). Individual game source links appear in the dashboard.

## Local build and testing

Requires Node.js 22 or later. No npm install required.

```sh
node --test test.cjs
node build.cjs
node refresh.cjs
SEASON=2026 node refresh.cjs
```

`python browser_test.py` requires Playwright and Chromium. `TEST-RESULTS.txt` records the offline checks. Live ESPN HTTP requests and GitHub Pages deployment were not exercised from the build environment. GitHub Actions runs a small deployment smoke check; full diagnostics are optional.

## Version 6 (December 8, 2026)

The default game is the newest completed game. The header shows `v6.1` to verify that GitHub Pages is serving the new build. The Georgia supplement fills the missing opponent box without replacing existing rotations or complete player data. It uses the final ESPN box mirrored in the DukeBluePlanet postgame thread, with team totals checked against the [Georgia Athletics game center](https://georgiadogs.com/game-center/26600). Rounded box minutes and screenshot-derived Duke plus/minus are not independently verified.

The v5 shot-chart renderer is restored: complete validated locations are plotted as dots; aggregate zones are used when complete locations are unavailable. The court retains NCAA geometry. Shot-specific offensive rebound rates now accept generic rebound events with a known team, and team rebounds where not marked dead-ball. Team ORB% and missed-shot ORB% are separate. Player stint points, rebounds and assists are accumulated from chronologically ordered events and reconciled player by player to the box; missing or non-reconciling fields remain unavailable.

The cloud refresh also tries the ESPN CDN play-by-play and box-score routes when a summary is incomplete, and independently attempts the official Duke Athletics schedule-linked SIDEARM player tables, including team totals and available secondary scoring stats. The latter is a build-time fallback, not a source of exact shot coordinates. Existing snapshots are preserved on request failures. The official school parser and alternate CDN are fixture-tested; live HTTP could not be exercised in this build environment. The GitHub Actions job logs per-game coverage and whether school-box fallback succeeds.

For an existing deployment, apply the code-only update ZIP at the repository root. It deliberately omits site/data.js and site/archive2026.js so prior refreshed data is not overwritten. Commit the changes and run the full workflow. Use the full ZIP only for a fresh installation.

## Deployment-only hotfix (v6.2)

This update leaves the v6.1 renderer and data sources unchanged. Pushes build and publish the stored snapshot without fetching either season. Scheduled runs refresh the current season; manual runs can also select `historical` or `diagnostics`. Refreshes have bounded runtime and a failed refresh or snapshot commit does not block deployment. Snapshot writes are atomic; a timed-out refresh leaves the previous complete file available. The deployment smoke check verifies the HTML, script syntax, loaded datasets and latest-game report generation; incomplete tournament coverage is a warning, not a fatal error. The full offline suite remains available with `node --test test.cjs` and no longer depends on the shot chart's footer wording. A broken bundle or failed Pages upload/deployment still fails the workflow. Apply at the repository root; preserve existing snapshot files.

## v6.5

See `V6.5-UPDATE.md` for assist recovery, shot-distance validation and installation.
