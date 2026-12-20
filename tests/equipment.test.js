const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = name=>fs.readFileSync(path.join(__dirname,"..",name),"utf8");
const source = read("assets/js/state/04-runtime-state-profile-preferences.js");
const backupSource = read("assets/js/system/16-backup-restore-debug.js");
const storage = {};
Object.defineProperties(storage,{
  getItem:{value:k=>storage[k]??null},
  setItem:{value:(k,v)=>{storage[k]=String(v);}},
  removeItem:{value:k=>{delete storage[k];}}
});
const keys = Object.fromEntries(["OVR","DRAFT_KEY","LIFECYCLE_KEY","RECS_KEY","AI_PREFS_KEY",
  "USER_PROFILE_KEY","ONBOARDING_KEY","PROGRAM_PROPOSAL_KEY"].map(key=>[key,key]));
const ctx = vm.createContext({
  ...keys,localStorage:storage,APP_VERSION:"test",console:{log(){},warn(){}},
  mfRunPostRestoreValidation(){},mfRecurringStorageDebug(){return {warnings:[],orphanedEventReferences:[]};},
  setTimeout(){}
});
vm.runInContext(source.slice(source.indexOf("const mfEquipment ="))+"\nthis.eq=mfEquipment;",ctx);
vm.runInContext(backupSource.slice(0,backupSource.indexOf("function p8ClearData")),ctx);
const eq = ctx.eq;
const blank = eq.read();
for(const gym of [blank.home,blank.clubhouse]){
  assert.equal(gym.db.status,"unknown");
  assert.equal(gym.gear.anchor,"unknown");
  assert.equal(gym.machines.legPress.increment,null);
  assert.equal(eq.barLoads(gym).length,0);
  assert.equal(eq.capabilities(gym).rackSafeties,false);
}
assert.equal(storage[eq.key],undefined);
const legacyGym = {bench:true,legCurl:true,legExtension:true,preacher:true,bands:true,anchor:true,
  rack:false,safeties:true,cables:false,pullup:false,dbPairs:true,bar:45,db:40,kb:40,
  plates:[[45,2],[35,2],[25,2],[10,4],[5,2],[2.5,2]]};
const legacy = JSON.stringify({version:1,home:legacyGym,clubhouse:legacyGym});
const inventory = eq.parse(legacy);
assert.equal(inventory.home.gear.rack,"unknown");
assert.equal(inventory.home.gear.anchor,"unknown");
assert.equal(inventory.home.gear.safeties,"unknown");
assert.equal(inventory.home.db.approxMax,40);
assert.equal(eq.capabilities(inventory.home).pairedDumbbellWeights.length,0);
assert.deepEqual([...eq.barLoads(inventory.home)],Array.from({length:54},(_,i)=>45+i*5));

const gym = inventory.clubhouse;
gym.bar.weight=35;
gym.plates.items=[[10,3],[2.5,1],[1.13,2]];
assert.deepEqual([...eq.barLoads(gym)],[35,37.26,55,57.26]);
assert.deepEqual([...eq.barLoads(gym,37.26)],[35,37.26]);
assert.equal(eq.barLoads(gym,34).length,0);
gym.db.items=[[10,1],[20,2]];
gym.kb.items=[[15,1],[35,3]];
gym.machines.legPress={status:"available",increment:10};
gym.machines.latPulldown.status="unavailable";
gym.machines.seatedRow.status="available";
assert.equal(eq.capabilities(gym).anchoredBands,false);
gym.gear.anchor="available";
assert.equal(eq.capabilities(gym).anchoredBands,true);
gym.gear.bands="unavailable";
assert.equal(eq.capabilities(gym).anchoredBands,false);
gym.gear.rack=gym.gear.safeties="available";
assert.equal(eq.capabilities(gym).rackSafeties,true);
assert.deepEqual([...eq.capabilities(gym).pairedDumbbellWeights],[20]);

