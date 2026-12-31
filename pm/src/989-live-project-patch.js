/* ---------- 4.99.151 รับงานสด: a patch to one project's งวดงาน and contract figures, nothing else ----------
   User (2026-12-31, KCE SM Exposure, contract PCC-ENE-2569-001 R1: "เพิ่มแผนเบิกงวดลงใน PM ให้หน่อย", "มูลค่ายึดจากสัญญา"):
   the project in this PM may hold costs, claims and site records the sender does not have, so a whole-project send would wipe
   them. A send whose project data is {ppatch:1} changes only that project, and only this: extra.ppatch[<project id>] =
   {inst:[{no, desc, pct, date?, task?, rp?, rx?}], info:{cv, cvAuto, ret, retMode, adv, billMode, contractNo, vat, wht, credit}}.
   A งวด with the same number keeps its id, so claims already made for it stay attached; a claim whose งวด is gone is unlinked
   (kept, as ACT.instFromQ does). Other info keys are ignored. */
const LPP_INFO=['cv','cvAuto','ret','retMode','adv','billMode','contractNo','vat','wht','credit'];
function livePPatch(id,X){const p=DB.projects&&DB.projects[id];if(!p||!X||typeof X!=='object')return false;let did=0;
  if(X.info&&typeof X.info==='object'){p.info=p.info||{};for(const k of LPP_INFO)if(k in X.info){p.info[k]=JSON.parse(JSON.stringify(X.info[k]));did++}}
  if(Array.isArray(X.inst)){const old=p.inst||[],used=new Set();
    p.inst=X.inst.filter(x=>x&&typeof x==='object').map(x=>{const o=old.find(y=>!used.has(y)&&String(y.no)===String(x.no));if(o)used.add(o);
      const it={id:o?o.id:uid(),no:String(x.no??''),desc:String(x.desc??''),pct:n(x.pct),task:x.task!==undefined?String(x.task):(o&&o.task)||'',date:x.date!==undefined?String(x.date):(o&&o.date)||''};
      for(const k of ['rp','rx','wp'])if(x[k]!==undefined&&x[k]!==null&&x[k]!=='')it[k]=n(x[k]);return it});
    const gone=new Set(old.filter(y=>!used.has(y)).map(y=>y.id));(p.bills||[]).forEach(b=>{if(b.inst&&gone.has(b.inst))b.inst=''});
    // the schedule was set on purpose: do not let the split-quote rebuild (989-inst-from-quote) replace it
    p.info=p.info||{};p.info.iqAuto=1;did++}
  if(!did)return false;if(P&&P.id===id)P=p;save(true);render();return true}
