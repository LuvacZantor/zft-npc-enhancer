/** ZFT NPC Enhancer v14.0.0-dev.2: native V14 bootstrap and optional toolbar. */
import { MODULE_ID, VERSION } from "./presets.mjs";
import { openEnhancer, registerUI, isSupported } from "./ui.mjs";
import { installStealthStatusFilter, registerStealthSetting } from "./stealth.mjs";

const LOG = `[ZFT] 🛠️ v${VERSION} | NPC Enhancer`;
let zftRegistered = false;
let registering = false;
const tool = { name: "npc-enhancer", title: "NPC Enhancer", icon: "fa-solid fa-user-gear",
  order: 70, button: true, gmOnly: true, visible: true, onChange: () => openEnhancer() };

function registerWithTools() {
  if (!game.user?.isGM || !isSupported()) return false;
  const zft = game.modules.get("zft-tools");
  if (!zft?.active || typeof zft.api?.registerTool !== "function") return zftRegistered = false;
  if (zftRegistered || registering) return zftRegistered;
  registering = true;
  try { zftRegistered = Boolean(zft.api.registerTool(MODULE_ID, tool)); }
  catch (error) { console.warn(`${LOG} ⚠️ | Optional Tools registration failed`, error); }
  finally { registering = false; }
  return zftRegistered;
}

function populateControls(controls) {
  if (!game.user?.isGM || !isSupported()) return;
  registerWithTools();
  if (zftRegistered) { delete controls[MODULE_ID]; return; }
  const select = `${MODULE_ID}-select`;
  controls[MODULE_ID] = {
    name: MODULE_ID, title: "NPC Enhancer", icon: tool.icon, order: 995,
    visible: true, activeTool: select, onChange: () => {},
    tools: {
      [select]: { name: select, title: "NPC Enhancer", icon: tool.icon, order: 0, visible: true, onChange: () => {} },
      [tool.name]: { ...tool, order: 1 }
    }
  };
}

Hooks.once("init", () => {
  registerStealthSetting();
  registerUI();
  Hooks.on("getSceneControlButtons", populateControls);
  Hooks.on("canvasReady", () => {
    if (!registerWithTools()) return;
    if (ui.controls?.controls?.[MODULE_ID]) {
      delete ui.controls.controls[MODULE_ID];
      Promise.resolve(ui.controls.render({ force: true })).catch(error => console.warn(`${LOG} ⚠️ | Toolbar refresh failed`, error));
    }
  });
  console.info(`${LOG} 🚀 | Initializing (target: Foundry 14.371 / D&D5e 6.1.1)`);
});

Hooks.once("ready", () => {
  if (Number(game.release?.generation) === 14 && game.system?.id === "dnd5e" && game.system.version === "6.1.1") {
    installStealthStatusFilter();
  }
  if (!game.user?.isGM) return;
  if (!isSupported()) {
    console.warn(`${LOG} ⚠️ | Unsupported environment: ${game.version}, ${game.system?.id} ${game.system?.version}`);
    return;
  }
  registerWithTools();
  if (ui.controls?.controls) populateControls(ui.controls.controls);
  Promise.resolve(ui.controls?.render?.({ force: true })).catch(error => console.warn(`${LOG} ⚠️ | Toolbar refresh failed`, error));
});
