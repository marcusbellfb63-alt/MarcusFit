
function mfWorkoutSetLoadKeyboardMode(input,button,useText){
  if(!input||!button)return false;input.setAttribute("inputmode",useText?"text":"decimal");button.textContent=useText?"123":"ABC";button.setAttribute("aria-pressed",useText?"true":"false");button.setAttribute("aria-label",useText?"Use number keypad for this load":"Use text keyboard for this load");if(typeof input.focus==="function")input.focus();return true;
}

function mfWorkoutEvidenceMode(workout){return workout&&workout.liftingDetail==="simple"?"simple":"full";}
function mfWorkoutResolveLiftingDetail(explicitWorkout){
  try{const raw=localStorage.getItem(dKey(tDate)+"-wo");if(raw!==null){try{return mfWorkoutEvidenceMode(JSON.parse(raw));}catch(e){return "full";}}}catch(e){}
  if(explicitWorkout&&typeof explicitWorkout==="object")return mfWorkoutEvidenceMode(explicitWorkout);
  const date=typeof p950LocalDateKey==="function"?p950LocalDateKey(tDate):tDate;
  try{const snapshot=typeof p950GetTrackingSnapshotForDate==="function"?p950GetTrackingSnapshotForDate(date):null;return snapshot&&snapshot.liftingDetail==="simple"?"simple":"full";}catch(e){return "full";}
}
function mfWorkoutEscapeAttr(value){return String(value==null?"":value).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}

function mfWorkoutReadActiveCalories(report){
  const input=document.getElementById("mfWorkoutActiveCalories");if(!input)return {ok:true,value:null};
  const raw=String(input.value||"").trim();input.setCustomValidity("");
  if(raw==="")return {ok:true,value:null};
  const value=Number(raw),ok=/^\d+$/.test(raw)&&Number.isFinite(value)&&Number.isInteger(value)&&value>=0&&value<=5000;
  if(!ok){input.setCustomValidity("Enter a whole-number watch estimate from 0 to 5000.");if(report&&typeof input.reportValidity==="function")input.reportValidity();return {ok:false,value:null};}
  return {ok:true,value:value};
}

function renderWoExercises(){
  const dayIdx=document.getElementById("woDaySelect").value;
  const noteEl=document.getElementById("woDayNoteOut"),logEl=document.getElementById("woExerciseLog");
  const liftingDetail=typeof mfWorkoutResolveLiftingDetail==="function"?mfWorkoutResolveLiftingDetail(arguments[0]):"full";if(!logEl.dataset)logEl.dataset={};logEl.dataset.liftingDetail=liftingDetail;
  // v9.4.4 Bug 4: always clear exercise log DOM before building new state
  logEl.innerHTML="";
  if(dayIdx===""){noteEl.textContent="";logEl.innerHTML='<div class="no-workout-msg">Select the day you trained above to log your sets.</div>';const energy=document.getElementById("mfWorkoutActiveCalories");if(energy)energy.value="";renderWoRecs();return;}
  const dayIdxInt = parseInt(dayIdx);

  // 9.4.8.2: resolve day from getResolvedDays (handles base + virtual)
  const resolvedDays = getResolvedDays(logGym);
  const day = resolvedDays.find(d => d._dayIdx === dayIdxInt) || null;

  if(!day){
    noteEl.textContent="";
    logEl.innerHTML='<div class="no-workout-msg">Day not found.</div>';
    renderWoRecs();
    return;
  }

  const eday=getEffectiveDayMeta(logGym,dayIdxInt,day);
  noteEl.textContent=eday.note||"";

  // 9.4.8.2: Virtual day with no exercises — show safe empty state
  if(day._isVirtual && (!day.exercises || day.exercises.length === 0)){
    logEl.innerHTML='<div class="no-workout-msg">No exercises added to this virtual day yet.</div>';
    renderWoRecs();
    return;
  }

  // v9.4.4 Bug 4: only load saved data for the exact selected date; never bleed across dates
  const saved=getTodayWoData();
  const startingWeights=typeof mfStartingWeights==="object"?mfStartingWeights.forWorkout(logGym,dKey(tDate)):null;
  const energy=document.getElementById("mfWorkoutActiveCalories");if(energy)energy.value=saved.activeCalories==null?"":String(saved.activeCalories);
  day.exercises.forEach(ex=>{
    const nm=getF(ex.id,"name",ex.name),ld=getF(ex.id,"load",ex.load||""),ri=getF(ex.id,"rir",ex.rir||""),repTarget=getF(ex.id,"reps",ex.reps||""),valueInputMode=/\b(?:min(?:ute)?s?|sec(?:ond)?s?)\b/i.test(String(repTarget))?"decimal":"numeric",st=parseInt(getF(ex.id,"sets",ex.sets||"3"))||3;
    const block=document.createElement("div");block.className="wo-ex-block";
    // v9.4.4 Bug 4: only use savedEx if it actually came from today's exact key (getTodayWoData handles this)
    const savedEx=(saved.exercises&&saved.exercises[ex.id])||{sets:[]};
    // v9.4.4: compute progression status once per exercise so prefill can align with badge
    const p942last = p5GetLastEntry(ex.id);
    const p942status = p942last&&typeof p1111BuildEvidenceSuggestion==="function"?
      p1111BuildEvidenceSuggestion(ex.id,p942last,repTarget,ri,{dateKey:p942last.dateKey,subjectStored:true,source:"render"}).status:
      p9GetProgressionStatus(ex.id,p942last&&p942last.validSets.length?p942last.validSets:null,repTarget,ri);
    const start=startingWeights&&startingWeights(ex,p942status);
    // Label helpers: RIR* marks a safer-hold floor
    const wtColLabel = typeof p959GetExerciseMetricProfile==="function"&&p959GetExerciseMetricProfile(ex.id,ex).lowerIsBetter?"Assist":"Weight";
    const safety=start?.safety||p942status;
    const isSaferHold = safety === "safer_hold" || safety === "safer-hold";
    const rirColLabel = isSaferHold ? "RIR*" : "RIR";
    const saferHoldNote = start||isSaferHold ? `<div class="p9-safer-hold-note"${isSaferHold?"":" hidden"}>*RIR floor raised. Stop with more reps in reserve.</div>` : "";
    const loadPlaceholder=mfWorkoutEscapeAttr(start?wtColLabel:ld);
    let setRowsHTML="";
    if(liftingDetail==="simple"){
      const summary=savedEx&&savedEx.summary&&savedEx.summary.version===1?savedEx.summary:{},rirValue=String(summary.rirFloor||"");
      const rirOptsS=["","0","1","1\u20132","2","2\u20133","3","3+","\u2014"].map(v=>`<option value="${v}"${rirValue===v?" selected":""}>${v===""?"Select":v==="\u2014"?"N/A":"RIR "+v}</option>`).join("");
      setRowsHTML=`<div class="wo-simple-summary" role="group" aria-label="Per-Lift summary for ${mfWorkoutEscapeAttr(nm)}"><div class="wo-simple-fields"><label><span>Sets</span><input class="wo-summary-sets" type="text" inputmode="numeric" aria-label="Completed work sets" placeholder="${st}" value="${mfWorkoutEscapeAttr(summary.setCount||"")}" data-exid="${ex.id}" data-field="summarySetCount"></label><label><span>Reps</span><input class="wo-summary-reps" type="text" inputmode="${valueInputMode}" aria-label="Lowest reps completed on any counted work set" placeholder="lowest" value="${mfWorkoutEscapeAttr(summary.repsFloor||"")}" data-exid="${ex.id}" data-field="summaryReps"></label><label><span>${wtColLabel}</span><div class="wo-set-load-entry"><input class="wo-summary-load wo-set-wt" type="text" inputmode="decimal" aria-label="Common working resistance" placeholder="${loadPlaceholder}" value="${mfWorkoutEscapeAttr(summary.load||"")}" data-exid="${ex.id}" data-field="summaryLoad"><button type="button" class="wo-load-keyboard-toggle" aria-label="Use text keyboard for this load" aria-pressed="false">ABC</button></div></label><label><span class="wo-rir-label">${rirColLabel}</span><select class="wo-summary-rir" aria-label="Hardest lowest RIR" data-exid="${ex.id}" data-field="summaryRir">${rirOptsS}</select></label></div><div class="wo-simple-help">Reps = lowest-rep work set · RIR = hardest (lowest) work set.</div></div>`;
    }else{
      setRowsHTML=`<div class="wo-set-labels"><span class="wo-set-label wt">${wtColLabel}</span><span class="wo-set-label rp">Reps</span><span class="wo-set-label ri wo-rir-label">${rirColLabel}</span></div><div class="wo-set-rows">`;
      for(let s=0;s<st;s++){
        // v9.4.4: use aligned prefill; savedEx only has data when today's key has been saved
        const pf = p9ComputePrefill(ex.id, s, savedEx.sets, p942status, getF(ex.id,"reps",ex.reps||""), ri);
        const rirOptsS=["0","1","1\u20132","2","2\u20133","3","3+","\u2014"].map(v=>`<option value="${v}"${pf.rir===v?" selected":""}>${v==="\u2014"?"N/A":"RIR "+v}</option>`).join("");
        setRowsHTML+=`<div class="wo-set-row"><div class="wo-set-num"><span class="wo-set-num-n">S${s+1}</span></div><div class="wo-set-load-entry"><input class="wo-set-wt" type="text" inputmode="decimal" placeholder="${loadPlaceholder}" value="${mfWorkoutEscapeAttr(pf.wt)}" data-exid="${ex.id}" data-set="${s}" data-field="wt"><button type="button" class="wo-load-keyboard-toggle" aria-label="Use text keyboard for this load" aria-pressed="false">ABC</button></div><input class="wo-set-reps" type="text" inputmode="${valueInputMode}" placeholder="reps" value="${pf.reps}" data-exid="${ex.id}" data-set="${s}" data-field="reps"><select class="wo-set-rir" data-exid="${ex.id}" data-set="${s}" data-field="rir">${rirOptsS}</select></div>`;
      }
      setRowsHTML+='</div>';
    }
    const p5Html = start?mfStartingWeights.markup(start):p5Block(ex.id,repTarget,ri);
    const bl=getF(ex.id,"blurb",ex.blurb||"");
    // Keep resistance and effort cues from competing with the starting load or safety guidance.
    const hasLoadCue=/\b(?:loads?|weights?|heavier|heaviest|lighter|lightest|dumbbells?|dbs?|kettlebells?)\b|\d\s*(?:lbs?\b|kg\b|\/\s*side)/i.test(bl);
    const blurbHtml=bl&&safety!=="target_reset"&&!isSaferHold&&!(start&&hasLoadCue)?`<div class="wo-ex-coach">Coach: ${bl}</div>`:"";
    const programLoad=start?"":" @ "+ld;
    block.innerHTML=`<div class="wo-ex-name">${nm}</div><div class="wo-ex-target">Program target <span>${st} sets × ${repTarget}${programLoad}</span> · <span class="wo-rir-label">${rirColLabel}</span> ${ri}</div>${blurbHtml}${p5Html}${setRowsHTML}${saferHoldNote}<input class="wo-note-input" type="text" placeholder="Notes for this exercise..." value="${(savedEx.note||"").replace(/"/g,'&quot;')}" data-exid="${ex.id}" data-field="exnote">`;
    block.querySelectorAll(".wo-load-keyboard-toggle").forEach(function(button){button.addEventListener("click",function(){const input=button.parentElement&&button.parentElement.querySelector(".wo-set-wt");mfWorkoutSetLoadKeyboardMode(input,button,input&&input.getAttribute("inputmode")!=="text");});});
    logEl.appendChild(block);
  });
  renderWoRecs();
  if(typeof p950ApplyTrackingPreferencesToUi==="function")p950ApplyTrackingPreferencesToUi(p950LocalDateKey(tDate));
}