const make = data=>JSON.stringify({app:"MarcusFit",exportedAt:"today",schemaVersion:1,data});
const raw = JSON.stringify(inventory,null,2);
const equipmentBackup = make({[eq.key]:raw,"day-2026-10-01":"{}","third-party":"discard me"});
const parsed = ctx.p8ValidateBackup(equipmentBackup);
const summary = ctx.p8492SummarizeBackup(equipmentBackup);
assert.equal(summary.hasEquipment,true);
assert.equal(summary.unknownKeyCount,1);
assert(ctx.p8492FormatSummaryLines(summary).includes("Gym equipment: included"));
assert.equal(ctx.p8492SummarizeBackup(make({[eq.key]:"{"})).warnings.length,1);

storage["third-party"]="keep me";
storage["day-2026-09-01"]="{}";
ctx.p8ExecuteRestore(parsed);
assert.equal(storage[eq.key],raw);
assert.equal(ctx.p8BuildBackup().data[eq.key],raw);
assert.equal(storage["day-2026-09-01"],undefined);
assert.equal(storage["third-party"],"keep me");
assert.equal(eq.read().clubhouse.machines.legPress.increment,10);
assert.equal(eq.read().home.machines.legPress.status,"unknown");

const confirmed={version:1,home:{},clubhouse:{legPress:{increment:10,loads:[50,60,70],sameMachineHistory:true}}};
const confirmedRaw=JSON.stringify(confirmed,null,2);
ctx.p8ExecuteRestore(ctx.p8ValidateBackup(make({[eq.key]:raw,[eq.settingsKey]:confirmedRaw})));
assert.deepEqual([...eq.read().clubhouse.machines.legPress.loads],[50,60,70]);
assert.equal(eq.read().clubhouse.machines.legPress.sameMachineHistory,true);
assert.equal(ctx.p8BuildBackup().data[eq.key],raw);
assert.equal(ctx.p8BuildBackup().data[eq.settingsKey],confirmedRaw);
const mismatched=JSON.parse(raw);
mismatched.clubhouse.machines.legPress.increment=5;
storage[eq.key]=JSON.stringify(mismatched);
assert.equal(eq.read().clubhouse.machines.legPress.loads,undefined);
assert.throws(()=>ctx.p8ValidateBackup(make({[eq.key]:raw,[eq.settingsKey]:"{"})));

ctx.p8ExecuteRestore(ctx.p8ValidateBackup(make({[eq.key]:legacy})));
assert.equal(storage[eq.key],legacy);
assert.equal(storage[eq.settingsKey],undefined);
assert.equal(eq.read().version,2);
const oldBackup = make({"day-2026-11-01":"{}"});
assert.equal(ctx.p8492SummarizeBackup(oldBackup).hasEquipment,false);
ctx.p8ExecuteRestore(ctx.p8ValidateBackup(oldBackup));
assert.equal(storage[eq.key],undefined);
assert.equal(eq.read().home.bar.status,"unknown");

for(const mutate of [
  g=>{g.bar.weight=0;},
  g=>{g.gear.rack="unknown";},
  g=>{g.gear.rack="unavailable";},
  g=>{g.gear.bench="unknown";},
  g=>{g.gear.anchor=true;},
  g=>{g.db.items=[[10,2],[10,1]];},
  g=>{g.kb.items=[[10,1.5]];},
  g=>{g.db.status="unknown";},
  g=>{g.machines.legPress.status="unavailable";},
  g=>{g.machines.legPress.increment=-5;}
]){
  const copy = JSON.parse(raw);
  mutate(copy.clubhouse);
  assert.throws(()=>eq.capabilities(copy.clubhouse));
  assert.throws(()=>ctx.p8ValidateBackup(make({[eq.key]:JSON.stringify(copy)})));
}
for(const invalid of [null,{}, "{", '{"version":3}']){
  assert.throws(()=>ctx.p8ValidateBackup(make({[eq.key]:invalid})));
}
console.log("Equipment inventory and replacement restore: PASS");
