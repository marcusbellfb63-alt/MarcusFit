const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = name => fs.readFileSync(path.join(__dirname,"..",name),"utf8");
const storage = {};
const exercises = {};
let writes = 0;
Object.defineProperties(storage,{
  getItem:{value:key=>storage[key]??null},
  setItem:{value(){writes++;throw Error("A recommendation wrote storage");}}
});
const context = vm.createContext({
  localStorage:storage,console,P:{home:[],partial:[]},
  getF(id,key,fallback){return exercises[id]?.[key]??fallback;},
  getResolvedDays(){return [{_dayIdx:0,exercises:Object.values(exercises)}];},
  getResolvedProgram(){return {home:[{exercises:Object.values(exercises)}]};},
  getLifecycle(){return {customExercises:{}};},
  genExport(){},p9489GetRecentExerciseSignals(){},p9489AnalyzeExerciseRotation(){},p945RenderDiag(){},
  dKey:date=>"day-"+date.toISOString().slice(0,10)
});
context.window=context;
const state = read("assets/js/state/04-runtime-state-profile-preferences.js");
const base = read("assets/js/features/09-progression-base.js");
vm.runInContext(state.slice(state.indexOf("const mfEquipment ="))+"\nthis.equipment=mfEquipment;",context);
vm.runInContext(base.slice(0,base.indexOf("// Get progression status string")),context);
vm.runInContext(read("assets/js/features/10-workout-logging.js")+"\nthis.starts=mfStartingWeights;",context);
vm.runInContext(read("assets/js/features/18-progression-corrections.js"),context);

const inventory = context.equipment.read();
const {home,clubhouse} = inventory;
home.db={status:"available",items:[[15,2],[20,2],[22.5,2],[25,1],[30,2]],approxMax:50};
clubhouse.db={status:"available",items:[[12.5,2],[15,2],[25,2]],approxMax:60};
function useInventory(){
  const base=JSON.parse(JSON.stringify(inventory));
  const settings={version:1,home:{},clubhouse:{}};
  for(const location of ["home","clubhouse"]){
    for(const [id,machine] of Object.entries(base[location].machines)){
      if(machine.loads){
        const {status,...entry}=machine;
        settings[location][id]=entry;
        base[location].machines[id]={status,increment:entry.increment};
      }
    }
  }
  storage[context.equipment.key]=JSON.stringify(base);
  storage[context.equipment.settingsKey]=JSON.stringify(settings);
}
function exercise(id,name,load,reps="8–12",rir="2",sets=3){return exercises[id]={id,name,load,reps,rir,sets};}
function date(day){return "2026-12-"+String(day).padStart(2,"0");}
function save(day,ex,entry,gym="home",mode="full",dayIdx=0){
  const key="day-"+(typeof day==="number"?date(day):day)+"-wo";
  storage[key]=JSON.stringify({gym,dayIdx,liftingDetail:mode,exercises:{[ex.id]:entry}});
}
function rows(wt,reps,rir="2",count=3){return {sets:Array.from({length:count},()=>({wt,reps:String(reps),rir}))};}
function summary(load,reps,rirFloor="2",setCount=3){return {sets:[],summary:{version:1,load,repsFloor:String(reps),rirFloor,setCount}};}
function start(ex,gym="home",day=20){return context.starts.forWorkout(gym,"day-"+date(day))(ex);}
useInventory();

const raise=exercise("home-d0-e4","DB Lateral Raise","15–40 lb");
assert.equal(start(raise).value,"15 lb each","Sparse history uses the prescribed floor and an exact pair");
assert.equal(start(raise).confidence,"Low");
save(10,raise,rows("20 lb",11));
save(13,raise,rows("20 lb",12));
save(20,raise,rows("30 lb",12));
save(21,raise,rows("30 lb",12));
assert.equal(start(raise).value,"22.5 lb each","Advance to the confirmed pair inside the progression step");
assert.match(context.starts.markup(start(raise)),/Suggested start · 22\.5 lb each[\s\S]*Logged performance[\s\S]*20 lb/);

save(14,raise,summary("20 lb",10),"home","simple",4);
assert.equal(start(raise).value,"20 lb each","A more recent Per-Lift entry on another day with the same ID takes priority");
assert.equal(start(raise).prior.entry.evidenceMode,"simple");
save(15,raise,summary("20 lb",12,""),"home","simple");
assert.equal(start(raise).value,"20 lb each","Missing RIR blocks advancement");
assert.match(start(raise).reason,/RIR was missing/);
const reviewNext=context.starts.reviewNext([raise.name+": Try 25 lb."],{gym:"home",dayIdx:0,exercises:{[raise.id]:{}}},"day-"+date(15));
assert.match(reviewNext[0],/20 lb each/);
assert.doesNotMatch(reviewNext[0],/25 lb/);
save(16,raise,summary("20 lb",12),"home","simple");
assert.equal(start(raise).value,"22.5 lb each","A qualifying summary can advance using prior detailed evidence");
save(17,raise,rows("20 lb",8));
assert.equal(start(raise).value,"15 lb each","Performance decline is recognized across logging modes");
save(18,raise,rows("20 lb",10));
assert.equal(start(raise).confidence,"High");
raise.reps="12–15";
assert.equal(start(raise).value,"15 lb each","The current rep range can require an easier load");
raise.reps="8–12";