function getTodayWoData(){try{return JSON.parse(localStorage.getItem(dKey(tDate)+"-wo")||"{}")}catch{return{}}}

function collectWoData(recordDate){
  const trackingDate=recordDate||(typeof tDate!=="undefined"?(typeof p950LocalDateKey==="function"?p950LocalDateKey(tDate):tDate):undefined);
  const dayIdx=document.getElementById("woDaySelect").value;
  if(dayIdx==="")return null;
  const dayIdxInt = parseInt(dayIdx);
  // 9.4.8.2: resolve day from getResolvedDays (handles base + virtual)
  const resolvedDays = getResolvedDays(logGym);
  const day = resolvedDays.find(d => d._dayIdx === dayIdxInt) || null;
  if(!day) return null;
  const exData={},logEl=document.getElementById("woExerciseLog"),liftingDetail=logEl&&logEl.dataset&&logEl.dataset.liftingDetail==="simple"?"simple":"full";
  (day.exercises||[]).forEach(ex=>{
    if(liftingDetail==="simple"){
      const setCountEl=document.querySelector(`input[data-exid="${ex.id}"][data-field="summarySetCount"]`),repsEl=document.querySelector(`input[data-exid="${ex.id}"][data-field="summaryReps"]`),loadEl=document.querySelector(`input[data-exid="${ex.id}"][data-field="summaryLoad"]`),rirEl=document.querySelector(`select[data-exid="${ex.id}"][data-field="summaryRir"]`),noteEl=document.querySelector(`input[data-exid="${ex.id}"][data-field="exnote"]`),notesEnabled=typeof p950IsTrackingEnabled!=="function"||p950IsTrackingEnabled("modules.sessionNotes",trackingDate);
      const setCountRaw=String(setCountEl&&setCountEl.value||"").trim(),repsFloor=String(repsEl&&repsEl.value||"").trim(),load=String(loadEl&&loadEl.value||"").trim(),rirFloor=String(rirEl&&rirEl.value||"").trim(),touched=!!(setCountRaw||repsFloor||load||rirFloor),note=noteEl?noteEl.value:"";
      if(touched||(notesEnabled&&note)){const entry={sets:[]};if(touched)entry.summary={version:1,setCount:/^\d+$/.test(setCountRaw)?parseInt(setCountRaw,10):0,repsFloor:repsFloor,load:load,rirFloor:rirFloor};if(notesEnabled)entry.note=note;exData[ex.id]=entry;}
      return;
    }
    const st=parseInt(getF(ex.id,"sets",ex.sets||"3"))||3;const sets=[];
    for(let s=0;s<st;s++){
      const wt=document.querySelector(`input[data-exid="${ex.id}"][data-set="${s}"][data-field="wt"]`);
      const reps=document.querySelector(`input[data-exid="${ex.id}"][data-set="${s}"][data-field="reps"]`);
      const rir=document.querySelector(`select[data-exid="${ex.id}"][data-set="${s}"][data-field="rir"]`);
      sets.push({wt:wt?wt.value:"",reps:reps?reps.value:"",rir:rir?rir.value:""});
    }
    const noteEl=document.querySelector(`input[data-exid="${ex.id}"][data-field="exnote"]`),notesEnabled=typeof p950IsTrackingEnabled!=="function"||p950IsTrackingEnabled("modules.sessionNotes",trackingDate);
    if(sets.some(s=>s.wt||s.reps)||(notesEnabled&&noteEl&&noteEl.value)){exData[ex.id]={sets};if(notesEnabled)exData[ex.id].note=noteEl?noteEl.value:"";}
  });
  const workout={gym:logGym,dayIdx,dayName:day.name,exercises:exData};if(liftingDetail==="simple")workout.liftingDetail="simple";const energyEnabled=typeof p950IsTrackingEnabled!=="function"||p950IsTrackingEnabled("modules.activeCalories",trackingDate),energy=typeof mfWorkoutReadActiveCalories==="function"?mfWorkoutReadActiveCalories(false):{ok:true,value:null};if(energyEnabled&&energy.ok&&energy.value!==null)workout.activeCalories=energy.value;return workout;
}

