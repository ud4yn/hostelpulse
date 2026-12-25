# HOSTELPULSE — local campus issue intelligence

HostelPulse turns unstructured campus/hostel complaints into actionable maintenance tickets. It demonstrates natural-language issue triage, priority suggestions, department routing, action plans, a human-review workflow, and a dashboard.

## Features
- Student issue submission with optional anonymous reporting
- Explainable local category, priority, department and action-plan extraction
- Similar open-report hint based on category and location
- Admin dashboard, search, status updates and category insights
- Duplicate detection using local token similarity
- Recurring complaint and location intelligence
- Complete status history, department assignment and admin notes
- Demo reset and browser-only persistence
- LocalStorage persistence for this prototype

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite.

## Responsible-use note
Local heuristic outputs are preliminary recommendations, not validated probabilities or verified facts. Campus staff must validate reports, severity and action plans. Do not submit names, phone numbers or sensitive personal details. Critical or immediate danger should be reported directly to campus emergency/security staff; do not rely on this prototype for emergency response.

## Tech
React, Vite, Lucide, browser LocalStorage, weighted local heuristics.

## Demo data
The initial dashboard contains clearly illustrative sample tickets. New tickets are stored in the browser's LocalStorage. Clear site data to reset the demo.
