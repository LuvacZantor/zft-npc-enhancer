# NPC Enhancer 14.0.0-dev.2: live test procedure

Status: owner-reported initial dev.1 functionality pass; detailed cases below
were not individually reported. Dev.2 icon confirmation is pending. Preserve
the accepted smoke result; local adapter passes are reported separately.
Prerequisites: independent lab, Core 14.371, D&D5e 6.1.1, test-world backup,
a GM client and a player client. Test an unlinked NPC with 100 maximum HP.
Record its initial HP, AC, attack/save modifiers, source Actor and effect IDs.

1. Open NPC Enhancer with no selection, then select the NPC. Expect one 460px
   window and Apply. Reopen it; expect the same window. Change selection and type
   custom values; focus and unfinished edits should survive status refreshes.
2. At 70/100 HP, Apply Elite. Expect 120/150 HP, +1 AC, +1 weapon/spell attack,
   +2 flat weapon/spell attack damage and +1 ability saves. The native effect
   Changes tab must show typed changes, including the numeric +50 maximum HP.
   World Actor and another unlinked token from it must remain unchanged.
3. Deal 20 real damage: expect 100/150. Update to Boss: expect 150/200 with the
   same effect ID. Remove: expect 50/100, retaining all 50 wounds. Other effects,
   Items and Activities must remain unchanged. The window stays open.
4. Give a separate +20 temporary maximum HP through a native effect. Test valid
   current HP above base maximum, Update and Remove. Preserve the separate
   tempmax and numerical wounds; no invalid-state rejection solely for that HP.
5. Disable the managed enhancement before Remove. Expect cleanup with an HP-review
   warning and no extra direct HP subtraction. A manually edited HP amount,
   partial missing ledger or half-health/scaling state should fail safely and
   identify review, preserving ambiguous data. Restore the test-world backup if
   intentionally producing partial states; do not repair by blind subtraction.
6. Roll melee/ranged weapon and spell attacks/damage plus six ability saves.
   Expect each bonus once. Check critical and multi-part damage. Fixed AC
   overrides retain system precedence; save-only damage is not newly enhanced.
7. With Stealth on, Apply/Update/Remove should suppress only owned floating
   effect/HP text on both clients. Repeat with it off. A real attack/heal and an
   unrelated effect must still display normal text. Bookkeeping should cause
   no concentration save. Zero-HP/downed cleanup remains native/automation-owned.
8. Test mixed selections: unenhanced/enhanced NPCs, PCs and linked tokens. Actions
   affect only their eligible category. Players must have no usable opener or
   mutation API. If testing two GMs, only the active GM can change enhancements.
9. Test with Tools enabled, disabled and after normal canvas rebuilding. Expect
   one opener through the chosen integration, respecting Tools organizer hiding.
   X/Close and reopen must not accumulate listeners. Resize/zoom the compact UI.
10. Repeat representative attacks, damage, concentration and effect operations
    with DAE 14.6.10, Midi 14.7.1, CAT 0.1.11 and CPR 2.1.11 beta. No duplicate
    HP grant, bonus or effect deletion. Do not enable DAE raiseCurrentHp for the
    module's managed effects.

Expected console prefix: [ZFT] followed by v14.0.0-dev.2 and NPC Enhancer.
Normal actions log applied/updated/removed counts. Exceptions, wrong HP, duplicate
icons/effects/bonuses, changed source Actors or missing UI are failures. Include
sanitized console output, action, before/after HP and exact client/runtime versions
when reporting. This package is a local development candidate, not a stable release.