function p85PreserveDormantWorkoutFields(next,prior,recordDate){
  if(!next||!prior||typeof prior!=="object")return next;
  const trackingDate=recordDate||(typeof tDate!=="undefined"?(typeof p950LocalDateKey==="function"?p950LocalDateKey(tDate):tDate):undefined);
  if(typeof p950IsTrackingEnabled==="function"&&!p950IsTrackingEnabled("modules.activeCalories",trackingDate)&&Object.prototype.hasOwnProperty.call(prior,"activeCalories"))next.activeCalories=prior.activeCalories;
  if(typeof p950IsTrackingEnabled==="function"&&!p950IsTrackingEnabled("modules.sessionNotes",trackingDate)){
    Object.keys(prior.exercises||{}).forEach(function(id){
      const old=prior.exercises[id];
      if(!old||!Object.hasOwn(old,"note"))return;
      if(!next.exercises[id]){
        next.exercises[id]={sets:Array.isArray(old.sets)?old.sets:[]};
        if(prior.liftingDetail==="simple"&&old.summary)next.exercises[id].summary=JSON.parse(JSON.stringify(old.summary));
        if(Object.hasOwn(old,"loadIdentity"))next.exercises[id].loadIdentity=old.loadIdentity;
      }
      next.exercises[id].note=old.note;
    });
  }
  return next;
}

function updateTrackerDate(){document.getElementById("trackerDateLabel").textContent=tDate.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});p85CheckFutureDate();loadDay();p949HideReview();}
function shiftDay(d){tDate.setDate(tDate.getDate()+d);updateTrackerDate();}
function dKey(d){return"day-"+d.toISOString().slice(0,10);}

// ── PHASE 8.5: FUTURE DATE HELPERS ───────────────────────────────────────────
function p85DaysFromToday(d){
  const today=new Date();today.setHours(0,0,0,0);
  const cmp=new Date(d);cmp.setHours(0,0,0,0);
  return Math.round((cmp-today)/(1000*60*60*24));
}

function p85CheckFutureDate(){
  const warn=document.getElementById("futureDateWarning");
  if(!warn)return;
  const diff=p85DaysFromToday(tDate);
  if(diff>7){
    warn.style.display="block";
    console.log("[MarcusFit] Future date warning triggered: "+diff+" days ahead");
  } else {
    warn.style.display="none";
  }
}
// ── END PHASE 8.5 FUTURE DATE HELPERS ────────────────────────────────────────

// ── PHASE 9.4.9: WORKOUT REVIEW AFTER SAVE ───────────────────────────────────
// Deterministic, local-only review of the workout that was just saved.
// Reuses existing history/progression helpers (p9GetExerciseHistory,
// p9GetProgressionStatus, p9GetTopActualLoad, p5ParseRir, getF, getResolvedDays).
// No new localStorage keys — this is generated fresh from woData + existing logs
// every time and is not persisted.

// History for one exercise, excluding the entry that was just saved for tDate.
// p9GetExerciseHistory() already excludes literal "today" (dKey(new Date())),
// which covers the common case. This wrapper also excludes dKey(tDate) so
// back-dated/future-dated logs never get compared against themselves.
function p949GetPriorHistory(exId){
  const excludeKey = dKey(tDate);
  return p9GetExerciseHistory(exId).filter(h => h.dateKey !== excludeKey);
}

