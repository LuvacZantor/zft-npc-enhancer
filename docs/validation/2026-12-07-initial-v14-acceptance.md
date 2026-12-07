# Initial V14 acceptance and icon correction: December 7, 2026

The owner reported that everything else seemed to work correctly after trying
the V14 candidate, identified the duplicate shield icon shared with Compendium
Visibility Manager, and requested the final corrected build and publication to
the module repository. This records owner-reported initial functionality
acceptance, not independently observed execution or an exhaustive test matrix.

Tested artifact: zft-npc-enhancer-v14.0.0-dev.1.zip, 111,729 bytes,
SHA-256 a5f5e5b1134534b31311bfbe4f2e6d8977ce16785749301e169d27dbbaddc79c.
The target was the independent Core 14.371 / D&D5e 6.1.1 / Node 24.22.3 lab.
No fresh runtime dump, world name, separate player evidence or individual
roll/HP case results accompanied the acceptance report.

Dev.2 changes NPC Enhancer's toolbar, standalone group, window and Apply icon
to fa-solid fa-user-gear. Compendium Manager retains its shield; that module is
not modified. Other runtime changes from dev.1 are version identification only.
The new icon has not yet been visually confirmed by the owner. Its final local
checks, extracted-source test results and archive hash are in the build report.

Publication scope: LuvacZantor/zft-npc-enhancer, existing develop-v14 branch,
complete V14 runtime, tests, current documentation, acceptance evidence,
reproducible build recipe and verbatim protected V13 references. Preserve the
parent 0f0f7ee08787ab9ba2f998ed208c5372743aca79 and unrelated repository paths.
The owner’s current publication request authorizes this bounded development
source checkpoint. No main merge, tag, stable GitHub Release, live deployment
or write to zri-infrastructure is included.

Retain accepted functionality; do not restart the completed audit or demand an
exhaustive retest for this cosmetic correction. Remaining live scenarios stay
documented in ../V14-TESTING.md for scheduled testing or a new reported defect.
