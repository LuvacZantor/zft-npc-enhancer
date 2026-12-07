import test from "node:test";
import assert from "node:assert/strict";
import { setup } from "./helpers.mjs";
import { runSelected, verifyEnvironment } from "../scripts/service.mjs";
import { PRESETS, MODULE_ID, effectChanges } from "../scripts/presets.mjs";
import { readChanges, readHp, verifyHpContribution } from "../scripts/state.mjs";

test("V14 native effect rows use current fields with no legacy mode", async () => {
  const {actor,ids}=setup(); await runSelected("apply",ids,PRESETS.elite,"elite");
  const effect=[...actor.effects.values()][0];
  assert.equal(effect.type,"base"); assert.equal(effect.img,"icons/svg/shield.svg");
  assert.equal(effect.changes,undefined); assert.equal(effect.icon,undefined);
  assert.equal(effect.system.changes.length,11);
  for(const change of effect.system.changes) {
    assert.equal(change.type,"add"); assert.equal(change.phase,"initial");
    assert.equal(change.mode,undefined); assert(!change.key.includes("system.bonuses."));
  }
  assert.equal(effect.flags.dae,undefined,"do not opt into a second current-HP grant owner");
});

test("retained row IDs survive preset changes", () => {
  const previous=effectChanges(PRESETS.elite,50).map((c,i)=>({...c,_id:`row${i}`}));
  const next=effectChanges(PRESETS.boss,100,previous);
  assert.deepEqual(next.map(c=>c._id),previous.map(c=>c._id));
  assert.equal(next.find(c=>c.key==="system.attributes.hp.max").value,"100");
});

test("temporary maximum permits HP above base maximum when updating and removing", async () => {
  const {actor,ids}=setup({value:100}); actor.system.attributes.hp.tempmax=20;
  await runSelected("apply",ids,PRESETS.elite,"elite");
  actor.system.attributes.hp.value=160; // 10 wounds against effective max 170
  assert.equal((await runSelected("update",ids,PRESETS.boss,"boss"))[0].status,"updated");
  assert.equal(actor.system.attributes.hp.value,210);
  assert.equal(actor.system.attributes.hp.tempmax,20);
  assert.equal((await runSelected("remove",ids))[0].status,"removed");
  assert.equal(actor.system.attributes.hp.value,110);
  assert.equal(actor.system.attributes.hp.max,100);
  assert.equal(actor.system.attributes.hp.tempmax,20);
});

test("negative temporary maximum retains wounds without negative current HP", async () => {
  const {actor,ids}=setup({value:60});actor.system.attributes.hp.tempmax=-20;
  await runSelected("apply",ids,PRESETS.elite,"elite");
  assert.equal(actor.system.attributes.hp.value,110);
  assert.equal((await runSelected("remove",ids))[0].status,"removed");
  assert.equal(actor.system.attributes.hp.value,60);
  assert.equal(actor.system.attributes.hp.tempmax,-20);
});

test("disabled enhancement removes without subtracting HP twice", async () => {
  const {actor,ids}=setup();await runSelected("apply",ids,PRESETS.elite,"elite");
  const effect=[...actor.effects.values()][0];effect.disabled=true;actor.prepareData();
  const before=actor.system.attributes.hp.value;
  const [result]=await runSelected("remove",ids);
  assert.equal(result.status,"removed");assert.match(result.message,/inactive/);
  assert.equal(actor.system.attributes.hp.value,before);assert.equal(actor.effects.size,0);
});

test("suppressed enhancement removes without a second HP subtraction", async () => {
  const {actor,ids}=setup();await runSelected("apply",ids,PRESETS.elite,"elite");
  const effect=[...actor.effects.values()][0];effect.isSuppressed=true;effect.active=false;
  const before=actor.system.attributes.hp.value;
  const [result]=await runSelected("remove",ids);
  assert.equal(result.status,"removed");assert.match(result.message,/inactive/);
  assert.equal(actor._updates.length,1,"removal makes no direct HP update");
  assert.equal(actor.system.attributes.hp.value,Math.min(100,before));
});

