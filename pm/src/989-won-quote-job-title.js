/* ---------- 4.99.132 a job's งาน follows the title of the quotation it was won from (user, LOPIA: the claim letter's งาน said
   "จำนวน 26 ตู้" while QT-003 says 17 ตู้: "ปรับออโต้เลยได้ไหม") ----------
   A job made from a won quote takes the quote's งาน (Q.title) once (4.99.4/4.99.5). The quote was edited later, and the job kept
   the old words, so every letter, the claim set and the PP sheet printed the old งาน. As cvSyncAll does for the contract value:
   p.jobQ keeps the quote's title as the job last took it. When the quote's title changes and the job still reads that title,
   the job takes the new one. A job whose งาน someone typed differently is left alone, except a job never synced before that
   differs from the quote only in its numbers (the LOPIA case). Each change goes in the job's history (ประวัติแก้ตัวเลขยอดขาย). */
const wjNorm=s=>String(s||'').normalize('NFC').replace(/\s+/g,' ').trim();
const wjShape=s=>wjNorm(s).replace(/[\d.,]+/g,'#').toLowerCase();
function wjSyncAll(){let ch=0;Object.values(DB.projects||{}).forEach(p=>{if(!p||typeof pjInStep!=='function'||!pjInStep(p))return;
  const Q=(CO().quotes||[]).find(q=>q.pj===p.id&&q.status==='won');if(!Q)return;const t=wjNorm(Q.title),j=wjNorm(p.job);
  if(!t||!j||!p.proj)return; // a job without its own งาน (the name is the project only) keeps its name
  if(j===t){if(p.jobQ!==t){p.jobQ=t;ch=1}return}
  const same=p.jobQ==null?wjShape(j)===wjShape(t):j===wjNorm(p.jobQ);
  if(!same){if(p.jobQ==null){p.jobQ=t;ch=1}return}
  if(typeof sfLogAdd==='function')sfLogAdd('p:'+p.id,'งาน (ตาม '+Q.no+')',p.job,t,'อัตโนมัติ');
  pjSetNames(p,p.proj,t);p.jobQ=t;ch=1});return ch}
{const r=render;render=function(){try{if(DB&&wjSyncAll())save()}catch(e){}return r.apply(this,arguments)}}
