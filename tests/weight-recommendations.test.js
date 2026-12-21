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
function save(day,ex,entry,gym="home",mode="full",dayIdx=0,snapshot=true){
  const key="day-"+(typeof day==="number"?date(day):day)+"-wo";
  const workout={gym,dayIdx:0,liftingDetail:mode,exercises:{[ex.id]:entry}};
  if(snapshot)context.starts.captureIdentity(workout,{});
  workout.dayIdx=dayIdx;
  storage[key]=JSON.stringify(workout);
  return storage[key];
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

// A defensible mixed-load baseline requires repeated successful later sets at the easier load.
const mixed=exercise("mixed","DB Lateral Raise","15–40 lb");
const set=(wt,reps,rir="2")=>({wt,reps:String(reps),rir});
save(2,mixed,{sets:[set("30 lb each",7,"0"),set("20 lb each",10),set("20 lb each",9)]});
assert.equal(start(mixed).value,"20 lb each");
assert.equal(start(mixed).confidence,"Low");
assert.match(start(mixed).reason,/Repeated easier sets/);
for(const sets of [
  [set("30 lb each",10),set("22.5 lb each",9),set("20 lb each",9)],
  [set("30 lb each",10),set("20 lb each",9),set("30 lb each",8)],
  [set("30 lb each",10),set("20 lb each",9),set("20 lb each",7)],
  [set("30 lb each",10),set("20 lb each",9),set("20 lb each",9,"0")],
  [set("30 lb each",10),set("20 lb each",9),set("20 lb each",9,"")],
  [set("30 lb each",10),set("20 lb each",9),set("20 lb each",9),set("","")],
  [set("30 lb each",10),set("20 lb each",9),set("20 lb each","")],
  [set("30 lb each",10),set("20 lb each",9)]
]){
  save(3,mixed,{sets});
  assert.equal(start(mixed).value,undefined,"The unresolved latest working sets take priority over the earlier valid baseline");
  assert.match(context.starts.markup(start(mixed)),/Logged performance/);
}
save(3,mixed,rows("20 lb each",12,"2",1));
assert.equal(start(mixed).value,undefined);

// Snapshot agreement uses location, the resolved movement name, equipment and load convention.
const changed=exercise("changed","DB Floor Press","15–40 lb");
const changedRaw=save(4,changed,rows("20 lb each",10));
save(5,changed,rows("20 lb each",10));
assert.equal(start(changed).confidence,"High");
changed.name="DB Crush Press";
assert.equal(start(changed).value,undefined);
assert.match(start(changed).reason,/exercise or setup could not be verified/);
changed.name="Kettlebell Floor Press";
assert.equal(start(changed).value,undefined);
const oldWorkout=JSON.parse(changedRaw),resave={gym:"home",dayIdx:0,exercises:{[changed.id]:rows("20 lb each",10)}};
context.starts.captureIdentity(resave,oldWorkout);
assert.deepEqual(resave.exercises[changed.id].loadIdentity,oldWorkout.exercises[changed.id].loadIdentity);
const edited={gym:"home",dayIdx:0,exercises:{[changed.id]:rows("15 lb",9)}};
context.starts.captureIdentity(edited,oldWorkout);
assert.equal(edited.exercises[changed.id].loadIdentity.name,"DB Floor Press");
assert.equal(edited.exercises[changed.id].loadIdentity.ambiguous,true);
assert.equal(oldWorkout.exercises[changed.id].loadIdentity.ambiguous,undefined);
oldWorkout.exercises[changed.id].note="Existing note";
context.p950IsTrackingEnabled=(module)=>module!=="modules.sessionNotes";
const dormant=context.p85PreserveDormantWorkoutFields({exercises:{}},oldWorkout,date(4));
assert.equal(dormant.exercises[changed.id].loadIdentity,oldWorkout.exercises[changed.id].loadIdentity);
delete context.p950IsTrackingEnabled;
const noSnapshot={gym:"home",dayIdx:0,exercises:{[changed.id]:rows("20 lb",10)}};
context.starts.captureIdentity({gym:"home",dayIdx:0,exercises:{[changed.id]:rows("20 lb",10)}},noSnapshot);
assert.equal(noSnapshot.exercises[changed.id].loadIdentity,undefined);
const sameName=exercise("same-name","Goblet Squat","15–50 lb DB");
save(3,sameName,rows("20 lb",10));
sameName.load="15–50 lb KB";
assert.equal(start(sameName).value,undefined,"Changing equipment alone invalidates the snapshot match");
const legacyTarget=exercise("old-builtin","DB Lateral Raise","15–40 lb");
context.P.home=[{exercises:[{...legacyTarget}]}];
save(4,legacyTarget,rows("20 lb each",12),"home","full",0,false);
save(5,legacyTarget,rows("20 lb each",12),"home","full",0,false);
assert.equal(start(legacyTarget).value,"20 lb each");
assert.equal(start(legacyTarget).confidence,"Low");
legacyTarget.name="DB Front Raise";
assert.equal(start(legacyTarget).value,undefined,"A legacy ID does not establish a changed movement");
const legacyCustom=exercise("old-custom","DB Lateral Raise","15–40 lb");
save(6,legacyCustom,rows("20 lb each",12),"home","full",0,false);
assert.equal(start(legacyCustom).value,undefined,"Legacy custom identity is unknown without a snapshot");

// Each display convention can be manually logged and reused without changing its meaning.
home.db.items=[[15,2],[20,2],[22.5,2],[25,1]];
useInventory();
const roundTrips=[
  [exercise("round-each","DB Lateral Raise","20–25 lb"),"home","20 lb each","20 lb total","each"],
  [exercise("round-side","DB Single-Arm Row","20–25 lb","8–12 each"),"home","20 lb per side","20 lb each","side"],
  [exercise("round-total","Barbell Deadlift","55–100 lb"),"home","55 lb total","55 lb per side","total"],
  [exercise("round-assist","Assisted Pull-Up","60–100 lb assistance"),"partial","90 lb assistance","90 lb assistance per side",""]
];
function saveFromForm(day,ex,gym,mode,load){
  const fields={wt:load,reps:"10",rir:"2",summaryLoad:load,summarySetCount:"3",summaryReps:"10",summaryRir:"2"};
  context.logGym=gym;
  context.document={
    getElementById(id){return id==="woExerciseLog"?{dataset:{liftingDetail:mode}}:id==="woDaySelect"?{value:"0"}:null;},
    querySelector(selector){
      const field=selector.match(/\[data-field="([^"]+)"\]/)?.[1];
      return selector.includes(`[data-exid="${ex.id}"]`)&&Object.hasOwn(fields,field)?{value:fields[field]}:null;
    }
  };
  const workout=context.collectWoData();
  context.starts.captureIdentity(workout,{});
  storage["day-"+date(day)+"-wo"]=JSON.stringify(workout);
}
for(const [ex,gym,expected,wrong,convention] of roundTrips){
  if(gym==="partial")save(6,ex,rows("90 lb assistance",10),gym);
  const display=start(ex,gym).value;
  assert.equal(display,expected);
  const parsed=context.p1080ExactLoad(display,context.p959GetExerciseMetricProfile(ex.id,ex));
  assert(parsed.safe);
  assert.equal(parsed.convention,convention);
  saveFromForm(8,ex,gym,"full",display);
  assert.equal(start(ex,gym).value,display);
  saveFromForm(9,ex,gym,"simple",display);
  assert.equal(start(ex,gym).value,display);
  save(10,ex,summary(wrong,10),gym,"simple");
  assert.equal(start(ex,gym).value,undefined);
}
const kg=exercise("kg","DB Lateral Raise","8–14 kg");
save(7,kg,summary("20 lb each",10),"home","simple");
assert.equal(start(kg).value,"20 lb each","An explicit lb suggestion round-trips under a kg prescription");

// A confirmed cable station cannot stand in for any dedicated machine, even within one gym.
for(const machine of ["cable","latPulldown","seatedRow","chestPress"]){
  clubhouse.machines[machine]={status:"available",increment:5,loads:machine==="cable"?[15,20,25]:[50,55,60],sameMachineHistory:true};
}
useInventory();
for(const name of ["Seated Cable Row","Lat Pulldown (Cable)","Seated Row","Chest Press","Leg Curl"]){
  const ex=exercise("ambiguous-"+name,name,"15–75 lb");
  save(6,ex,rows("20 lb",10),"partial");
  assert.equal(start(ex,"partial").value,undefined,name);
}
const cable=exercise("cable-name","Lat Pulldown (Cable Station)","15–75 lb");
save(6,cable,rows("20 lb",10),"partial");
assert.equal(start(cable,"partial").value,"20 lb");
cable.name="Lat Pulldown (Dedicated Machine)";
assert.equal(start(cable,"partial").value,undefined,"Renaming a cable lift cannot make its load dedicated-machine evidence");
const dedicated=exercise("dedicated","Seated Row (Machine)","15–75 lb");
save(6,dedicated,rows("55 lb",10),"partial");
assert.equal(start(dedicated,"partial").value,"55 lb");

const guarded=exercise("guarded","DB Lateral Raise","15–25 lb");
guarded.blurb="Start at 95 lb and push to failure.";
save(5,guarded,rows("20 lb each",12));
const guardedStart=context.starts.forWorkout("home","day-"+date(20));
assert.equal(guardedStart(guarded,"safer_hold").value,"20 lb each");
assert.match(guardedStart(guarded,"safer_hold").reason,/more in reserve/);
assert.equal(guardedStart(guarded,"target_reset").value,"20 lb each");
assert.match(guardedStart(guarded,"target_reset").reason,/load reset/);
const capped=exercise("capped","DB Floor Press","15–25 lb");
capped.blurb="Use 50 lb dumbbells and do three hard sets.";
save(2,capped,rows("50 lb each",11));
save(5,capped,rows("20 lb each",12));
save(7,guarded,rows("20 lb each",8,"0"));
const blocks=[];
context.getEffectiveDayMeta=()=>({});
context.renderWoRecs=()=>{};
context.logGym="home";
context.tDate=new Date(date(20)+"T12:00:00Z");
context.document={
  getElementById(id){return id==="woExerciseLog"?{appendChild:block=>blocks.push(block)}:id==="woDaySelect"?{value:"0"}:id==="woDayNoteOut"?{}:null;},
  createElement(){return {querySelectorAll:()=>[],querySelector:()=>null};},
  querySelectorAll:()=>blocks
};
context.renderWoExercises();
const holdHtml=blocks.find(block=>block.innerHTML.includes('data-exid="guarded"')).innerHTML;
assert.match(holdHtml,/RIR\*[\s\S]*Stop with more reps in reserve/);
assert.doesNotMatch(holdHtml,/95 lb|push to failure|@ 15–25 lb/);
const resetHtml=blocks.find(block=>block.innerHTML.includes('data-exid="capped"')).innerHTML;
assert.match(resetHtml,/Programmed load reset/);
assert.doesNotMatch(resetHtml,/Use 50 lb dumbbells|@ 15–25 lb/);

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
