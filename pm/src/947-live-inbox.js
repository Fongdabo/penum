/* ---------- 4.74 รับงานสด: projects sent into this PM while the customer watches (shared/live.js) ----------
   User (2026-10-26): "อยากให้คุณทำงานใน PM ของผมสดๆ". The admin turns it on (เมนู › รับงานสด…) and gives the code to whoever
   works for them; that person sends with tools/live-send.mjs. A project goes in only after the admin says yes to it once,
   then later sends replace that project by themselves. Other projects, deletions and the company settings are never touched.
   The state is DB.co.live {code, on, ids, no, at}, one per company slot, so a send never lands in another company. */
if(window.penumLive){
  const liveWhy=()=>!pfAdmin()?'รับงานสดได้เฉพาะผู้ดูแลระบบ':(typeof licRO==='function'&&licRO())?'สิทธิ์การใช้งานหมดอายุ รับงานสดไม่ได้':'';
  penumLive.init({app:'pm',
    get:()=>DB&&DB.co?DB.co.live:null,
    set:s=>{if(!DB||!DB.co)return;DB.co.live=s;save(true)},
    list:()=>Object.values(DB.projects||{}).map(p=>({id:p.id,name:p.name})),
    ok:liveWhy,
    // wait while a form is open or someone is typing, so a send never wipes what is on screen
    busy:()=>{const d=$('#dlg'),a=document.activeElement;return !!(d&&d.open)||!!(a&&a.matches&&a.matches('input,textarea,select,[contenteditable]'))},
    apply:(id,data,extra,nm,first)=>{if(!liveWhy()&&data&&data.qpatch&&typeof liveQPatch==='function')return liveQPatch(extra&&extra.qpatch);
      if(!liveWhy()&&data&&data.ppatch&&typeof livePPatch==='function')return livePPatch(id,extra&&extra.ppatch&&extra.ppatch[id]);// 4.99.151 (989-live-project-patch.js)
      if(liveWhy()||!data||!data.info)return false;
      const p=migrate(JSON.parse(JSON.stringify(data)));p.id=id;
      for(const [k,v] of Object.entries((extra&&extra.photos)||{}))IDB.put(k,v).catch(()=>{});
      if(DB.projects[id]&&DB.projects[id].jn&&!p.jn)p.jn=DB.projects[id].jn;// 4.99.39: keep the job's งานที่ N (989-job-numbers)
      DB.projects[id]=p;if(P&&P.id===id)P=p;liveQuotes(id,liveCust((extra&&extra.customers)||[],(extra&&extra.quotes)||[]));liveTenders(id,(extra&&extra.tenders)||[]);liveTPatch(id,(extra&&extra.tpatch)||[]);if(typeof liveTors==='function')liveTors(id,(extra&&extra.tors)||[]);
      if(first){DB.cur=id;P=p;S.mode='pj';S.tab='dash';S.sel={}}          // just accepted: open it, so the customer watches it fill
      save(true);render();return true}});
  // quotes are the company's (DB.co.quotes): only ones for this project (q.pj), new ones get the next free number here,
  // and a quote already here is replaced only if it came in this way (DB.co.live.q), keeping its number
  const LIVE_META=['revs','cmts','appr','status','lowReq','lowOk','lowNo'];if(typeof QRV_WHY==='object')QRV_WHY.live='ก่อนรับงานสดรอบใหม่';
  // 4.99.72 ("เพิ่มลูกค้าให้ด้วย"): customers sent with the quotes go into ทะเบียนลูกค้า. One already here (same id, same tax ID or
  // same name) is reused and only its empty fields are filled; the quotes' cust then points at the customer here.
  function liveCust(CL,QL){if(!CL.length)return QL;const C=DB.co.customers=DB.co.customers||[],nm=x=>String(x||'').replace(/\(.*?\)/g,'').replace(/\s+/g,'').toLowerCase(),map={};
    for(const src of CL){if(!src||!src.id||!String(src.name||'').trim())continue;
      let c=C.find(x=>x.id===src.id)||(String(src.tax||'').trim()&&C.find(x=>String(x.tax||'').trim()===String(src.tax).trim()))||C.find(x=>nm(x.name)===nm(src.name));
      if(c){for(const [k,v] of Object.entries(src))if(k!=='id'&&!String(c[k]??'').trim()&&String(v??'').trim())c[k]=v}
      else{c=Object.assign(typeof NEW==='object'&&NEW.customers?NEW.customers():{},JSON.parse(JSON.stringify(src)));C.push(c)}
      map[src.id]=c.id}
    return QL.map(q=>q&&map[q.cust]?Object.assign({},q,{cust:map[q.cust]}):q)}
  function liveQuotes(pid,L){const Q=DB.co.quotes=DB.co.quotes||[],lv=DB.co.live=DB.co.live||{},got=lv.q=lv.q||{};
    for(const src of L){if(!src||!src.id||src.pj!==pid)continue;const q=JSON.parse(JSON.stringify(src)),i=Q.findIndex(x=>x.id===q.id);
      if(i>=0){if(!got[q.id])continue;q.no=Q[i].no;liveKeep(q,Q[i],Q);qrvDedupe(q);liveSig(q);Q[i]=q}
      else{if(!q.no||Q.some(x=>x.no===q.no))q.no=nextNo('QT-',Q);liveKeep(q,null,Q);liveSig(q);Q.push(q);got[q.id]=1}}}
  // 4.99.31 ("ผู้ลงนาม กับผู้เสนอราคา ทำไมไม่เหมือนตัวอื่น"): a sent quote leaves the customer, signer and ผู้เสนอราคา empty, so
  // keep what was picked here on the quote it replaces; a new one takes the signer and ผู้เสนอราคา of the latest quote that has them, as NEW.quotes does
  // 4.99.48: the signature a received quote had, so a later send can tell whether anyone changed it in between
  function liveSig(q){if(typeof qrvSig==='function')try{q._lv=qrvSig(q)}catch(err){}}
  function liveKeep(q,old,Q){const e=k=>!String(q[k]||'').trim(),has=(x,k)=>x&&String(x[k]||'').trim();
    // 4.99.47 (QT-021 revised from the customer's marked-up sheet): a replaced quote keeps its Rev. history, comments, approvals and status,
    // and what it held before is kept as a Rev. first (if it changed since the last one), so the new content becomes the next Rev.
    // 4.99.48 ("ทำไมมี 2 รีไว"): a quote nobody changed since the last send (old._lv = its signature then) is not kept as a Rev. again
    if(old){if(typeof qrvSave==='function'&&(old.revs||[]).length&&!(old._lv&&old._lv===qrvSig(old)))try{qrvSave(old,'live')}catch(err){}
      LIVE_META.forEach(k=>{if(q[k]==null&&old[k]!=null)q[k]=old[k]})}
    if(old){['cust','by'].forEach(k=>{if(e(k)&&has(old,k))q[k]=old[k]});if(e('signName')&&has(old,'signName')){q.signName=old.signName;q.signPos=old.signPos||'';if(old.sgMan)q.sgMan=1}}
    const last=k=>{for(let j=Q.length-1;j>=0;j--)if(Q[j]!==old&&has(Q[j],k))return Q[j];return null};
    if(e('signName')){const s=last('signName');if(s){q.signName=s.signName;q.signPos=s.signPos||'';if(s.sgMan)q.sgMan=1}}
    if(e('by')){const s=last('by');if(s)q.by=s.by}}
  // 4.86: bids (ปร.4 / ปร.5) the same way, into ทำราคาประมูล (DB.co.tenders): only ones for this project (t.pj), new ones take the
  // next TD- number here, and a bid already here is replaced only if it came in this way (DB.co.live.t), keeping its number
  function liveTenders(pid,L){const T=DB.co.tenders=DB.co.tenders||[],lv=DB.co.live=DB.co.live||{},got=lv.t=lv.t||{};
    for(const src of L){if(!src||!src.id||src.pj!==pid)continue;const t=Object.assign(NEW.tenders(T),JSON.parse(JSON.stringify(src))),i=T.findIndex(x=>x.id===t.id);
      if(i>=0){if(!got[t.id])continue;t.no=T[i].no;T[i]=t}
      else{if(!t.no||T.some(x=>x.no===t.no))t.no=nextNo('TD-',T);T.push(t);got[t.id]=1}}}
  // 4.93: a patch to a bid that came in this way, which keeps everything the customer set since (mark-up, adjustments,
  // Factor F, rounding ...) and only fills each line's measured quantity and allowance (958), lines matched by group + name + unit
  function liveTPatch(pid,L){const T=DB.co.tenders||[],got=((DB.co.live||{}).t)||{},key=i=>[i.g||'',String(i.desc||'').trim(),String(i.unit||'').trim()].join('|');
    for(const src of L){if(!src||!src.id||src.pj!==pid||!got[src.id])continue;const t=T.find(x=>x.id===src.id);if(!t)continue;
      const M={};(src.items||[]).forEach(i=>M[key(i)]=i);
      t.items.forEach(i=>{const x=M[key(i)];if(!x)return;i.q0=n(x.q0);i.xp=n(x.xp);if(i.q0>0&&typeof tdAllowQ==='function')i.q=tdAllowQ(i)})}}
  ACT.liveOpen=()=>{const w=liveWhy();if(w){toast(w);return}penumLive.open()};
  {const m=document.querySelector('#moreMenu .menu [data-a="pfOpen"]');if(m)m.insertAdjacentHTML('afterend','<button type="button" data-a="liveOpen">รับงานสด…</button>')}
  {const r=render;render=function(){const x=r.apply(this,arguments);try{const bk=$('[data-a="backup"]'),e=$('#moreMenu [data-a="liveOpen"]');if(e&&bk)e.hidden=bk.hidden}catch(e){}return x}}
  SBKW['co.coset']=(SBKW['co.coset']||'')+' รับงานสด ส่งงาน live inbox';
  if(typeof I18N==='object'&&I18N.en&&I18N.en.x)Object.assign(I18N.en.x,{'รับงานสด…':'Live inbox…'});
}
// 4.99.48 ("ทำไมมี 2 รีไว", 2026-11-19): two copies of PM (or two sends seconds apart) could each keep the same
// quote as a Rev. before receiving a send, and the cloud merge kept both, so the history showed Rev.2 twice.
// A Rev. kept on receiving a send that repeats the one before it (same number, same price) is dropped.
function qrvDedupe(Q){const R=Q&&Q.revs;if(!R||R.length<2)return false;const out=[R[0]];
  for(let i=1;i<R.length;i++){const r=R[i],p=out[out.length-1],n=x=>Number(x&&x.sum&&x.sum.net)||0;
    if(r.n===p.n&&(r.why==='live'||p.why==='live')&&Math.abs(n(r)-n(p))<0.005)continue;out.push(r)}
  if(out.length===R.length)return false;Q.revs=out;return true}
if(typeof qrvCard==='function'){const f=qrvCard;qrvCard=function(Q){if(qrvDedupe(Q)&&typeof save==='function')setTimeout(()=>save(),0);return f.apply(this,arguments)}}
