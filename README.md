# ZFT NPC Enhancer: 14.0.0-dev.2

Initial V14 development checkpoint for Foundry 14.371 / D&D5e 6.1.1.
Owner-reported initial functionality acceptance for dev.1; dev.2 changes its icon
and version only. The new icon still requires visual confirmation; detailed
GM/player and automation case coverage remains incomplete.

NPC Enhancer provides a persistent GM window for Apply, Update and Remove on
selected unlinked NPC tokens. Presets and mechanics are retained from V13:

| Preset | Max HP | AC | Attack | Flat damage | Ability saves |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sturdy | 150% | 0 | 0 | 0 | 0 |
| Elite | 150% | +1 | +1 | +2 | +1 |
| Boss | 200% | +2 | +2 | +4 | +2 |

Custom values remain available. Existing wounds are retained by adjusting current
HP by the change in the enhancement grant. HP percentage uses each NPC's own
non-temporary maximum; separate temporary maximum HP is preserved. Update retains
the managed effect ID and retained change-row IDs. Source/world Actors, linked
NPC tokens, PCs, other effects, Items and Activities are not changed.

The native V14 window starts at 460px with the existing 3+2 controls and scoped
ZFT theme. Selection refreshes do not rerender the form or steal input focus.
It stays open after actions; X/Close detaches selection hooks. Detachment into
another browser window is disabled for this first candidate.

## Install and test

Extract zft-npc-enhancer-v14.0.0-dev.2.zip into the independent V14 server's
Data/modules directory. Confirm Data/modules/zft-npc-enhancer/module.json
exists, enable the module, and refresh clients. Restart the lab only if needed
to discover the manifest. Use a disposable V14 test world and retain its backup.
Do not copy V13 data into V14.

Open NPC Enhancer through ZFT Tools or its standalone canvas group. Only the
active GM client may mutate enhancements when Foundry identifies an active GM;
other GM clients can inspect the window. Players cannot execute mutations.
No new socket dependency is required.

Follow [V14 testing](docs/V14-TESTING.md). Start with one unlinked NPC and the
native system, then test the pinned automation profile.

## V14 changes

- ApplicationV2 replaces the legacy Dialog; the established workflow is retained.
- Native base effects use img and system.changes with add/initial rows.
- Attack, damage and ability save changes use D&D5e 6.1.1 system.rolls fields.
- Temporary effective maximum HP is respected on Update and Remove.
- Inactive or missing effects are removed without blind extra HP subtraction;
  a warning identifies the state requiring review. Ambiguous edited HP rows,
  orphaned HP effects without a token ledger, half-health conditions and external
  max-HP scaling/override effects require GM review rather than unsafe arithmetic.
- Apply/Update roll back owned changes on failure. Interrupted removal is retryable;
  changing HP during an interrupted removal blocks an ambiguous retry.
- Stealth Mode remains a client preference, enabled by default. Its narrow effect
  text filter installs on every client; HP bookkeeping keeps concentration checks
  disabled. Real combat feedback remains operational. It is not data concealment.

## Dependencies and automation

D&D5e 6.1.1 is the pinned system target. ZFT Tools is optional; the module works
through a standalone canvas group without it. DAE, Midi-QOL, CAT, CPR, SocketLib
and libWrapper are not new direct requirements.

The recorded lab stack is DAE 14.6.10, Midi-QOL 14.7.1, CAT 0.1.11, CPR 2.1.11
V14 beta, SocketLib 1.1.4 and libWrapper 1.13.5.1. DAE's raiseCurrentHp markers
are deliberately absent: NPC Enhancer owns its current-HP grant and reversal.
Do not opt its effects into a second HP-grant mechanism.

Native fixed AC overrides retain precedence. Damage bonuses retain the four
existing weapon/spell attack categories; save-only or bespoke Activities are not
newly included. Effects persist until manually removed; no automatic combat-end
expiration, spell DC changes, action economy or CR recalculation is added.

## Source and evidence

Base: develop-v14 at 0f0f7ee08787ab9ba2f998ed208c5372743aca79.
Current V14 source belongs on develop-v14. Main retains the V13 baseline.
This checkpoint does not promote main, create a tag or publish a stable Release.
See [owner acceptance](docs/validation/2026-12-07-initial-v14-acceptance.md).
[Development handoff](docs/DEVELOPMENT-HANDOFF.md),
[provenance and protected hashes](docs/PROVENANCE.json),
[historical V13 source](reference/README.md).

Run node --test tests/*.test.mjs for current regressions. Historical V13 tests
remain unchanged under reference/v13/tests; they are not V14 acceptance tests.
Build with Python 3.10+ and Node 24.22.3:

    python tools/build.py --output /absolute/output-directory

The build validates source, runs current tests, verifies protected files, parses
CSS, creates a deterministic complete manual-install ZIP, tests its extracted
source and emits a JSON report. No tag, release, deployment or GitHub write is
performed by the build.
