/** Native HP/effect reads shared by the service; never mutate source Actor data here. */
import { MODULE_ID } from "./presets.mjs";

export function readHp(actor) {
  // A stored additive delta is not the effective contribution under non-additive HP modifiers.
  // Refuse ambiguous reversal rather than subtract the wrong amount or change another effect.
  if (actor.hasConditionEffect?.("halfHealth")) {
    throw new Error("Resolve the half-health condition before changing this enhancement; its HP contribution is currently scaled.");
  }
  const effects = actor.allApplicableEffects?.() ?? actor.effects?.values?.() ?? [];
  for (const effect of effects) {
    if (!effectIsActive(effect) || effect.getFlag?.(MODULE_ID, "kind") === "enhancement") continue;
    for (const change of readChanges(effect)) {
      if (change.key !== "system.attributes.hp.max") continue;
      if (!(change.type === "add" || change.type === undefined && change.mode === 2) ||
          change.phase && change.phase !== "initial") {
        throw new Error("Another effect scales or overrides maximum HP. Review it before changing this enhancement.");
      }
    }
  }
  const hp = actor.system?.attributes?.hp;
  const max = Number(hp?.max);
  const value = Number(hp?.value);
  const tempmax = Number(hp?.tempmax ?? 0);
  const effectiveMax = Number(hp?.effectiveMax ?? Math.max(0, max + tempmax));
  if (![max, value, tempmax, effectiveMax].every(Number.isSafeInteger) || max < 1 || value < 0 || value > effectiveMax) {
    throw new Error("NPC must have valid numerical current and effective maximum HP.");
  }
  return { max, value, tempmax, effectiveMax };
}

export function readChanges(effect) {
  const source = effect?.toObject?.();
  return source?.system?.changes ?? source?.changes ?? effect?.system?.changes ?? effect?.changes ?? [];
}

export function effectIsActive(effect) {
  return Boolean(effect && !effect.disabled && !effect.isSuppressed && effect.active !== false);
}

/** Reject edited/conditional max-HP rows rather than subtracting an unproven bonus. */
export function verifyHpContribution(effect, delta) {
  const source = effect.toObject?.();
  const changes = source?.system?.changes ?? source?.changes ?? readChanges(effect);
  const rows = changes.filter(change => change.key === "system.attributes.hp.max");
  let total = 0;
  for (const row of rows) {
    const add = row.type === "add" || (row.type === undefined && row.mode === 2);
    let conditions = row.conditions ?? {};
    if (typeof conditions === "string") {
      try { conditions = JSON.parse(conditions); } catch { conditions = { invalid: true }; }
    }
    if (!add || row.phase && row.phase !== "initial" || Object.keys(conditions ?? {}).length ||
        !Number.isSafeInteger(Number(row.value)) || Number(row.value) < 0) {
      throw new Error("The managed HP effect was edited or made conditional. Review the NPC before changing it.");
    }
    total += Number(row.value);
  }
  if (total !== delta) throw new Error("The managed HP effect no longer matches its recorded bonus. Review the NPC before changing it.");
}
