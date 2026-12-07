import test from "node:test";
import assert from "node:assert/strict";
import { setup } from "./helpers.mjs";
import { MODULE_ID } from "../scripts/presets.mjs";

let serial=0;
async function bootstrap({tools,gm=true}={}) {
  setup({gm});
  const once=new Map(),events=new Map();
  globalThis.Hooks={once:(name,cb)=>once.set(name,cb),on:(name,cb)=>events.set(name,cb)};
  const mod={active:true};game.modules=new Map([[MODULE_ID,mod]]);
  if(tools)game.modules.set("zft-tools",tools);
  game.settings={register(){}};
  globalThis.foundry.applications={api:{ApplicationV2:class {}}};
  class Effect { _displayScrollingStatus(){return "normal";} }
  globalThis.CONFIG={ActiveEffect:{documentClass:Effect}};
  ui.controls={controls:{tokens:{tools:{}}},render(){return Promise.resolve();}};
  await import(`../scripts/main.mjs?bootstrap=${serial++}`);
  once.get("init")();await once.get("ready")();
  return{once,events,mod};
}

test("standalone bootstrap exposes one opener and public API",async()=>{
  const {mod}=await bootstrap();
  const group=ui.controls.controls[MODULE_ID];assert(group);
  assert.deepEqual(Object.values(group.tools).filter(t=>t.button).map(t=>t.name),["npc-enhancer"]);
  assert.equal(mod.api.remove,mod.api.open);assert.equal(typeof mod.api.runSelected,"function");
});

test("Tools registration avoids standalone duplicate and remains idempotent",async()=>{
  const registered=[];const tools={active:true,api:{registerTool(owner,tool){registered.push({owner,tool});return true;}}};
  const {events}=await bootstrap({tools});
  assert.equal(registered.length,1);assert.equal(registered[0].owner,MODULE_ID);
  assert.equal(registered[0].tool.gmOnly,true);assert.equal(typeof registered[0].tool.onChange,"function");
  assert.equal(ui.controls.controls[MODULE_ID],undefined);
  events.get("getSceneControlButtons")(ui.controls.controls);events.get("canvasReady")();
  assert.equal(registered.length,1);
});

test("late Tools API replaces fallback on canvas readiness",async()=>{
  const tools={active:true};const {events}=await bootstrap({tools});
  assert(ui.controls.controls[MODULE_ID]);
  tools.api={registerTool(){return true;}};events.get("canvasReady")();
  assert.equal(ui.controls.controls[MODULE_ID],undefined);
});

test("Tools registration failure leaves functional fallback",async()=>{
  await bootstrap({tools:{active:true,api:{registerTool(){throw new Error("Tools unavailable");}}}});
  assert(ui.controls.controls[MODULE_ID]);
});

test("players receive API guarded by service but no toolbar opener",async()=>{
  const {mod}=await bootstrap({gm:false});
  assert.equal(ui.controls.controls[MODULE_ID],undefined);
  assert.equal(mod.api.open(),undefined);
  await assert.rejects(mod.api.runSelected("apply",{sceneId:"scene1",tokenIds:["abc"]},{hpPercent:150,ac:0,attack:0,damage:0,saves:0}),/Only a GM/);
});
