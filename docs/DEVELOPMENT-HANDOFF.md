# V14 development handoff: 14.0.0-dev.2

Base repository LuvacZantor/zft-npc-enhancer, existing develop-v14 branch,
commit 0f0f7ee08787ab9ba2f998ed208c5372743aca79. Main retains that V13 checkpoint. The owner authorized publishing the completed
V14 source to this existing develop-v14 branch in this conversation. No main
promotion, tag or stable Release is included.

Target: Core 14.371 / D&D5e 6.1.1 / Node 24.22.3. No verified manifest field
is set. The original 15 files are retained verbatim in reference/v13 with their
hashes in PROVENANCE.json. Runtime ID, presets, APIs, flags, client setting,
legacy removal path and owned-effect ID preservation remain intact.

Runtime changes: main.mjs toolbar/bootstrap, presets.mjs native change rows,
service.mjs version/authority/HP/recovery handling, state.mjs native data reads,
stealth.mjs V14 filter, ui.mjs ApplicationV2. CSS changes only version-identification comments;
the complete rule body is unchanged from V13.

Current regression suite carries forward all 39 baseline scenarios with V14
adapters, and adds native effect, HP, recovery, authority and toolbar scenarios.
The build report supplies exact source/extracted totals, source hashes and ZIP
checksum. Adapter tests do not prove native Foundry behavior.

A different/disabled/missing HP effect requires review; missing ledgers with a
managed HP effect are not automatically reconstructed. Failure to restore HP
keeps the new effect for recovery instead of deleting it and potentially losing
clamped HP. Half-health or external max-HP scale/override effects block arithmetic
until reviewed. Only the active GM may mutate where Core provides that identity.
No distributed socket protocol or automatic data migration is introduced.

The owner reported that dev.1 functionality works and requested the final icon
correction plus a repository checkpoint. Dev.2 changes only fa-user-gear and
version identification in runtime. No repeat of accepted functionality tests
is required solely for this icon. Its visual confirmation remains pending.

Next: owner installs dev.2 to confirm the distinct icon. Retain remaining
coverage for scheduled acceptance; the full procedure is
V14-TESTING.md. Capture runtime versions and Apply/Update/Remove, real roll and
GM/player stealth results. Respond to observed failures with the next dev version.
Do not repeat the completed audit without a changed source or dependency.

Rollback: preserve the prior lab module directory and world backup. V13 production
is untouched. Use the test-world backup to undo new test enhancements before
binary rollback if necessary; do not run this package in V13. No stable promotion,
tag or release follows from passing local checks.