// Build a review object from the woData just saved (see collectWoData()).
// Returns null if there's nothing to review (no day selected).
function p949BuildWorkoutReview(woData){
  if(!woData || !woData.exercises) return null;

  const dayIdxInt = parseInt(woData.dayIdx);
  const resolvedDays = getResolvedDays(woData.gym);
  const day = resolvedDays.find(d => d._dayIdx === dayIdxInt) || null;

  const gymLabel = woData.gym === "home" ? "Home" : woData.gym === "partial" ? "Partial" : (woData.gym || "");
  const dayName = woData.dayName || (day && (day.name || day.day)) || "Workout";

  const loggedIds = Object.keys(woData.exercises);
  let exercisesLogged = 0, setsLogged = 0;
  loggedIds.forEach(id => {
    const entry = woData.exercises[id] || {};
    const validRows = (entry.sets || []).filter(s => (s.wt && String(s.wt).trim()) || (s.reps && String(s.reps).trim()));
    if(validRows.length){ exercisesLogged++; setsLogged += validRows.length; }
  });

  if(exercisesLogged === 0){
    return { insufficient:true, gymLabel, dayName, exercisesLogged:0, setsLogged:0, wins:[], watch:[], next:[], coachNote:null };
  }

  const wins = [], watch = [], next = [];
  let anyHistory = false;
  const plannedExercises = (day && day.exercises) ? day.exercises : [];

  plannedExercises.forEach(ex => {
    let nm;
    try{ nm = getF(ex.id,"name",ex.name); }catch{ nm = ex.name || "Exercise"; }
    if(!nm) nm = "Exercise";

    const logged = woData.exercises[ex.id];
    const loggedRows = logged ? (logged.sets || []).filter(s => (s.wt && String(s.wt).trim()) || (s.reps && String(s.reps).trim())) : [];

    if(!loggedRows.length){
      watch.push(`Missed exercise: ${nm} was planned but not logged.`);
      return;
    }

    const validSets = loggedRows.filter(s => !isNaN(parseInt(s.reps)) && parseInt(s.reps) > 0);
    if(!validSets.length) return; // no numeric rep data (e.g. cardio/duration) — skip deeper analysis, still counted as logged

    let targetReps, targetRir;
    try{
      targetReps = getF(ex.id,"reps",ex.reps||"");
      targetRir  = getF(ex.id,"rir",ex.rir||"");
    }catch{ targetReps = ex.reps||""; targetRir = ex.rir||""; }

    let status = "build_reps";
    try{ status = p9GetProgressionStatus(ex.id, validSets, targetReps, targetRir) || "build_reps"; }catch{}

    let priorHist = [];
    try{ priorHist = p949GetPriorHistory(ex.id); }catch{}
    const prior = priorHist.length ? priorHist[0] : null;
    if(prior) anyHistory = true;

    let currTop = null, priorTop = null;
    try{ currTop = p9GetTopActualLoad(validSets); }catch{}
    try{ priorTop = prior ? p9GetTopActualLoad(prior.validSets) : null; }catch{}

    const currRirs = validSets.map(s => { try{ return p5ParseRir(s.rir||""); }catch{ return null; } }).filter(n => n !== null);
    const minCurrRir = currRirs.length ? Math.min(...currRirs) : null;
    let targetRirMid = null;
    try{ targetRirMid = p5ParseRir(targetRir); }catch{}

    let flaggedWin = false, flaggedWatch = false;

    // Wins: higher load, or same load with more total reps, than the previous comparable session
    if(currTop && priorTop && currTop.numeric > priorTop.numeric){
      wins.push(`${nm}: ${currTop.raw} beats previous top of ${priorTop.raw} — nice jump.`);
      flaggedWin = true;
    } else if(currTop && priorTop && currTop.numeric === priorTop.numeric && prior){
      const currTotalReps = validSets.reduce((a,s) => a + (parseInt(s.reps)||0), 0);
      const priorTotalReps = (prior.validSets||[]).reduce((a,s) => a + (parseInt(s.reps)||0), 0);
      if(currTotalReps > priorTotalReps){
        wins.push(`${nm}: matched load with more total reps than last time — building capacity.`);
        flaggedWin = true;
      }
    }
    if(!flaggedWin && (status === "progress_load" || status === "top_range_hold") && (minCurrRir === null || targetRirMid === null || minCurrRir >= targetRirMid)){
      wins.push(status === "progress_load"
        ? `${nm}: hit target with room to spare — ready to progress.`
        : `${nm}: reached top of rep range with room — progress candidate.`);
      flaggedWin = true;
    }

    // Watch list: tight RIR, failure, or hold/reset statuses
    if(minCurrRir !== null && targetRirMid !== null && minCurrRir < targetRirMid - 0.5){
      watch.push(`${nm}: RIR ran tighter than target — form/fatigue check next session.`);
      flaggedWatch = true;
    }
    if(!flaggedWatch && currRirs.length && currRirs.some(r => r <= 0)){
      watch.push(`${nm}: hit failure/near-failure RIR — keep an eye on recovery.`);
      flaggedWatch = true;
    }
    if(!flaggedWatch && (status === "safer_hold" || status === "target_reset")){
      watch.push(status === "target_reset"
        ? `${nm}: target reset — programmed load is below recent best, rebuild clean reps.`
        : `${nm}: RIR was tight last time — hold load until reps-in-reserve improves.`);
      flaggedWatch = true;
    }

    // Next-time guidance, keyed off progression status
    if(status === "progress_load") next.push(`${nm}: clear to bump load next session.`);
    else if(status === "build_reps") next.push(`${nm}: hold load, build reps toward top of range.`);
    else if(status === "safer_hold") next.push(`${nm}: hold load, prioritize RIR before adding weight.`);
    else if(status === "target_reset") next.push(`${nm}: reset to programmed target and rebuild clean reps.`);
    else if(status === "top_range_hold") next.push(`${nm}: confirm clean form and RIR before calling it progress.`);
    else if(status === "capped_hold") next.push(`${nm}: at load ceiling — hold clean, or ask AI Sync for a swap if it's been stale a while.`);
  });

  // Bodybuilding/physique coach note, day-type aware where possible
  let coachNote = "Solid session overall. Don't overreact to one off day if sleep or energy was low.";
  if(day){
    try{
      const dayType = (typeof p9489ClassifyDayType === "function") ? p9489ClassifyDayType(day) : "other";
      const NOTES = {
        push: "Good push-day bias. Keep lateral delt and upper chest work clean before chasing load.",
        pull: "Lat width is the priority on pull days — control the stretch before adding weight.",
        shoulders: "Shoulder-focused day — lateral delt volume is intentional here, not redundant.",
        pump_taper: "Pump/taper day — control and stimulus matter more than load here.",
        lower: "Legs are maintenance during the current phase — steady effort is enough.",
        core: "Core work — control and tension over speed or load.",
        arms: "Arms day — long-head triceps emphasis is the priority for growth.",
        cardio: "Cardio session — no load-progression logic applies here."
      };
      coachNote = NOTES[dayType] || coachNote;
    }catch{}
  }

  return {
    insufficient:false,
    noHistoryYet: !anyHistory,
    gymLabel, dayName, exercisesLogged, setsLogged,
    wins, watch, next, coachNote
  };
}

// Render the review object into the review card and show it.
function p949RenderReview(review,woData){
  const card = document.getElementById("p949ReviewCard");
  const body = document.getElementById("p949ReviewBody");
  if(!card || !body) return;
  if(!review){ card.style.display = "none"; return; }
  const next=woData?mfStartingWeights.reviewNext(review.next,woData,dKey(tDate)):review.next;

  let html = `<div class="p949-section"><div class="p949-line summary-line">${review.gymLabel} · ${review.dayName}</div>`;
  if(!review.insufficient){
    html += `<div class="p949-line summary-line">${review.exercisesLogged} exercise${review.exercisesLogged===1?"":"s"} · ${review.setsLogged} set${review.setsLogged===1?"":"s"} logged</div>`;
  }
  html += `</div>`;

  if(review.insufficient){
    html += `<div class="p949-section"><div class="p949-empty-note">Workout saved. More useful comparisons will appear after another logged session.</div></div>`;
    body.innerHTML = html;
    card.style.display = "block";
    return;
  }

  if(review.wins.length){
    html += `<div class="p949-section"><div class="p949-section-label wins">Wins</div>`;
    review.wins.forEach(w => html += `<div class="p949-line">${w}</div>`);
    html += `</div>`;
  }
  if(review.watch.length){
    html += `<div class="p949-section"><div class="p949-section-label watch">Watch</div>`;
    review.watch.forEach(w => html += `<div class="p949-line">${w}</div>`);
    html += `</div>`;
  }
  if(next.length){
    html += `<div class="p949-section"><div class="p949-section-label next">Next time</div>`;
    next.forEach(n => html += `<div class="p949-line">${n}</div>`);
    html += `</div>`;
  }
  if(!review.wins.length && !review.watch.length && !next.length){
    html += `<div class="p949-section"><div class="p949-empty-note">${review.noHistoryYet ? "First logged session for this day — more useful comparisons will appear after another logged session." : "Logged clean — nothing notable to flag this time."}</div></div>`;
  }
  if(review.coachNote){
    html += `<div class="p949-section"><div class="p949-section-label coach">Coach note</div><div class="p949-line">${review.coachNote}</div></div>`;
  }

  body.innerHTML = html;
  card.style.display = "block";
}

function p949HideReview(){
  const card = document.getElementById("p949ReviewCard");
  if(card) card.style.display = "none";
}

// Console-testable global: mfWorkoutReviewDebug() rebuilds a review from
// whatever is currently in the log form (does not require re-saving).
window.mfWorkoutReviewDebug = function(){
  try{
    const woData = collectWoData();
    const review = p949BuildWorkoutReview(woData);
    console.log("[MarcusFit] mfWorkoutReviewDebug():", review);
    return review;
  }catch(e){
    console.warn("[MarcusFit] mfWorkoutReviewDebug() failed safely:", e && e.message);
    return {error: e && e.message};
  }
};
var mfWorkoutReviewDebug = window.mfWorkoutReviewDebug;
// ── END PHASE 9.4.9 ──────────────────────────────────────────────────────────

function saveDay(){
  // Feature 3: Show inline confirmation for extreme future dates (native confirm() blocked in iOS PWA)
  const futureDiff = p85DaysFromToday(tDate);
  if(futureDiff > 30){
    document.getElementById("futureSaveConfirm").style.display = "block";
    document.getElementById("futureSaveConfirm").scrollIntoView({behavior:"smooth",block:"nearest"});
    return; // halt — wait for user to confirm or cancel
  }
  p85ExecuteSave();
}

function p85ConfirmFutureSave(){
  document.getElementById("futureSaveConfirm").style.display = "none";
  p85ExecuteSave();
}

function p85CancelFutureSave(){
  document.getElementById("futureSaveConfirm").style.display = "none";
}

