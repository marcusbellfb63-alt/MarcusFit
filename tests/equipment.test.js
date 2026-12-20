const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync("assets/js/state/04-runtime-state-profile-preferences.js","utf8");
const backup = fs.readFileSync("assets/js/system/16-backup-restore-debug.js","utf8");
const localStorage = {getItem(k){return this[k]??null;}};
const ctx = vm.createContext({localStorage});
vm.runInContext(source.slice(source.indexOf("const mfEquipment =")) + "\nthis.eq=mfEquipment;",ctx);
vm.runInContext(backup.slice(backup.indexOf("function p8IsMarcusFitKey"),backup.indexOf("function p8GetMarcusFitKeys"))+
  backup.slice(backup.indexOf("function p8ValidateBackup"),backup.indexOf("// Migration framework")),ctx);
const eq = ctx.eq, inventory = eq.read();
assert.equal(localStorage[eq.key],undefined);
assert.equal(inventory.home.anchor,false);
assert.equal(inventory.home.rack,false);
assert.equal(inventory.home.dbPairs,false);
assert.equal(eq.barLoads(inventory.clubhouse).length,0);
assert.deepEqual([...eq.barLoads(inventory.home)],Array.from({length:54},(_,i)=>45+i*5));
assert.deepEqual([...eq.barLoads({bar:35,plates:[[10,3],[2.5,1]]})],[35,55]);
const restore = data=>ctx.p8ValidateBackup(JSON.stringify({app:"MarcusFit",exportedAt:"today",data}));
restore({});
assert(ctx.p8IsMarcusFitKey(eq.key));
inventory.clubhouse.bar=35;
localStorage[eq.key]=JSON.stringify(inventory);
assert.equal(restore({[eq.key]:localStorage[eq.key]}).data[eq.key],localStorage[eq.key]);
assert.equal(eq.read().clubhouse.bar,35);
assert.equal(eq.read().home.bar,45);
for(const bad of [null,"{",inventory,'{}',JSON.stringify({...inventory,version:2}),
  ...[{bar:-1},{anchor:"true"},{plates:[[5,2],[5,1]]},{plates:[[10,1.5]]}].map(change=>
    JSON.stringify({...inventory,home:{...inventory.home,...change}}))]){
  assert.throws(()=>restore({[eq.key]:bad}));
}