test("edited HP contribution refuses removal before mutating anything", async () => {
  const {actor,token,ids}=setup();await runSelected("apply",ids,PRESETS.elite,"elite");
  const effect=[...actor.effects.values()][0];
  effect.system.changes.find(c=>c.key==="system.attributes.hp.max").value="80";actor.prepareData();
  const before=structuredClone(actor.system.attributes.hp);
  const [result]=await runSelected("remove",ids);
  assert.equal(result.status,"failed");assert.match(result.message,/no longer matches/);
  assert.deepEqual(actor.system.attributes.hp,before);assert.equal(actor.effects.size,1);
  assert(token.getFlag(MODULE_ID,"enhancement"));
});

test("conditional managed HP rows require review", () => {
  const effect={system:{changes:[{key:"system.attributes.hp.max",type:"add",phase:"initial",value:"50",conditions:'{"k":"bloodied"}'}]}};
  assert.throws(()=>verifyHpContribution(effect,50),/conditional/);
});

test("effect snapshots use raw source rather than prepared Filter instances", () => {
  const raw=[{key:"system.attributes.hp.max",type:"add",value:"50",conditions:"{}"}];
  const effect={system:{changes:[{conditions:{prepared:true}}]},toObject:()=>({system:{changes:raw}})};
  assert.strictEqual(readChanges(effect),raw);assert.doesNotThrow(()=>verifyHpContribution(effect,50));
});

test("orphaned HP effect without token ledger refuses destructive cleanup", async () => {
  const {actor,token,ids}=setup();await runSelected("apply",ids,PRESETS.elite,"elite");
  await token.unsetFlag(MODULE_ID,"enhancement");
  const [result]=await runSelected("remove",ids);
  assert.equal(result.status,"failed");assert.match(result.message,/no token HP ledger/);
  assert.equal(actor.effects.size,1);assert.equal(actor.system.attributes.hp.value,120);
});

test("active GM restriction prevents a second GM from mutating", async () => {
  const {actor,ids}=setup();game.user.id="gm2";game.users={activeGM:{id:"gm1"}};
  await assert.rejects(runSelected("apply",ids,PRESETS.elite,"elite"),/active GM/);
  assert.equal(actor.effects.size,0);
});

test("active GM can mutate through the service", async () => {
  const {ids}=setup();game.user.id="gm1";game.users={activeGM:{id:"gm1"}};
  assert.equal((await runSelected("apply",ids,PRESETS.elite,"elite"))[0].status,"applied");
});

test("unsupported cores, builds and system versions are rejected", () => {
  for(const [core,version,system] of [[13,"13.351","6.1.1"],[14,"14.370","6.1.1"],[15,"15.1","6.1.1"],[14,"14.371","6.1.2"],[14,"14","6.1.1"]]) {
    setup();game.release.generation=core;game.version=version;game.system.version=system;
    assert.throws(()=>verifyEnvironment());
  }
});

test("duplicate selections are deduplicated", async () => {
  const {actor,ids}=setup();ids.tokenIds.push(ids.tokenIds[0]);
  const result=await runSelected("apply",ids,PRESETS.elite,"elite");
  assert.equal(result.length,1);assert.equal(actor.effects.size,1);
});

test("scene changes are rejected before writes", async () => {
  const {actor,ids}=setup();canvas.scene.id="elsewhere";
  await assert.rejects(runSelected("apply",ids,PRESETS.elite,"elite"),/scene has changed/);
  assert.equal(actor.effects.size,0);
});

test("token removed during effect creation causes rollback", async () => {
  const {actor,token,ids}=setup();const create=actor.createEmbeddedDocuments.bind(actor);
  actor.createEmbeddedDocuments=async(...args)=>{const value=await create(...args);canvas.scene.tokens.delete(token.id);return value;};
  assert.equal((await runSelected("apply",ids,PRESETS.elite,"elite"))[0].status,"failed");
  assert.equal(actor.effects.size,0);assert.equal(actor.system.attributes.hp.value,70);
});

test("partial token flag failure rolls back owned HP and effect", async () => {
  const {actor,token,ids}=setup();const set=token.setFlag.bind(token);
  token.setFlag=async(...args)=>{await set(...args);throw new Error("flag acknowledgment lost");};
  assert.equal((await runSelected("apply",ids,PRESETS.elite,"elite"))[0].status,"failed");
  assert.equal(actor.effects.size,0);assert.equal(actor.system.attributes.hp.value,70);
  assert.equal(token.getFlag(MODULE_ID,"enhancement"),undefined);
});