function p85ExecuteSave(){
  const key=dKey(tDate),rawBefore=localStorage.getItem(key),rawWorkoutBefore=localStorage.getItem(key+"-wo");let before={},workoutBefore={};try{before=rawBefore?JSON.parse(rawBefore):{};}catch(e){}try{workoutBefore=rawWorkoutBefore?JSON.parse(rawWorkoutBefore):{};}catch(e){}
  const recordDate=typeof p950LocalDateKey==="function"?p950LocalDateKey(tDate):tDate,tracking=typeof p950GetTrackingSnapshotForDate==="function"?p950GetTrackingSnapshotForDate(recordDate):null;
  // Save workout data
  if(document.getElementById("woDaySelect").value!==""&&(!tracking||tracking.modules.activeCalories)&&!mfWorkoutReadActiveCalories(true).ok)return;
  const woData=collectWoData(recordDate);
  if(woData&&typeof mfStartingWeights==="object")mfStartingWeights.captureIdentity(woData,workoutBefore);
  if(woData)localStorage.setItem(dKey(tDate)+"-wo",JSON.stringify(p85PreserveDormantWorkoutFields(woData,workoutBefore,recordDate)));

  const data={
    date:tDate.toISOString().slice(0,10),
    workout:toggleStates.wo,
    logGym,
    woDayIdx:document.getElementById("woDaySelect").value
  };
  const fields=[
    ["weight",!tracking||tracking.dailyMetrics.weight,document.getElementById("weightIn").value],
    ["sleep",!tracking||tracking.dailyMetrics.sleep,document.getElementById("sleepIn").value],
    ["protein",!tracking||tracking.dailyMetrics.protein,document.getElementById("proteinIn").value],
    ["water",!tracking||tracking.dailyMetrics.water,document.getElementById("waterIn").value],
    ["bm",!tracking||tracking.dailyMetrics.bowelMovement,toggleStates.bm],
    ["bmNotes",!tracking||tracking.dailyMetrics.bowelMovement,document.getElementById("bmNotes").value],
    ["mood",!tracking||tracking.dailyMetrics.energy,document.getElementById("moodSlider").value],
    ["hunger",!tracking||tracking.dailyMetrics.hunger,document.getElementById("hungerSlider").value],
    ["zep",!tracking||tracking.modules.recurringAdherence,toggleStates.zep],
    ["notes",!tracking||tracking.modules.dailyNotes,document.getElementById("dayNotes").value],
    ["habits",!tracking||tracking.modules.habits,habitState]
  ];
  fields.forEach(function(field){if(field[1])data[field[0]]=field[2];else if(Object.prototype.hasOwnProperty.call(before,field[0]))data[field[0]]=before[field[0]];});

  // Overwrite same-day entry cleanly (no duplicates — keyed by date)
  localStorage.setItem(key,JSON.stringify(data));

  // Clear draft once officially saved
  if(isTodaySelected()) clearDraft();

  const btn=document.getElementById("saveBtn");
  const wasUpdate=todayHasSavedEntry(); // check AFTER saving to confirm
  if(typeof mfSetIconLabel==="function")mfSetIconLabel(btn,wasUpdate?"edit":"check",wasUpdate?"UPDATED!":"SAVED!");else btn.textContent=wasUpdate?"UPDATED!":"SAVED!";
  setTimeout(()=>updateSaveBtn(),1800);
  renderHistory();

  // PHASE 9.4.9: Workout Review After Save — only when a day/workout was actually logged
  try{
    if(woData){
      const review=p949BuildWorkoutReview(woData);
      p949RenderReview(review,woData);
      const card=document.getElementById("p949ReviewCard");
      if(card&&card.style.display!=="none") card.scrollIntoView({behavior:"smooth",block:"nearest"});
    } else {
      p949HideReview();
    }
  }catch(e){
    console.warn("[MarcusFit] 9.4.9: workout review failed safely:",e&&e.message);
    p949HideReview();
  }
}

function loadDay(){
  // For today: check if there's a live draft first (only show banner, don't auto-apply)
  // For past/future dates: load from history directly
  if(isTodaySelected()){
    const draft=getDraft();
    if(draft&&draft.date===todayStr()&&!todayHasSavedEntry()){
      // Don't auto-apply — banner handles this. Just clear fields.
      applyStateToForm({});
      document.getElementById("resumeBanner").classList.add("visible");
      updateSaveBtn();
      return;
    }
  }

  // Load from saved history (past days or today already saved)
  document.getElementById("resumeBanner").classList.remove("visible");
  const raw=localStorage.getItem(dKey(tDate)),d=raw?JSON.parse(raw):{};
  applyStateToForm(d);
  // For past days, also restore workout set data from -wo key
  if(d.woDayIdx!==undefined&&d.woDayIdx!==""){
    const woRaw=localStorage.getItem(dKey(tDate)+"-wo");
    if(woRaw){try{restoreWoDataToForm(JSON.parse(woRaw));}catch{}}
  }
  updateSaveBtn();
  if(typeof p950ApplyTrackingPreferencesToUi==="function")p950ApplyTrackingPreferencesToUi(p950LocalDateKey(tDate));
}

function renderHistory(){
  // Delegate to P7 filter-aware renderer
  p7ApplyFilters();
}

