## Open documents (2026-12-01)
- review   README.md
- decide   README.md § Real and sample

## Log

### 2026-12-01: marketplace branch
- Owner's intent: "a marketplace for digital art made on PCB by people, they bring their stuff, you buy the file to send to PCBWay, the point is that the pieces themselves are super beautiful."
- Branch `marketplace` reimagines the app around that. `main` (the Cursor Agent's LED studio) is untouched.
- Eight generated sample pieces; files pass `scripts/check-fab.py` (pygerber and pcb-tools, independent of the writer). Controls: the bad board fails on every planted defect, the good board passes.
- Clickthrough on the shared browser: every flow passes, including phone width.
- Fixed on the way: the dev server blocked hydration at 127.0.0.1 (`allowedDevOrigins`); per-hole clear-polarity cuts made renders take up to 4.6 s to draw (now under 0.2 s).
- Open for the owner: payments, buyer licence, storage, relation to PCBWay Shared Projects, and deleting the old studio routes.