test("failed HP rollback retains effect for GM recovery", async () => {
  const {actor,token,ids}=setup();const update=actor.update.bind(actor);let calls=0;
  actor.update=async(...args)=>{if(++calls>1)throw new Error("HP rollback unavailable");return update(...args);};
  token.setFlag=async()=>{throw new Error("flags unavailable");};
  const [result]=await runSelected("apply",ids,PRESETS.elite,"elite");
  assert.equal(result.status,"failed");assert.match(result.message,/recovery requires/);
  assert.equal(actor.effects.size,1);assert.equal(actor.system.attributes.hp.value,120);
});

test("failed update restores effect, HP and token ledger", async () => {
  const {actor,token,ids}=setup();await runSelected("apply",ids,PRESETS.elite,"elite");
  const state=structuredClone(token.getFlag(MODULE_ID,"enhancement"));const set=token.setFlag.bind(token);let once=true;
  token.setFlag=async(...args)=>{await set(...args);if(once){once=false;throw new Error("lost update acknowledgement");}};
  const [result]=await runSelected("update",ids,PRESETS.boss,"boss");
  assert.equal(result.status,"failed");assert.equal(actor.system.attributes.hp.max,150);
  assert.equal(actor.system.attributes.hp.value,120);assert.deepEqual(token.getFlag(MODULE_ID,"enhancement"),state);
});

test("interrupted removal is retryable without a second subtraction", async () => {
  const {actor,ids}=setup();await runSelected("apply",ids,PRESETS.elite,"elite");
  const remove=actor.deleteEmbeddedDocuments.bind(actor);let once=true;
  actor.deleteEmbeddedDocuments=async(...args)=>{if(once){once=false;throw new Error("temporary deletion failure");}return remove(...args);};
  assert.equal((await runSelected("remove",ids))[0].status,"failed");
  assert.equal(actor.system.attributes.hp.value,70);
  assert.equal((await runSelected("remove",ids))[0].status,"removed");
  assert.equal(actor.system.attributes.hp.value,70);
});

test("temporary max HP change during interrupted removal is rejected", async () => {
  const {actor,token,ids}=setup();await runSelected("apply",ids,PRESETS.elite,"elite");
  const state=token.getFlag(MODULE_ID,"enhancement");
  await token.setFlag(MODULE_ID,"enhancement",{...state,hpRemovalPlan:{fromMax:150,fromEffectiveMax:150,fromValue:120,toValue:70}});
  actor.system.attributes.hp.tempmax=20;
  const [result]=await runSelected("remove",ids);
  assert.equal(result.status,"failed");assert.match(result.message,/Maximum HP changed/);
  assert.equal(actor.system.attributes.hp.value,120);
});

test("effective maximum reader honors zero and negative modifiers", () => {
  assert.deepEqual(readHp({system:{attributes:{hp:{max:100,tempmax:-100,effectiveMax:0,value:0}}}}),{max:100,tempmax:-100,effectiveMax:0,value:0});
  assert.throws(()=>readHp({system:{attributes:{hp:{max:100,value:101}}}}),/valid numerical/);
});

test("half-health state blocks a mathematically ambiguous reversal", async () => {
  const {actor,ids}=setup();await runSelected("apply",ids,PRESETS.elite,"elite");
  actor.hasConditionEffect=id=>id==="halfHealth";
  const before=structuredClone(actor.system.attributes.hp);
  const [result]=await runSelected("remove",ids);
  assert.equal(result.status,"failed");assert.match(result.message,/half-health/);
  assert.deepEqual(actor.system.attributes.hp,before);assert.equal(actor.effects.size,1);
});

test("foreign max HP scaling blocks enhancement without editing the foreign effect", async () => {
  const {actor,ids}=setup();const [foreign]=await actor.createEmbeddedDocuments("ActiveEffect",[{flags:{},system:{changes:[{key:"system.attributes.hp.max",type:"multiply",phase:"initial",value:"2"}]}}]);
  const [result]=await runSelected("apply",ids,PRESETS.elite,"elite");
  assert.equal(result.status,"failed");assert.match(result.message,/scales or overrides/);
  assert.equal(actor.effects.size,1);assert.strictEqual(actor.effects.get(foreign.id),foreign);
});