// Starting weights are derived for the active workout, without writing to the log.
const mfStartingWeights=(()=>{
  const machines={
    assistedPullupDip:/\bassisted (?:pull[ -]?up|chin[ -]?up|dip)s?\b/i,
    latPulldown:/\blat pulldown\b/i, seatedRow:/\b(?:machine|seated|seated cable) row\b/i,
    chestPress:/\bchest press\b/i,
    shoulderPress:/\b(?:machine shoulder press|shoulder press machine)\b/i,
    legPress:/\bleg press\b/i, hackSquat:/\bhack squat\b/i, smith:/\bsmith\b/i,
    legCurl:/\bleg curl\b/i, legExtension:/\bleg extension\b/i,
    pecDeck:/\bpec deck\b/i, calfRaise:/\b(?:machine calf raise|calf raise machine)\b/i,
  };
  const related=[
    {name:"DB Lateral Raise",ids:["home-d0-e4","home-d4-e1","partial-d0-e3","partial-d4-e1"]},
    {name:"DB Single-Arm Row",ids:["home-d3-e1","partial-d3-e2"]},
    {name:"DB Romanian Deadlift",ids:["home-d1-e1","partial-d1-e1"]},
    {name:"Incline DB Curl",ids:["home-d5-e3","partial-d4-e6","partial-d5-e3"]}
  ];
  const place={home:"home",partial:"clubhouse",clubhouse:"clubhouse"};
  const label={home:"Home",clubhouse:"Clubhouse"};
  const kgInLb=2.2046226218;
  const tolerance=0.000001;
  const maxHistoryDays=90;
  const recentDays=42;
  const same=(a,b)=>Math.abs(a-b)<tolerance;
  const nameKey=name=>String(name||"").trim().replace(/\s+/g," ").toLowerCase();
  const setupKey=setup=>setup?`${setup.machine||setup.kind}|${setup.paired?"each":setup.side?"side":setup.kind==="bar"?"total":"standard"}`:null;
  const locationFor=gym=>Object.hasOwn(place,gym)?place[gym]:null;

  function equipment(target,profile){
    const {name,load,reps}=target;
    const text=name+" "+load;
    if(/\bor\b|→|\bdrop set\b|\bbands?\b/i.test(text))return null;
    const unilateral=/\bsingle[ -](?:arm|leg)\b|\bone[ -](?:arm|leg)\b|\bunilateral\b/i.test(name);
    const side=unilateral||/\beach\b|(?:\/|per )side/i.test(reps);
    if(profile.type==="bodyweight_reps")return /^(?:bodyweight|bw)$/i.test(load.trim())?{kind:"bodyweight"}:null;
    if(/\bEZ[ -]?bar\b|\battachment\b/i.test(text))return null;
    const usesDb=/\b(?:dbs?|dumbbells?)\b/i.test(text),usesKb=/\b(?:kbs?|kettlebells?)\b/i.test(text),usesBar=/\bbarbell\b/i.test(text);
    const explicitSide=/(?:\/\s*|\bper\s+)side\b/i.test(load),explicitEach=/\beach\b/i.test(load),explicitTotal=/\btotal\b/i.test(load);
    if([usesDb,usesKb,usesBar].filter(Boolean).length>1||
      (usesDb||usesKb)&&/\b(?:cables?|smith|selectorized|machine)\b/i.test(text))return null;
    if(usesDb){
      const paired=!unilateral&&!/\bgoblet\b|\bsuitcase\b|\boverhead (?:db|dumbbell) tricep extension\b/i.test(name);
      if(explicitTotal||explicitEach&&!paired||explicitSide&&!side&&!paired)return null;
      const bench=/\b(?:incline|bench press)\b/i.test(name);
      return {kind:"db",paired,side,bench};
    }
    if(usesKb){
      const paired=/\b(?:pair|double|two kettlebells)\b/i.test(text);
      return explicitTotal||explicitEach&&!paired||explicitSide&&!side&&!paired?null:{kind:"kb",paired,side};
    }
    if(usesBar&&!/\bsmith\b/i.test(text)){
      if(explicitSide||explicitEach||/\b(?:cables?|selectorized|machine)\b/i.test(text))return null;
      return {kind:"bar",rack:/\b(?:squat|bench press)\b/i.test(name),bench:/\bbench press\b/i.test(name)};
    }
    const candidates=Object.keys(machines).filter(key=>machines[key].test(name));
    if(candidates.length>1)return null;
    let machine=candidates[0];
    const cable=/\bcables?\b/i.test(text),station=/\bcable station\b/i.test(text);
    const dedicated=/\b(?:dedicated|selectorized|machine)\b/i.test(text);
    // Some named machine movements are also performed on a shared cable station.
    if(cable){
      if(dedicated||(machine&&!station))return null;
      machine="cable";
    }else if(["latPulldown","seatedRow","chestPress","legCurl","legExtension"].includes(machine)&&!dedicated){
      return null;
    }
    if(machine&&(explicitEach||explicitTotal||explicitSide&&!unilateral))return null;
    return machine?{kind:"machine",machine,side}:null;
  }

  function matchesLoad(load,profile,setup){
    if(!load.safe)return false;
    const normalized=p959NormalizeLoggedLoad(load.raw,profile);
    if(normalized.assistance!==profile.lowerIsBetter||normalized.equipment==="barbell"&&setup.kind!=="bar"||
      normalized.equipment==="dumbbell"&&setup.kind!=="db")return false;
    // A paired movement can describe its one implement on either side using either label.
    return !(load.convention==="side"&&!setup.side&&!setup.paired||load.convention==="each"&&!setup.paired||
      load.convention==="total"&&setup.kind!=="bar"||profile.lowerIsBetter&&load.convention);
  }

  function prescription(ex){
    return {name:getF(ex.id,"name",ex.name),load:getF(ex.id,"load",ex.load||""),
      reps:getF(ex.id,"reps",ex.reps||""),rir:getF(ex.id,"rir",ex.rir||""),sets:p959GetRequiredSets(ex.id,ex)};
  }

  function captureIdentity(workout,previous){
    const day=getResolvedDays(workout.gym).find(item=>item._dayIdx===Number(workout.dayIdx));
    if(!day)return;
    for(const ex of day.exercises){
      const entry=p1080WorkoutExercise(workout,ex.id);
      if(!entry)continue;
      const target=prescription(ex),location=locationFor(workout.gym),profile=p959GetExerciseMetricProfile(ex.id,ex);
      const setup=setupKey(equipment(target,profile));
      const prior=p1080WorkoutExercise(previous,ex.id);
      if(prior){
        if(Object.hasOwn(prior,"loadIdentity")){
          const previousIdentity=prior.loadIdentity;
          const changed=JSON.stringify([prior.sets,prior.summary])!==JSON.stringify([entry.sets,entry.summary]);
          const sameSetup=previousIdentity&&nameKey(previousIdentity.name)===nameKey(target.name)&&
            previousIdentity.setup===setup&&previousIdentity.location===location&&previousIdentity.unit===profile.unit;
          entry.loadIdentity=previousIdentity?.version===1&&changed&&!sameSetup?{...previousIdentity,ambiguous:true}:previousIdentity;
        }
        continue;
      }
      const performed=workout.liftingDetail==="simple"?entry.summary?.setCount>0&&Number(entry.summary.repsFloor)>0:
        entry.sets.some(set=>Number(set.reps)>0);
      if(!performed)continue;
      entry.loadIdentity={version:1,name:String(target.name||""),setup,unit:profile.unit,location};
    }
  }

  function selectable(gym,setup,limit){
    if(!gym)return [];
    if(setup.bench&&gym.gear.bench!=="available")return [];
    if(setup.kind==="machine"){
      const machine=gym.machines[setup.machine];
      return machine.status==="available"?(machine.loads||[]):[];
    }
    if(setup.kind==="bar")return setup.rack&&!mfEquipment.capabilities(gym).rackSafeties?[]:mfEquipment.barLoads(gym,limit);
    const gear=gym[setup.kind];
    return gear.status==="available"?gear.items.filter(([,count])=>count>=(setup.paired?2:1)).map(([lb])=>lb):[];
  }

  function readEvidence(entry,profile,setup,target,reps,identity){
    const parseLoad=raw=>{
      const loggedProfile={...profile,unit:identity?.unit||profile.unit};
      const load=p1080ExactLoad(raw,loggedProfile);
      if(!matchesLoad(load,loggedProfile,setup)||load.numeric<=0)return null;
      if(!identity&&!/\b(?:lb|lbs|kg)\b/i.test(load.suffix))return null;
      if(load.unit===profile.unit)return load;
      if(setup.kind==="machine")return null;
      const numeric=load.numeric*(load.unit==="kg"?kgInLb:1/kgInLb);
      return {...load,numeric,unit:profile.unit};
    };
    const parseReps=value=>/^\d+$/.test(String(value??"").trim())?Number(value):0;
    const cleanRir=value=>/^(?:[0-5](?:\+|\s*[-–]\s*[0-5])?)$/.test(String(value??"").trim())?String(value).trim():"";
    const simple=entry.evidenceMode==="simple";
    const touched=set=>String(set?.wt??"").trim()||String(set?.reps??"").trim();
    const source=simple?(entry.summary?[{wt:entry.summary.load,reps:entry.summary.repsFloor,rir:entry.summary.rirFloor}]:[]):
      entry.allSets.slice(0,entry.allSets.findLastIndex(touched)+1);
    if(!source.length)return null;
    const sets=source.map(set=>({load:parseLoad(set?.wt),reps:parseReps(set?.reps),rir:cleanRir(set?.rir)}));
    if(sets.some(set=>!set.load||!set.reps))return {blocked:"Incomplete sets or unclear load notation. Choose a starting load."};
    const count=simple?entry.summary.setCount:sets.length;
    const expected=Math.max(target.sets,simple?0:entry.allSets.length);
    if(count<Math.min(2,target.sets))return {blocked:"Too few completed working sets to establish a starting load."};
    const last=sets.at(-1).load;
    const uniform=sets.every(set=>same(set.load.numeric,last.numeric));
    const targetRir=p5ParseRir(target.rir);
    let working=sets;
    if(!uniform){
      const direction=profile.lowerIsBetter?-1:1;
      const drops=sets.every((set,index)=>index===0||direction*(set.load.numeric-sets[index-1].load.numeric)<=tolerance);
      const lastChange=sets.findLastIndex(set=>!same(set.load.numeric,last.numeric));
      working=sets.slice(lastChange+1);
      const sustained=working.length>=2&&working.every(set=>set.reps>=reps.lo&&set.rir&&p5ParseRir(set.rir)>=Math.max(1,targetRir??1)-.5);
      if(count<expected||!drops||!sustained)return {blocked:"Mixed loads or fatigue leave no repeatable working load."};
    }
    const rirs=working.map(set=>p5ParseRir(set.rir));
    const complete=uniform&&count>=expected;
    const canonical=Number(last.numeric.toFixed(6))+" "+last.unit;
    const evaluationEntry=simple?{...entry,summary:{...entry.summary,load:canonical,rirFloor:working[0].rir}}:
      {...entry,validSets:working.map(set=>({wt:canonical,reps:String(set.reps),rir:set.rir}))};
    return {evaluationEntry,load:last,complete,uniform,rirKnown:rirs.every(Number.isFinite),
      rirFloor:Math.min(...rirs.filter(Number.isFinite)),repsFloor:Math.min(...working.map(set=>set.reps))};
  }

  function history(ex,target,profile,setup,location,dateKey,reps){
    const group=setup.kind!=="machine"&&related.find(item=>item.ids.includes(ex.id)&&item.name===target.name);
    const variants=group?group.ids.filter(id=>id!==ex.id&&getF(id,"name",group.name)===group.name):[];
    const dateMs=Date.parse(dateKey.slice(4));
    const identityKey=setupKey(setup);
    return [ex.id,...variants].flatMap(id=>p1080GetExerciseHistory(id,{includeToday:true,includeIncomplete:true,includeIdentity:true,allContexts:true,beforeDateKey:dateKey}).flatMap(entry=>{
      const age=(dateMs-Date.parse(entry.dateKey.slice(4)))/86400000;
      const sourcePlace=locationFor(entry.gym);
      if(!sourcePlace||!(age>0&&age<=maxHistoryDays)||setup.kind==="machine"&&sourcePlace!==location)return [];
      const snapshot=entry.loadIdentity;
      const verified=snapshot?.version===1&&!snapshot.ambiguous&&snapshot.location===sourcePlace&&["lb","kg"].includes(snapshot.unit)&&
        nameKey(snapshot.name)===nameKey(target.name)&&snapshot.setup===identityKey;
      const original=(P[entry.gym]||[]).flatMap(day=>day.exercises||[]).find(item=>item.id===id);
      const legacy=snapshot===undefined;
      const knownLegacy=legacy&&original&&nameKey(original.name)===nameKey(target.name)&&
        setupKey(equipment(original,profile))===identityKey;
      const evidence=readEvidence(entry,profile,setup,target,reps,verified?snapshot:null);
      if(!evidence)return [];
      const direct=id===ex.id&&sourcePlace===location;
      const recent=age<=recentDays;
      const compatible=verified||knownLegacy;
      return [{...evidence,entry,direct:direct&&verified,sameExerciseHere:direct,compatible,verified,recent,location:sourcePlace,
        variant:id!==ex.id,age,rank:(compatible?0:4)+(recent?0:2)+(direct?0:1)}];
    })).sort((a,b)=>a.rank-b.rank||a.age-b.age);
  }

  function format(load,setup,assisted){
    const suffix=assisted?" assistance":setup.paired?" each":setup.side?" per side":setup.kind==="bar"?" total":"";
    return load+" lb"+suffix;
  }

  function recommend(ex,target,gym,location,dateKey,legacyStatus){
    const profile=p959GetExerciseMetricProfile(ex.id,ex);
    if(profile.type==="duration")return null;
    let safety=legacyStatus==="target_reset"?"target_reset":/^(?:safer_hold|safer-hold)$/.test(legacyStatus)?"safer_hold":null;
    const unavailable=(reason,prior)=>({confidence:"Low",reason:safety==="target_reset"?"Programmed load reset. "+reason:reason,prior,safety});
    const setup=equipment(target,profile);
    if(!setup)return unavailable("Confirm the exercise setup and choose a starting load.");
    if(setup.kind==="bodyweight")return {value:"Bodyweight",confidence:"High",reason:"The program calls for bodyweight.",safety};
    if(!location)return unavailable("Gym equipment is unconfirmed.");
    const machine=setup.kind==="machine"&&gym?.machines[setup.machine];
    const assisted=profile.lowerIsBetter;
    if(assisted&&setup.machine!=="assistedPullupDip")return unavailable("Confirm the assistance setup.");
    const reps=/^\s*\d+(?:\s*[-–]\s*\d+)?(?:\s*(?:reps?|each|per side|\/side))?\s*$/i.test(target.reps)?p5ParseRepRange(target.reps):null;
    if(!reps||reps.lo<1||reps.hi<reps.lo)return unavailable("The programmed reps need a comparable target.");
    const records=history(ex,target,profile,setup,location,dateKey,reps);
    const prior=records[0];
    if(setup.kind==="machine"){
      if(profile.unit!=="lb")return unavailable("Confirm the machine settings in the workout’s unit.",prior);
      if(!machine?.loads?.length)return unavailable("Confirm this machine’s selectable settings.",prior);
      if(!machine.sameMachineHistory)return unavailable("Confirm that your logs here used this same machine.",prior);
    }
    const range=/^\s*\d+(?:\.\d+)?(?:\s*[-–]\s*\d+(?:\.\d+)?)?(?:\s|$|\/)/.test(target.load)?p9GetTargetLoadRangeForExercise(ex.id):null;
    if(range&&!matchesLoad(p1080ExactLoad(range.high+range.suffix,profile),profile,setup))return unavailable("Confirm how the programmed load is measured.",prior);
    if(prior&&!prior.compatible)return unavailable("The earlier log’s exercise or setup could not be verified.",prior);
    if(prior?.blocked)return unavailable(prior.blocked,prior);
    const unitScale=profile.unit==="kg"?kgInLb:1;
    const current=prior?.load.numeric*unitScale;
    const ceiling=range&&!assisted?range.high*unitScale:Infinity;
    const floor=range&&assisted?range.low*unitScale:0;
    if(prior&&current>ceiling+tolerance)safety="target_reset";
    const barLimit=Math.min(ceiling,prior?current*1.2:range?range.high*unitScale:0);
    const loads=selectable(gym,setup,barLimit).filter(load=>load>=floor-tolerance&&load<=ceiling+tolerance).sort((a,b)=>a-b);
    if(!loads.length)return unavailable("No confirmed load fits this setup and target.",prior);
    if(!prior){
      if(!range||setup.kind==="machine")return unavailable("Log a baseline for this setup.");
      const value=loads.filter(load=>load<=range.low*unitScale+tolerance).at(-1)??loads[0];
      return {value:format(value,setup,assisted),confidence:"Low",reason:"Estimate from the programmed target and confirmed equipment.",safety};
    }
    if(setup.kind==="machine"&&!machine.loads.some(load=>same(load,current)))return unavailable("The logged setting is outside the confirmed settings.",prior);

    const older=records.filter(item=>item.age>prior.age&&item.direct&&item.recent&&item.complete&&!item.blocked);
    const progression=p1111BuildEvidenceSuggestion(ex.id,prior.evaluationEntry,target.reps,target.rir,
      {dateKey:prior.entry.dateKey,subjectStored:true,comparableHistory:older.map(item=>item.evaluationEntry)});
    const targetRir=p5ParseRir(target.rir);
    const tightRir=targetRir!==null&&prior.rirFloor<targetRir-.5;
    const previousAtLoad=older.find(item=>same(item.load.numeric,prior.load.numeric));
    const fell=previousAtLoad&&prior.repsFloor<previousAtLoad.repsFloor*.8;
    const easier=prior.repsFloor<reps.lo||tightRir||fell||progression.outcome==="reduce_reset";
    if(progression.status==="target_reset")safety="target_reset";
    if(!safety&&(progression.status==="safer_hold"||easier))safety="safer_hold";
    const direction=assisted?-1:1;
    const canProgress=prior.direct&&prior.recent&&prior.complete&&prior.rirKnown&&!safety&&progression.outcome==="progress_load";
    const planned=p1080ExactLoad(progression.suggestedLoad,profile);
    const step=canProgress&&planned.safe?Math.abs(planned.numeric*unitScale-current):0;
    // A confirmed machine increment may differ from the generic progression step.
    const machineStep=machine?.increment;
    const maxHarder=step&&machineStep?Math.min(machineStep,Math.max(5,current*.1)):step;
    const harder=loads.filter(load=>direction*(load-current)>tolerance&&direction*(load-current)<=maxHarder+tolerance);
    const sameOrEasier=loads.filter(load=>direction*(load-current)<=(easier?-tolerance:tolerance));
    const nearest=values=>assisted?values.at(0):values.at(-1);
    const choice=harder.length?(assisted?harder.at(-1):harder[0]):nearest(sameOrEasier);
    if(choice===undefined)return unavailable(easier?"No easier confirmed load fits this setup.":"No confirmed load matches or eases the logged load.",prior);
    const changed=!same(choice,current);
    let reason=changed?(harder.length?"Reached the rep and RIR targets. Next confirmed step.":"Easier confirmed load for this target or setup."):"Repeat the last comparable load.";
    if(safety==="target_reset")reason="Programmed load reset. Start within the current target.";
    else if(safety==="safer_hold")reason=changed?"Use an easier confirmed load and stop with more in reserve.":"Repeat the confirmed load and stop with more in reserve.";
    else if(!prior.uniform)reason=changed?"Repeated easier sets supported a reduced start. Using an available load.":"Repeated easier sets met the rep and RIR targets after a load reduction.";
    else if(!prior.verified)reason="Older log matched the original exercise setup. Conservative estimate.";
    else if(!prior.direct)reason=(prior.variant?"Comparable exercise":"Same exercise")+" at "+label[prior.location]+". Conservative estimate.";
    else if(!prior.recent)reason="Older workout history. Conservative start.";
    else if(!prior.complete)reason="Limited working sets. Conservative start.";
    else if(!prior.rirKnown&&!changed)reason="RIR was missing. Repeat the confirmed load.";
    else if(!changed&&step)reason="The next available step is larger than the progression allows.";
    const confidence=prior.direct&&prior.recent&&prior.complete&&prior.rirKnown&&!safety?
      (!changed&&older.length&&prior.entry.evidenceMode!=="simple"?"High":"Medium"):"Low";
    return {value:format(choice,setup,assisted),confidence,reason,prior,safety};
  }

  function forWorkout(gymKey,dateKey){
    const location=locationFor(gymKey);
    let gym;
    try{gym=mfEquipment.read()[location];}catch{}
    return (ex,safety)=>recommend(ex,prescription(ex),gym,location,dateKey,safety);
  }

  function refresh(){
    const host=document.getElementById("woExerciseLog"),select=document.getElementById("woDaySelect");
    if(!host||!select||select.value==="")return;
    const day=getResolvedDays(logGym).find(item=>item._dayIdx===Number(select.value));
    if(!day)return;
    const start=forWorkout(logGym,dKey(tDate));
    host.querySelectorAll(".wo-ex-block").forEach((block,index)=>{
      const panel=block.querySelector(".wo-start"),ex=day.exercises[index];
      if(panel&&ex){
        const recommendation=start(ex,panel.dataset.safety);
        if(!recommendation)return;
        panel.outerHTML=markup(recommendation);
        const safer=recommendation.safety==="safer_hold",note=block.querySelector(".p9-safer-hold-note");
        if(note)note.hidden=!safer;
        block.querySelectorAll(".wo-rir-label").forEach(item=>{item.textContent=safer?"RIR*":"RIR";});
        if(recommendation.safety)block.querySelector(".wo-ex-coach")?.remove();
      }
    });
  }

  function reviewNext(lines,workout,dateKey){
    if(!lines.length)return lines;
    const day=getResolvedDays(workout.gym).find(item=>item._dayIdx===Number(workout.dayIdx));
    if(!day)return lines;
    const next=new Date(dateKey.slice(4));
    next.setUTCDate(next.getUTCDate()+1);
    const start=forWorkout(workout.gym,dKey(next));
    const logged=day.exercises.filter(ex=>p1080WorkoutExercise(workout,ex.id));
    return lines.map(line=>{
      const ex=logged.find(item=>line.startsWith(getF(item.id,"name",item.name)+":"));
      if(!ex)return line;
      const saved=p1080GetExerciseHistory(ex.id,{includeToday:true,allContexts:true,beforeDateKey:dKey(next)}).find(entry=>entry.dateKey===dateKey);
      const target=prescription(ex);
      const guard=saved&&p1111BuildEvidenceSuggestion(ex.id,saved,target.reps,target.rir,{dateKey,subjectStored:true}).status;
      const result=start(ex,guard);
      if(!result)return line;
      const name=mfWorkoutEscapeAttr(getF(ex.id,"name",ex.name));
      const value=result.value?result.value+" · ":"";
      return name+": "+mfWorkoutEscapeAttr(value+result.confidence+" confidence. "+result.reason);
    });
  }

  function markup(result){
    const escape=mfWorkoutEscapeAttr;
    const headline=result.value?"Suggested start · "+result.value:"Choose starting load";
    const prior=result.prior;
    const date=prior&&new Date(prior.entry.dateKey.slice(4)+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric"});
    const summary=prior?.entry.summary;
    const actual=prior&&(summary?
      `${summary.setCount} sets · ${escape(summary.load||"–")} · ${escape(summary.repsFloor||"–")} lowest reps · RIR ${escape(summary.rirFloor||"unrecorded")}`:
      prior.entry.allSets.filter(set=>set?.wt||set?.reps).map(set=>escape(`${set.wt||"–"} × ${set.reps||"–"}${set.rir?" @ RIR "+set.rir:""}`)).join(" · "));
    const recordedName=prior&&!prior.compatible&&prior.entry.loadIdentity?.name;
    const history=prior?`<details class="wo-start-history"><summary>Logged performance</summary><div>${escape(date)} · ${label[prior.location]} · ${prior.entry.evidenceMode==="simple"?"Per Lift":"Per Set"}${recordedName?" · "+escape(recordedName):""}<br>${actual}</div></details>`:"";
    return `<div class="wo-start" data-safety="${result.safety||""}"><div class="wo-start-title"><strong>${escape(headline)}</strong><span>${result.confidence} confidence</span></div><div>${escape(result.reason)}</div>${history}</div>`;
  }

  return {forWorkout,markup,refresh,reviewNext,captureIdentity};
})();
