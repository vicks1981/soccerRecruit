# College Men's Soccer Recruiting 2029 Dashboard

[![CI Quality Gates](https://github.com/vicks1981/soccerRecruit/actions/workflows/ci.yml/badge.svg)](https://github.com/vicks1981/soccerRecruit/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-10b981?style=flat-square&logo=github)](https://vicks1981.github.io/soccerRecruit/?demo=true)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)

Recruiting intelligence platform, NCAA compliance engine, and automated Python/AI goalkeeper roster-scouting toolkit covering **126 audited NCAA Division I, II, and III men's soccer programs** across **7 states** (PA, NJ, DE, MD, VA, NC, SC).

---

## Architecture & Scouting Pipeline

```mermaid
flowchart LR
    A["126 NCAA Athletics Sites<br/>(SIDEARM / PrestoSports)"] --> B["Parallel Scouting & Parser<br/>(workflow_scout.py / scrape_rosters.py)"]
    B --> C["Audited Dataset<br/>(126 Programs: 59 D1, 26 D2, 41 D3)"]
    C --> D["React + TypeScript Dashboard<br/>(Need Scores, Compliance, Camps)"]
    D --> E["LAN File Sync / Private Gist Sync"]
```

---

## Key Features

- **126 Audited NCAA Programs (`src/data/programs.json`):** Dynamic breakdown across **59 D1, 26 D2, and 41 D3** programs spanning **PA, NJ, DE, MD, VA, NC, and SC**, with multi-GK depth charts, estimated net price, and drive-time filtering (`<= 4h` toggle).
- **Automated Class of 2029 Goalkeeper Need Scoring:** Deterministic scoring model (`High`, `Medium`, `Low`, `Unverified`) based on returning underclassman goalkeeper depth.
- **NCAA Compliance Engine:** Automatically flags Division I & II communications prior to the **June 15, 2027** direct contact window as logistics/ID-camp pre-contact inquiries while leaving D3 unrestricted.
- **ID Camps & Budget Tracker + ECNL Showcase Schedule Builder:** Tracks camp statuses (`Planned`, `Registered`, `Attended`), budget ceilings, and 3-game showcase schedules directly wired into coach email templates.
- **Private Cross-Device Cloud Sync:** Optional private GitHub Gist sync (`#sync=...` magic link) and local LAN JSON sync keep athlete PII strictly outside the public repository.
- **Automated Roster Scouting Workflows:** Includes standalone Python SIDEARM/PrestoSports HTML scraper & validator (`scripts/scrape_rosters.py`) plus parallel agent scouting definitions (`.agents/skills/roster-scout/SKILL.md`, `scripts/workflow_scout.py`).

---

## Engineering Decisions & Tradeoffs

- **Deterministic Verification Over Blind Scraping:** Roster updates combine automated HTML/agent collection with strict unit-tested normalization (`normalize_year`, `calculate_need_score`, `validate_dataset`) enforced in CI so malformed URLs or missing records never reach production.
- **Privacy-First Architecture:** Athlete profiles, highlight links, and coach outreach logs are stored exclusively in browser storage, gitignored local state, or a user-owned private GitHub Gist—zero family PII is stored in source code.

---

## Quick Start

```bash
git clone https://github.com/vicks1981/soccerRecruit.git
cd soccerRecruit
npm install
npm run dev
```

Open **http://localhost:5174** (supports LAN sync via `/api/user-state` into gitignored `data/user-state.json`).

### Quality Checks & Dataset Validation

```bash
# TypeScript typecheck + unit & dataset integrity tests
npm run typecheck
npm test

# Python roster parser & 126-program dataset unit tests
python3 -m unittest discover -s tests -v
python3 scripts/scrape_rosters.py

# Production build
npm run build
```

---

## License

MIT — see [LICENSE](LICENSE).
