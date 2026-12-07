import assert from "node:assert/strict";
import { MODULE_ID } from "../scripts/presets.mjs";
export function setup({ actorType = "npc", actorLink = false, gm = true, owner = true, hp = 100, value = 70, version = "6.1.1" } = {}) {
  const tokenFlags = new Map();
  const source = { hp: { max: hp, value } };
  let effectSequence = 0;
  const effects = new Map();
  effects.find = predicate => [...effects.values()].find(predicate);
  const actor = {
    type: actorType, isOwner: owner, effects, _updates: [],
    system: { attributes: { hp: { max: hp, value } } },
    _baseMax: hp,
    prepareData() {
      const bonus = [...effects.values()].filter(e => !e.disabled)
        .flatMap(e => e.system?.changes ?? e.changes ?? [])
        .filter(c => c.key === "system.attributes.hp.max" && (c.type === "add" || c.mode === 2))
        .reduce((sum, c) => sum + Number(c.value), 0);
      this.system.attributes.hp.max = this._baseMax + bonus;
      this.system.attributes.hp.value = Math.min(this.system.attributes.hp.max + (this.system.attributes.hp.tempmax ?? 0), this.system.attributes.hp.value);
    },
    async createEmbeddedDocuments(type, payloads) {
      assert.equal(type,"ActiveEffect");
      return payloads.map(data=>{
        const id=`effect${++effectSequence}`;
        const effect={...data,system:data.system ?? {changes:data.changes ?? []},id,getFlag(ns,key){return this.flags?.[ns]?.[key]},
          async update(changes){
            for (const [key,value] of Object.entries(changes)) {
              if (key === `flags.${MODULE_ID}`) this.flags[MODULE_ID]=structuredClone(value);
              else if (key === `flags.${MODULE_ID}.stealth`) (this.flags[MODULE_ID] ??= {}).stealth=value;
              else if (key === "system.changes") this.system.changes=structuredClone(value);
              else this[key]=structuredClone(value);
            }
            actor.prepareData();
          }};
        effects.set(id,effect);return effect;
      }).map(effect => { this.prepareData(); return effect; });
    },
    async deleteEmbeddedDocuments(type, ids) { for (const id of ids) effects.delete(id); this.prepareData(); },
    async update(changes, options = {}) {
      this._updates.push({ changes: structuredClone(changes), options: structuredClone(options) });
      const hp=this.system.attributes.hp;
      if (changes["system.attributes.hp.max"]!==undefined) this._baseMax=changes["system.attributes.hp.max"];
      if (changes["system.attributes.hp.value"]!==undefined) hp.value=changes["system.attributes.hp.value"];
      this.prepareData();
    }
  };
  const token={
    id:"abc",uuid:"Scene.scene1.Token.abc",name:"Test Orc",actor,actorLink,
    getFlag:(ns,key)=>tokenFlags.get(`${ns}.${key}`),
    async setFlag(ns,key,val){tokenFlags.set(`${ns}.${key}`,structuredClone(val));},
    async unsetFlag(ns,key){tokenFlags.delete(`${ns}.${key}`);}
  };
  const tokens=new Map([[token.id,token]]);
  globalThis.game={release:{generation:14},version:"14.371",system:{id:"dnd5e",version},user:{isGM:gm}};
  globalThis.canvas={scene:{id:"scene1",tokens},tokens:{controlled:[{document:token}]}};
  globalThis.CONST={ACTIVE_EFFECT_MODES:{ADD:2}};
  globalThis.foundry={utils:{deepClone:structuredClone}};
  globalThis.ui={notifications:{info(){},warn(){},error(){}}};
  return {token,actor,source,ids:{sceneId:"scene1",tokenIds:["abc"]}};
}