const clubhouseRaise=exercise("partial-d0-e3","DB Lateral Raise","15–40 lb");
assert.equal(start(clubhouseRaise,"partial").value,"15 lb each","Portable equivalent variant respects the destination’s pair inventory");
assert.equal(start(clubhouseRaise,"partial").confidence,"Low");
assert.match(start(clubhouseRaise,"partial").reason,/Comparable exercise at Home/);
save(12,clubhouseRaise,rows("25 lb",10),"partial");
assert.equal(start(clubhouseRaise,"partial").value,"25 lb each","Direct local history wins over the newer portable variant");
save(19,clubhouseRaise,rows("30 lb",12),"unrecognized");
assert.equal(start(clubhouseRaise,"partial").prior.location,"clubhouse");

const row=exercise("home-d3-e1","DB Single-Arm Row","15–40 lb","10–12 each");
save(9,row,rows("25 lb/side",10));
assert.equal(start(row).value,"25 lb per side","A unilateral movement can use a single dumbbell");
const pair=exercise("pair","DB Romanian Deadlift","25–40 lb");
save(8,pair,rows("25 lb",10));
assert.equal(start(pair).value,"22.5 lb each","A single confirmed dumbbell cannot satisfy a pair");
save(7,pair,rows("30 lb",10),"partial");
home.db.items=[];
useInventory();
assert.equal(start(pair).value,undefined,"Approximate maximums establish no exact loads");

const assisted=exercise("assist","Assisted Pull-Up","60–100 lb assistance");
clubhouse.machines.assistedPullupDip={status:"available",increment:10};
save(10,assisted,rows("90 lb assistance",12),"partial");
useInventory();
assert.equal(start(assisted,"partial").value,undefined,"A machine increment does not establish selector settings");
clubhouse.machines.assistedPullupDip.loads=[60,70,80,90,100];
useInventory();
assert.match(start(assisted,"partial").reason,/same machine/);
clubhouse.machines.assistedPullupDip.sameMachineHistory=true;
useInventory();
assert.equal(start(assisted,"partial").value,"90 lb assistance","A 10 lb step at 90 lb assistance exceeds the bound");
save(11,assisted,rows("100 lb assistance",12),"partial");
assert.equal(start(assisted,"partial").value,"90 lb assistance","Progression decreases assistance one confirmed setting");
save(12,assisted,summary("90 lb assistance",7),"partial","simple");
assert.equal(start(assisted,"partial").value,"100 lb assistance","Below-range reps call for more assistance");
home.machines.assistedPullupDip={status:"available",increment:10,loads:[80,90,100],sameMachineHistory:true};
useInventory();
assert.equal(start(assisted).value,undefined,"Another gym’s assistance numbers cannot seed this machine");
const legPress=exercise("leg-press","Leg Press","60–100 lb");
clubhouse.machines.legPress={status:"available",increment:10,loads:[60,70,80,90,100],sameMachineHistory:true};
useInventory();
assert.equal(start(legPress,"partial").value,undefined,"An unrelated machine cannot seed this machine");
save(11,legPress,rows("75 lb",12),"partial");
assert.equal(start(legPress,"partial").value,undefined,"A recorded but unconfirmed machine setting is not selectable");

const pushup=exercise("pushup","Push-Up","Bodyweight");
assert.equal(start(pushup).value,"Bodyweight");
assert.equal(start(exercise("walk","Walk","HR 120–140","25 min","—",1)),null);
const bar=exercise("bar","Barbell Deadlift","45–150 lb");
home.bar={status:"available",weight:45};
home.plates={status:"available",items:[[5,3],[10,1]]};
useInventory();
save(10,bar,rows("65 lb barbell",10));
assert.equal(start(bar).value,"55 lb total","Only balanced pairs count toward the total");
assert.equal(start(exercise("squat","Barbell Back Squat","45–150 lb")).value,undefined,"An unconfirmed rack and safeties block a squat load");
const kb=exercise("kb","Kettlebell Goblet Squat","15–50 lb");
home.kb={status:"available",items:[[15,1],[25,1]],approxMax:40};
useInventory();
assert.equal(start(kb).value,"15 lb");
assert.equal(start(exercise("ambiguous","EZ Bar or DB Curl","15–50 lb")).value,undefined);
const stale=exercise("stale","DB Single-Arm Row","Choose a dumbbell");
home.db.items=[[15,2],[20,2],[22.5,2]];
useInventory();
save("2026-05-10",stale,rows("20 lb",12));
assert.equal(start(stale).value,undefined);
const legacy=exercise("legacy","DB Single-Arm Row","Choose a dumbbell");
save(8,legacy,rows("20 lb",12),null);
assert.equal(start(legacy).value,undefined);

const saved = storage[context.equipment.settingsKey];
assert.deepEqual(JSON.parse(JSON.stringify(context.equipment.parseSettings(saved))),JSON.parse(saved));
const invalid = JSON.parse(saved);
invalid.clubhouse.legPress.loads=[80,80];
assert.throws(()=>context.equipment.parseSettings(JSON.stringify(invalid)));
delete invalid.clubhouse.legPress.loads;
assert.throws(()=>context.equipment.parseSettings(JSON.stringify(invalid)));
storage[context.equipment.key]="{";
assert.equal(start(bar).value,undefined,"Corrupt inventory withholds numeric starts");
assert.equal(writes,0);
console.log("Equipment-aware weight recommendations: PASS");
