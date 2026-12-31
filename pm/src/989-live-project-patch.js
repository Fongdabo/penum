/* ---------- 4.99.151 รับงานสด: a patch to one project's งวดงาน and contract figures, nothing else ----------
   User (2026-12-31, KCE SM Exposure, contract PCC-ENE-2569-001 R1: "เพิ่มแผนเบิกงวดลงใน PM ให้หน่อย", "มูลค่ายึดจากสัญญา"):
   the project in this PM may hold costs, claims and site records the sender does not have, so a whole-project send would wipe
   them. A send whose project data is {ppatch:1} changes only that project, and only this: extra.ppatch[<project id>] =
   {inst:[{no, desc, pct, date?, task?, rp?, rx?}], info:{cv, cvAuto, ret, retMode, adv, billMode, contractNo, vat, wht, credit, start, finish}, tasks?, tpct?}.
   A งวด with the same number keeps its id, so claims already made for it stay attached; a claim whose งวด is gone is unlinked
   (kept, as ACT.instFromQ does). Other info keys are ignored. */
const LPP_INFO=['cv','cvAuto','ret','retMode','adv','billMode','contractNo','vat','wht','credit','start','finish'];
function livePPatch(id,X){const p=DB.projects&&DB.projects[id];if(!p||!X||typeof X!=='object')return false;let did=0;
  if(X.info&&typeof X.info==='object'){p.info=p.info||{};for(const k of LPP_INFO)if(k in X.info){p.info[k]=JSON.parse(JSON.stringify(X.info[k]));did++}}
  if(Array.isArray(X.inst)){const old=p.inst||[],used=new Set();
    p.inst=X.inst.filter(x=>x&&typeof x==='object').map(x=>{const o=old.find(y=>!used.has(y)&&String(y.no)===String(x.no));if(o)used.add(o);
      const it={id:o?o.id:uid(),no:String(x.no??''),desc:String(x.desc??''),pct:n(x.pct),task:x.task!==undefined?String(x.task):(o&&o.task)||'',date:x.date!==undefined?String(x.date):(o&&o.date)||''};
      for(const k of ['rp','rx','wp'])if(x[k]!==undefined&&x[k]!==null&&x[k]!=='')it[k]=n(x[k]);return it});
    const gone=new Set(old.filter(y=>!used.has(y)).map(y=>y.id));(p.bills||[]).forEach(b=>{if(b.inst&&gone.has(b.inst))b.inst=''});
    // the schedule was set on purpose: do not let the split-quote rebuild (989-inst-from-quote) replace it
    p.info=p.info||{};p.info.iqAuto=1;did++}
  /* 4.99.152 (user, 2026-12-31: "อันนี้คือเปอร์เซ็นต์ที่เราทำงานจริง", % per item of the contract plan): X.tasks replaces the
     project's แผนงาน with [{name, lv, start, dur, pct, w, bs?, bf?}], with no links between rows, so the Gantt, weights and the
     actual % (sched().act) are the sender's; X.tpct = {<task id or exact name>: %} only sets % done. The list it replaces is kept
     in p.tasksPrev ({at, tasks, hist}) so nothing is lost; the daily actual % (p.hist) belonged to the old list, so it starts again. */
  if(Array.isArray(X.tasks)&&X.tasks.length){const old=p.tasks||[];if(old.length)p.tasksPrev={at:today(),tasks:JSON.parse(JSON.stringify(old)),hist:p.hist||{}};p.hist={};
    p.tasks=X.tasks.filter(t=>t&&typeof t==='object'&&String(t.name||'').trim()).map(t=>{const o={id:uid(),name:String(t.name),dur:Math.max(0,Math.round(n(t.dur))),pct:Math.min(100,Math.max(0,n(t.pct))),g:'',lv:Math.max(0,Math.round(n(t.lv))),dep:[]};
      if(okD(t.start))o.start=t.start;if(n(t.w)>0)o.w=n(t.w);if(okD(t.bs))o.bs=t.bs;if(okD(t.bf))o.bf=t.bf;return o});
    const ids=new Set(p.tasks.map(t=>t.id));(p.inst||[]).forEach(x=>{if(x.task&&!ids.has(x.task))x.task=''});did++}
  if(X.tpct&&typeof X.tpct==='object')for(const [k,v] of Object.entries(X.tpct)){const t=(p.tasks||[]).find(t=>t.id===k)||(p.tasks||[]).find(t=>String(t.name).trim()===String(k).trim());
    if(t){t.pct=Math.min(100,Math.max(0,n(v)));did++}}
  // a patch does not pass through HOOK, so today's actual % for the S-Curve is written here
  if(did&&(X.tasks||X.tpct)&&(p.tasks||[]).length){const P0=P;try{P=p;p.hist=p.hist||{};p.hist[today()]=Math.round(sched().act()*10)/10}catch(e){}finally{P=P0}}
  if(!did)return false;if(P&&P.id===id)P=p;save(true);render();return true}
