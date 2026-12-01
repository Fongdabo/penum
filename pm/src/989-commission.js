/* ---------- 4.99.98 ใบเบิกค่าคอมมิชชั่น / ค่าอินเซนทีฟ (user, 2026-12-01: "เบิกค่าคอมคนภายนอกและภายในด้วยดีไหม ค่าอีเซนทีบด้วย") ----------
   One request (DB.co.com, numbers CM-) pays a commission or an incentive to
     • a staff member (payee 'staff'): once approved it is paid with the next salary run (taxed there as one-off income,
       ภ.ง.ด.1, shown on the payslip as its own line); locking the run marks it paid (e.paidIn = month), unlocking undoes it;
     • an outside person or agent (payee 'ext'): name, ID card / tax number, address, bank account, bankbook and ID card files
       (989-sub-bank.js), withholding tax 3% by default; accounting marks it paid. It then shows in ภาษีหัก ณ ที่จ่าย
       (ภ.ง.ด.3 or ภ.ง.ด.53) with a 50 ทวิ, read as ค่านายหน้า 40(2).
   Amount = base × % (base typed, or the quotation's price before VAT when one is picked) or a fixed amount when % is empty.
   Flow, like เบิกค่าเดินทาง: ผู้ขอเบิก sends → หัวหน้าแผนก (head of the requester's department, HR or management) → ผู้จัดการ →
   บัญชีตรวจ → paid. Approvals also in the chat's รอคุณอนุมัติ. Paid requests charged to a project land in its other costs.
   Pages: บุคคล › เบิกค่าคอม/อินเซนทีฟ (everyone sees their own), บัญชี › เบิกค่าคอม/อินเซนทีฟ. Printout: ใบเบิก with 5 signatures. */
const KCK=[['com','ค่าคอมมิชชั่น'],['inc','ค่าอินเซนทีฟ']];
const KCPY=[['staff','พนักงานบริษัท'],['ext','บุคคลภายนอก']];
const KCENT=[['ind','บุคคลธรรมดา (ภ.ง.ด.3)'],['co','นิติบุคคล (ภ.ง.ด.53)']];
const KCST={draft:['','ร่าง ยังไม่ส่ง'],pend:['warn','รอหัวหน้าแผนก'],mgr:['warn','รอผู้จัดการ'],acc:['warn','รอบัญชีตรวจ'],ok:['warn','อนุมัติ รอจ่าย'],paid:['ok','จ่ายแล้ว'],no:['bad','ไม่อนุมัติ']};
const kcKind=e=>(KCK.find(x=>x[0]===e.kind)||KCK[0])[1];
const kcSt=e=>e.status==='ok'&&e.payee==='staff'?['warn','อนุมัติ รอรอบเงินเดือน']:KCST[e.status]||KCST.draft;
function kcEnsure(){const C=DB.co;C.com=C.com||[];kcPrune(C.com,S.sel&&S.sel.com)}
/* 4.99.107 (user: "ทำไม CM-003แล้ว"): opening a new request and leaving it blank kept it as a draft, so the next one took CM-003.
   Blank drafts (nothing typed, no amount, no files) are dropped once you leave them, and a blank one still open takes the lowest free number. */
function kcBlank(e){return e&&(e.status||'draft')==='draft'&&!(e.log||[]).length&&!String(e.name||'').trim()&&!String(e.note||'').trim()&&!e.bkf&&!e.idf&&!(n(e.amt)||n(e.pct)||(n(e.base)&&!e.q))}
function kcPrune(L,keep){const me0=(typeof me==='function'&&me()||{}).id||'',t=today();let ch=0;
  for(let i=L.length-1;i>=0;i--){const e=L[i];if(e.id!==keep&&kcBlank(e)&&(!e.req||e.req===me0||String(e.date||'')<t)){L.splice(i,1);ch=1}}
  const k=keep&&L.find(e=>e.id===keep);if(k&&kcBlank(k)){const no=nextNo('CM-',L.filter(e=>e!==k));if(no!==k.no&&parseInt(String(no).replace(/\D+/g,''))<parseInt(String(k.no).replace(/\D+/g,''))){k.no=no;ch=1}}
  if(ch&&typeof save==='function')setTimeout(save,0)}
{const r=render;render=function(){if(typeof DB!=='undefined'&&DB&&DB.co){kcEnsure();kcSync()}return r.apply(this,arguments)}}
PFX.push(['CM-','ใบเบิกค่าคอม / อินเซนทีฟ']);
const kcQ=e=>e.q&&(CO().quotes||[]).find(q=>q.id===e.q);
// 4.99.115: once % and amount keep each other in step (e.ax), the amount is the figure; older requests with a % still work it out
const kcCalc=e=>{const amt=n(e.pct)>0&&!e.ax?Math.round(n(e.base)*n(e.pct))/100:n(e.amt),w=e.payee!=='ext'?0:e.__w!=null?e.__w:Math.round(amt*n(e.whtp))/100;return {amt,w,net:Math.round((amt-w)*100)/100}};
const kcName=e=>e.payee==='staff'?(stf(e.staff).name||''):(e.name||'');
const kcPj=e=>{const p=e.proj&&DB.projects[e.proj],Q=kcQ(e);return [p?p.name:'',Q?`${Q.no} ${Q.title||Q.cust||''}`.trim():'',e.ref||''].filter(Boolean).join(' · ')};
const kcBy=(e,st)=>((e.log||[]).filter(l=>l.st===st).pop()||{});
// who may do what: the requester and a staff payee see their own; heads see their department's; HR, accounting and management see all
const kcSees=e=>{const u=me();if(!u||canAcc()||canHR()||isMgt())return true;if(e.req===u.id||e.staff===u.id)return true;return isHead(u)&&stf(e.req).dept===u.dept};
const kcMineOnly=()=>{const u=me();return !!u&&!canAcc()&&!canHR()&&!isMgt()&&!isHead(u)};
const kcEdit=e=>{const u=me();return ['draft','no'].includes(e.status)&&(!u||u.id===e.req||canAcc()||canHR())};
const kcCan=e=>{if(!e)return false;const st=e.status;return st==='pend'?headOk(e.req):st==='mgr'?isMgt():st==='acc'?canAcc():st==='ok'?e.payee==='ext'&&canAcc():false};
const kcNext={pend:'mgr',mgr:'acc',acc:'ok',ok:'paid'};

NEW.com=arr=>{const u=me()||{};if(Array.isArray(arr))kcPrune(arr,'');return {no:nextNo('CM-',arr),date:today(),kind:'com',payee:'staff',req:u.id||'',staff:u.id||'',name:'',idno:'',addr:'',phone:'',ent:'ind',bank:'',bko:'',bno:'',bnm:'',
  proj:'',q:'',ref:'',base:'',pct:'',amt:'',whtp:3,note:'',status:'draft',log:[]}};
// picking a quotation fills the base with its price before VAT and its project (4.99.112, user: "โครงการกับงานไม่ตรงกัน": always, and
// picking another project drops a quotation of a different project; the list shows only that project's quotations); an outside name typed before fills the rest
HOOK.push(p=>{const m=/^co\.com\.([^.]+)\.(q|name|payee|proj)$/.exec(p);if(!m)return;const e=(CO().com||[]).find(x=>x.id===m[1]);if(!e)return;
  if(m[2]==='q'){const Q=kcQ(e);if(Q){try{e.base=Math.round(qCalc(Q).net*100)/100}catch(x){}if(Q.pj&&DB.projects[Q.pj])e.proj=Q.pj}}
  else if(m[2]==='proj'){const Q=kcQ(e);if(Q&&Q.pj&&Q.pj!==e.proj){try{if(n(e.base)===Math.round(qCalc(Q).net*100)/100)e.base=''}catch(x){}e.q=''}}
  else if(m[2]==='payee'){if(e.payee==='ext'&&!n(e.whtp))e.whtp=3}
  else{const nm=String(e.name||'').trim();const prev=nm&&CO().com.filter(x=>x!==e&&x.payee==='ext'&&String(x.name||'').trim()===nm).pop();
    if(prev)['idno','addr','phone','ent','bank','bko','bno','bnm','bkf','idf'].forEach(k=>{if(!e[k]&&prev[k])e[k]=typeof prev[k]==='object'?Object.assign({},prev[k]):prev[k]})}});

// paid requests charged to a project are that project's other costs (outside payees with their withholding, so ภ.ง.ด.3/53 and 50 ทวิ read them)
function kcSync(){const L=(DB.co.com||[]).filter(e=>e.status==='paid'&&e.proj);Object.values(DB.projects).forEach(p=>{if(!p.costs)return;const keep=p.costs.filter(c=>!c.com);
  L.filter(e=>e.proj===p.id).forEach(e=>{const c=kcCalc(e),ext=e.payee==='ext';
    keep.push({id:'kc-'+e.id,com:e.id,date:e.paidAt||e.date,g:'',desc:`${kcKind(e)} ${kcName(e)}`.trim(),who:kcName(e),amt:c.amt,ref:e.no,vat:false,whtp:ext?n(e.whtp):0,tax:ext?e.idno||'':'',ent:ext?e.ent||'ind':'ind'})});
  if(keep.length!==p.costs.length||keep.some((c,i)=>c!==p.costs[i]))p.costs=keep})}

/* ---- salary: approved staff requests (approved by the cutoff day) are paid with that month's run ---- */
const kcDue=(s,run)=>(CO().com||[]).filter(e=>e.payee==='staff'&&e.staff===s.id&&(run.status==='locked'?e.paidIn===run.m:e.status==='ok'&&!e.paidIn&&claimDue({sub:e.okAt||e.date},run.m)));
{const f=salCalc;salCalc=function(s,run){const L=kcDue(s,run),add=sum(L,e=>kcCalc(e).amt);if(!add)return f.apply(this,arguments);
  const o=(run.ov=run.ov||{})[s.id]=(run.ov[s.id]||{pd:'',oth:'',adv:'',lwop:''}),old=o.oth;o.oth=n(old)+add;
  let x;try{x=f.apply(this,arguments)}finally{o.oth=old}x.oth=n(old);x.com=add;x.comNo=L.map(e=>e.no).join(', ');return x}}
{const f=slipHtml;slipHtml=function(x,run){const h=f.apply(this,arguments);if(!n(x.com))return h;
  const row=`<tr><td>ค่าคอมมิชชั่น / อินเซนทีฟ <small>(${esc(x.comNo||'')})</small></td><td class="r">${fmt(x.com,2)}</td></tr>`;
  const i=h.indexOf('</tbody>');return i<0?h:h.slice(0,i)+row+h.slice(i)}}
{const f=ACT.payLock;ACT.payLock=b=>{const r=CO().payrun.find(x=>x.id===b.dataset.id),pre=r&&r.status;f(b);if(!r||pre==='locked'||r.status!=='locked')return;
  const due=CO().staff.flatMap(s=>(CO().com||[]).filter(e=>e.payee==='staff'&&e.staff===s.id&&e.status==='ok'&&!e.paidIn&&claimDue({sub:e.okAt||e.date},r.m)));
  if(!due.length)return;due.forEach(e=>{e.paidIn=r.m;e.status='paid';e.paidAt=today();e.payBy='เงินเดือน '+thM(r.m);kcLog(e,'ok')});save();render()}}
{const f=ACT.payUnlock;ACT.payUnlock=b=>{const r=CO().payrun.find(x=>x.id===b.dataset.id);f(b);if(!r||r.status==='locked')return;
  let k=0;(CO().com||[]).forEach(e=>{if(e.payee==='staff'&&e.paidIn===r.m){delete e.paidIn;delete e.paidAt;delete e.payBy;e.status='ok';k++}});if(k){save();render()}}}

/* ---- withholding: outside payees without a project are listed here (project ones come through the project's costs) ---- */
const KC40='ค่านายหน้า (มาตรา 40(2))',KCI40='ค่าอินเซนทีฟ (มาตรา 40(2))';
const KCPJ={id:'__com',name:'ไม่ระบุโครงการ',spay:[],costs:[],info:{}};
{const f=whtRows;whtRows=function(m){const R=f.apply(this,arguments).map(r=>{const e=r.kind==='costs'&&r.x&&r.x.com&&(CO().com||[]).find(y=>y.id===r.x.com);
    return e?Object.assign(r,{addr:e.addr||'',what:e.kind==='inc'?KCI40:KC40}):r});
  (CO().com||[]).filter(e=>e.payee==='ext'&&e.status==='paid'&&!e.proj&&n(e.whtp)>0&&ym(e.paidAt||e.date)===m).forEach(e=>{const c=kcCalc(e);
    R.push({x:e,p:KCPJ,kind:'com',date:e.paidAt||e.date,who:e.name||'',tax:e.idno||'',addr:e.addr||'',ent:e.ent||'ind',what:e.kind==='inc'?KCI40:KC40,a:c.amt,rate:n(e.whtp),w:c.w})});
  return R.sort((a,b)=>String(a.date).localeCompare(String(b.date)))}}
// the 50 ทวิ printer finds its record through a project; a commission without one is looked up through a stand-in for that one call
{const f=ACT.print50;ACT.print50=b=>{if(b.dataset.k!=='com')return f(b);const e=(CO().com||[]).find(x=>x.id===b.dataset.id);if(!e)return;
  if(!e.whtNo){e.whtNo=nextNo('WHT-',[...projects().flatMap(q=>[...(q.spay||[]),...(q.costs||[])]),...CO().com].filter(y=>y.whtNo).map(y=>({no:y.whtNo})));save()}
  KCPJ.com=[e];DB.projects.__com=KCPJ;try{f({dataset:{p:'__com',k:'com',id:e.id}})}finally{delete DB.projects.__com;KCPJ.com=[]}}}

/* ---- page ---- */
function kcList(){const L=CO().com.filter(kcSees).slice().sort((a,b)=>String(b.date+b.no).localeCompare(String(a.date+a.no)));
  const add=`<button type="button" class="tv-cd tv-new" data-a="add" data-c="co.com" data-sel="com"><span class="tv-plus">+</span><b>เบิกค่าคอม / อินเซนทีฟ</b><small>ทำใบเบิกใหม่</small></button>`;
  return `<div class="tv-cards">${add}${L.map(e=>{const c=kcCalc(e),st=kcSt(e),on=S.sel.com===e.id;
    return `<button type="button" class="tv-cd${on?' on':''}" data-a="sel" data-k="com" data-id="${e.id}"><span class="tv-cd-t"><b>${esc(e.no)}</b>${pl5(st[0],st[1])}</span>
    <span class="tv-cd-n">${esc(kcName(e)||'ยังไม่ระบุผู้รับเงิน')}</span><small>${esc(kcKind(e))} · ${e.payee==='ext'?'บุคคลภายนอก':'พนักงาน'}</small>
    <span class="tv-cd-a">${fmt(c.amt,2)} <small>บาท</small></span><small>${esc(kcPj(e)||thD(e.date))}</small></button>`}).join('')}</div>`}
const KCSTEP=[['send','ส่งเบิก'],['pend','หัวหน้าแผนก'],['mgr','ผู้จัดการ'],['acc','บัญชีตรวจ'],['ok','จ่ายเงิน']];
function kcSteps(e){const at={draft:0,no:0,pend:1,mgr:2,acc:3,ok:4,paid:5}[e.status]??0;
  return `<ol class="tv-st">${KCSTEP.map(([k,l],i)=>{const done=i<at,cur=i===at&&e.status!=='no',L=done?(k==='send'?{by:stf(e.req).name,at:e.sentAt}:k==='ok'?{by:e.payBy,at:e.paidAt}:kcBy(e,k)):{};
    return `<li class="${done?'ok':cur?'cur':''}"><i>${done?'✓':i+1}</i><span><b>${i===4&&e.payee==='staff'?'จ่ายกับเงินเดือน':l}</b><small>${done?esc(L.by||'')+(L.at?' · '+thD(L.at):''):cur?(i?'กำลังรอ':'ยังไม่ได้ส่ง'):'&nbsp;'}</small></span></li>`}).join('')}</ol>`}
function kcEditor(e){const ed=kcEdit(e),base=`co.com.${e.id}`,c=kcCalc(e),st=kcSt(e),u=me(),ext=e.payee==='ext',s=stf(e.staff);
  const fld=(lbl,html,cls)=>`<label class="tv-fl${cls?' '+cls:''}"><span>${lbl}</span>${html}</label>`;
  const ro=v=>`<div class="tv-ro">${v||'–'}</div>`;
  const txt=(k,ph)=>ed?`<input data-p="${base}.${k}" value="${esc(e[k]??'')}"${ph?` placeholder="${esc(ph)}"`:''}>`:ro(esc(e[k]));
  const num=(k,unit,ph)=>ed?`<div class="tv-u"><input class="r" inputmode="decimal" data-t="num" data-p="${base}.${k}" value="${e[k]===''||e[k]==null?'':esc(e[k])}"${ph?` placeholder="${esc(ph)}"`:''}><em>${unit}</em></div>`:ro(e[k]===''||e[k]==null?'':`${fmtq(e[k])} ${unit}`);
  const sel=(k,O)=>ed?`<select data-p="${base}.${k}">${O.map(([v,l])=>`<option value="${esc(v)}"${String(v)===String(e[k]??'')?' selected':''}>${esc(l)}</option>`).join('')}</select>`:ro(esc((O.find(x=>String(x[0])===String(e[k]??''))||['',''])[1]));
  const seg=(k,O)=>`<div class="tv-seg" role="group">${O.map(([v,l])=>`<button type="button"${ed?` data-a="kcSet" data-id="${e.id}" data-k="${k}" data-v="${v}"`:' disabled'} aria-pressed="${String(e[k])===v}">${l}</button>`).join('')}</div>`;
  const who=kcMineOnly()?[[u.id,u.name||u.code]]:staffOpts();
  const pjO=[['','– ไม่ระบุ –'],...projects().map(p=>[p.id,p.name])],qO=[['','– ไม่ระบุ –'],...(CO().quotes||[]).filter(q=>(q.status==='won'&&(!e.proj||!q.pj||q.pj===e.proj))||q.id===e.q).map(q=>[q.id,`${q.no} ${q.title||q.cust||''}`.trim()])];
  const sb=s.bank?(BANKS.find(k=>k[0]===s.bank)||['',''])[1]:'';
  const payee=ext?`<div class="tv-g2">${fld('ชื่อ-สกุล / ชื่อบริษัทผู้รับเงิน',ed?`<input data-p="${base}.name" value="${esc(e.name||'')}" list="kcNames" placeholder="ชื่อที่เคยเบิกจะเติมข้อมูลให้">`:ro(esc(e.name)),'w')}
      ${fld('เลขบัตรประชาชน / เลขผู้เสียภาษี',txt('idno','13 หลัก'))}${fld('ประเภทผู้รับเงิน',sel('ent',KCENT))}${fld('โทร',txt('phone'))}${fld('ที่อยู่ (สำหรับ 50 ทวิ)',txt('addr'),'w')}
      ${fld('ธนาคาร',ed?sbkBankSel(base,e):ro(esc(sbkBank(e))))}${fld('เลขที่บัญชี',txt('bno'))}${fld('ชื่อบัญชี',txt('bnm'),'w')}
      ${fld('สมุดบัญชี / บัตรประชาชน',`<div class="sbk-fs">${sbkFileCell(e,'com')}</div>`,'w')}</div>`
    :`<div class="tv-g2">${fld('พนักงานผู้รับเงิน',ed?`<select data-p="${base}.staff">${who.map(([v,l])=>`<option value="${esc(v)}"${v===e.staff?' selected':''}>${esc(l)}</option>`).join('')}</select>`:ro(esc(s.name)),'w')}
      ${fld('ตำแหน่ง',ro(esc(s.role)))}${fld('แผนก',ro(esc(tvDept(s))))}${fld('บัญชีรับเงินเดือน',ro(esc([sb,s.acct].filter(Boolean).join(' · '))),'w')}</div>
      <p class="hint" style="margin:6px 0 0">จ่ายพร้อมเงินเดือนงวดถัดไปหลังอนุมัติ ภาษีคิดรวมในเงินเดือน (ภ.ง.ด.1) และขึ้นเป็นบรรทัดแยกในสลิป</p>`;
  const btn=[];
  if(ed)btn.push(`<button type="button" class="btn pri" data-a="kcSend" data-id="${e.id}">ส่งขออนุมัติ ›</button>`);
  if(kcCan(e)&&e.status!=='ok')btn.push(`<button type="button" class="btn pri" data-a="kcOk" data-id="${e.id}">✓ อนุมัติ (${esc(st[1].replace(/^รอ/,'').trim())})</button><button type="button" class="btn del" data-a="kcNo" data-id="${e.id}">ไม่อนุมัติ</button>`);
  if(kcCan(e)&&e.status==='ok')btn.push(`<button type="button" class="btn pri" data-a="kcOk" data-id="${e.id}">฿ จ่ายเงินแล้ว</button>`);
  if(e.status==='pend'&&u&&u.id===e.req)btn.push(`<button type="button" class="btn" data-a="kcBack" data-id="${e.id}">ดึงกลับไปแก้</button>`);
  btn.push(`<button type="button" class="btn" data-a="print" data-k="com" data-id="${e.id}">🖨 พิมพ์ใบเบิก / PDF</button>`);
  if(e.status==='paid'&&ext&&n(e.whtp)>0&&canAcc())btn.push(`<button type="button" class="btn" data-a="kcGo50" data-id="${e.id}">50 ทวิ</button>`);
  if(ed)btn.push(`<span class="sp"></span><button type="button" class="btn ghost del" data-a="kcDel" data-id="${e.id}">ลบใบนี้</button>`);
  const names=[...new Set(CO().com.filter(x=>x.payee==='ext'&&x.name).map(x=>String(x.name).trim()))];
  return `<section class="card tv-doc kc-doc">
  <header class="tv-hd"><div><small>ใบเบิก${esc(kcKind(e))}</small><h2>${esc(e.no)} ${pl5(st[0],st[1])}</h2><p>${esc(kcName(e)||'ยังไม่ระบุผู้รับเงิน')}${kcPj(e)?' · '+esc(kcPj(e)):''}</p></div>
    <div class="tv-big"><small>${ext&&c.w?'จ่ายสุทธิ':'ยอดเบิก'}</small><b>${fmt(ext?c.net:c.amt,2)}</b><span>บาท</span></div>${ed?`<button type="button" class="tv-cl tv-del" data-a="kcDel" data-id="${e.id}" title="ลบใบนี้" aria-label="ลบใบนี้">🗑</button>`:''}<button type="button" class="tv-cl" data-a="sel" data-k="com" data-id="" title="ปิด" aria-label="ปิดใบนี้">✕</button></header>
  ${kcSteps(e)}
  ${e.status==='no'&&e.why?`<p class="tv-warn">❌ ไม่อนุมัติ: ${esc(e.why)} · แก้แล้วกดส่งขออนุมัติใหม่ได้</p>`:''}
  <div class="tv-g2 tv-top">
    <div class="tv-pn"><div class="tv-pnh"><span class="tv-ic">📝</span><b>เบิกอะไร</b></div><div class="tv-g2">
      ${fld('ประเภท',seg('kind',KCK),'w')}${fld('จ่ายให้',seg('payee',KCPY),'w')}${fld('วันที่ขอเบิก',ed?`<input type="date" data-p="${base}.date" value="${esc(e.date||'')}">`:ro(thD(e.date)))}
      ${fld('ผู้ขอเบิก',ed&&!kcMineOnly()?`<select data-p="${base}.req">${staffOpts().map(([v,l])=>`<option value="${esc(v)}"${v===e.req?' selected':''}>${esc(l)}</option>`).join('')}</select>`:ro(esc(stf(e.req).name)))}
      ${fld('จากใบเสนอราคา',sel('q',qO),'w')}${fld('โครงการ (ลงเป็นต้นทุนโครงการ)',sel('proj',pjO),'w')}${fld('รายละเอียด / เงื่อนไข',txt('ref','เช่น ปิดการขายงานแอร์ อาคาร A ลูกค้าจ่ายงวด 1 แล้ว'),'w')}</div></div>
    <div class="tv-pn"><div class="tv-pnh"><span class="tv-ic">👤</span><b>ผู้รับเงิน</b></div>${payee}</div></div>
  <div class="tv-pn" style="margin-top:12px"><div class="tv-pnh"><span class="tv-ic">฿</span><b>คำนวณยอด</b><small class="tv-fx" style="margin-left:auto">ใส่ % เพื่อคิดจากยอดฐาน หรือเว้น % ว่างแล้วใส่จำนวนเงินเอง</small></div>
    <div class="tv-g2 kc-g4">${fld('ยอดฐาน (ก่อน VAT)',num('base','บาท','ยอดขาย / กำไร'))}${fld('อัตรา',num('pct','%'))}${fld('หรือจำนวนเงิน',n(e.pct)>0&&!e.ax&&ed?`<div class="tv-u"><input class="r" inputmode="decimal" data-t="num" data-p="${base}.amt" value="${c.amt}"><em>บาท</em></div>`:num('amt','บาท'))}${ext?fld('หัก ณ ที่จ่าย',num('whtp','%')):''}</div>
    ${fld('หมายเหตุ',txt('note'),'w')}</div>
  <div class="tv-sum"><div><small>${esc(kcKind(e))}</small><b>${fmt(c.amt,2)}</b><span>บาท</span></div><div><small>${ext?`หัก ณ ที่จ่าย ${fmtq(e.whtp)}%`:'ภาษี'}</small><b>${ext?fmt(c.w,2):'–'}</b><span>${ext?'บาท':'คิดในเงินเดือน'}</span></div><div><small>โอนเข้าบัญชี</small><b style="font-size:15px">${esc(ext?sbkLabel(e)||'ยังไม่ใส่บัญชี':[sb,s.acct].filter(Boolean).join(' · ')||'บัญชีเงินเดือน')}</b><span></span></div><div class="tot"><small>${ext?'จ่ายสุทธิ':'ยอดเบิก'}</small><b>${fmt(ext?c.net:c.amt,2)}</b><span>${c.amt?esc(bahtText(ext?c.net:c.amt)):'บาท'}</span></div></div>
  <div class="tv-act">${btn.join('')}</div>${ed?`<datalist id="kcNames">${names.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`:''}</section>`}
function kcPage(){kcEnsure();const C=CO(),acc=canAcc(),L=C.com.filter(kcSees),e=C.com.find(x=>x.id===S.sel.com&&kcSees(x));
  const wait=L.filter(kcCan).filter(x=>x.status!=='ok').length,unpaid=L.filter(x=>x.status==='ok');
  return `${acc||isMgt()||canHR()?`<dl class="stats"><div><dt>รอคุณอนุมัติ</dt><dd${wait?' style="color:var(--warn-c)"':''}>${wait} <small>ใบ</small></dd></div><div><dt>อนุมัติแล้ว รอจ่าย</dt><dd>${fmt(sum(unpaid,x=>kcCalc(x).amt))} <small>บาท · ${unpaid.length} ใบ</small></dd></div><div><dt>จ่ายแล้วเดือนนี้</dt><dd>${fmt(sum(L.filter(x=>x.status==='paid'&&String(x.paidAt||'').slice(0,7)===today().slice(0,7)),x=>kcCalc(x).amt))} <small>บาท</small></dd></div></dl>`:''}
  ${e?kcEditor(e):''}
  <section class="card"><h2><span>${kcMineOnly()?'ใบเบิกค่าคอม / อินเซนทีฟของฉัน':'ใบเบิกค่าคอมมิชชั่น / ค่าอินเซนทีฟ'}</span><small>จ่ายพนักงาน: รวมกับเงินเดือนงวดถัดไป · จ่ายคนนอก: หัก ณ ที่จ่าย 3% ออก 50 ทวิ · ผ่านหัวหน้าแผนก › ผู้จัดการ › บัญชี</small></h2>${kcList()}</section>`}
ACT.kcSet=b=>{const e=CO().com.find(x=>x.id===b.dataset.id);if(!e||!kcEdit(e))return;const k=b.dataset.k;e[k]=b.dataset.v;HOOK.forEach(f=>f(`co.com.${e.id}.${k}`,e[k]));save();render()};
{const f=ACT.add;ACT.add=b=>{const r=f(b);if(b&&b.dataset&&b.dataset.c==='co.com')setTimeout(()=>{const d=document.querySelector('.kc-doc');if(d)d.scrollIntoView({behavior:'smooth',block:'start'})},30);return r}}
const kcGet=b=>CO().com.find(x=>x.id===b.dataset.id);
const kcLog=(e,st)=>{(e.log=e.log||[]).push({st,by:whoName(),at:today()})};
ACT.kcSend=b=>{const e=kcGet(b);if(!e||!kcEdit(e))return;const c=kcCalc(e);
  if(e.payee==='staff'&&!e.staff){toast('เลือกพนักงานผู้รับเงินก่อน');return}
  if(e.payee==='ext'&&!String(e.name||'').trim()){toast('ใส่ชื่อผู้รับเงินก่อน');return}
  if(!(c.amt>0)){toast('ยังไม่มียอดเบิก ใส่ยอดฐานกับ % หรือจำนวนเงิน');return}
  if(!e.req)e.req=(me()||{}).id||'';
  if(e.payee==='ext'&&(!e.idno||!e.bno)&&!confirm('ยังไม่มีเลขบัตรประชาชน/เลขผู้เสียภาษี หรือเลขบัญชี บัญชีจะต้องใช้ตอนจ่ายและออก 50 ทวิ ส่งต่อไหม'))return;
  kcLog(e,'send');e.status='pend';delete e.why;e.sentAt=today();save();render();toast(`ส่ง ${e.no} ขออนุมัติแล้ว ยอด ${fmt(c.amt,2)} บาท`)};
function kcAdvance(e){const nx=kcNext[e.status];if(!nx)return '';kcLog(e,e.status);e.status=nx;if(nx==='ok')e.okAt=today();if(nx==='paid'){e.paidAt=today();e.payBy=whoName()}return nx}
ACT.kcOk=b=>{const e=kcGet(b);if(!e||!kcCan(e))return;const nx=kcAdvance(e);if(!nx)return;save();render();
  toast(nx==='paid'?`บันทึกจ่ายเงิน ${e.no} แล้ว`:nx==='ok'&&e.payee==='staff'?`อนุมัติ ${e.no} แล้ว · จ่ายพร้อมเงินเดือนงวดถัดไป`:`อนุมัติ ${e.no} แล้ว · ต่อไป${kcSt(e)[1]}`)};
ACT.kcNo=b=>{const e=kcGet(b);if(!e||!kcCan(e))return;const why=prompt('เหตุผลที่ไม่อนุมัติ (ผู้ขอเบิกจะแก้แล้วส่งใหม่ได้)','');if(why==null)return;kcLog(e,'no');e.status='no';e.why=why.trim();save();render()};
ACT.kcBack=b=>{const e=kcGet(b);if(!e||e.status!=='pend')return;e.status='draft';save();render()};
ACT.kcDel=b=>{const e=kcGet(b);if(!e||!kcEdit(e)||!confirm(`ลบใบเบิก ${e.no}?`))return;['bkf','idf'].forEach(k=>{if(e[k]&&e[k].k&&!CO().com.some(x=>x!==e&&x[k]&&x[k].k===e[k].k))IDB.del(e[k].k).catch(()=>{})});
  CO().com.splice(CO().com.indexOf(e),1);S.sel.com='';save();render()};
ACT.kcGo50=b=>{const e=kcGet(b);if(!e)return;if(!e.proj)return ACT.print50({dataset:{k:'com',id:e.id}});
  const p=DB.projects[e.proj],x=p&&(p.costs||[]).find(c=>c.com===e.id);if(x)ACT.print50({dataset:{p:p.id,k:'costs',id:x.id}})};

/* ---- the printout: ใบเบิก on A4 with the payee, the calculation, the bank and five signatures ---- */
PRINT.com=id=>{const C=CO(),e=(C.com||[]).find(x=>x.id===id);if(!e)return '';const c=kcCalc(e),ext=e.payee==='ext',s=stf(e.staff),nm=kcName(e),Q=kcQ(e),pj=e.proj&&DB.projects[e.proj];
  const sg=(lbl,st)=>{const l=st==='send'?{by:stf(e.req).name,at:e.sentAt}:st==='pay'?{by:e.payBy,at:e.paidAt}:st==='rcv'?{}:kcBy(e,st);
    return `<div><p class="kcp-l">${l.by?esc(l.by):'&nbsp;'}</p><p>( ${st==='rcv'?esc(nm):'..............................'} )</p><b>${lbl}</b><p>วันที่ ${l.at?thD(l.at):'........./........./.........'}</p></div>`};
  const bk=ext?sbkLabel(e):[(BANKS.find(k=>k[0]===s.bank)||['',''])[1],s.acct].filter(Boolean).join(' · ');
  const r=(l,v)=>`<tr><th>${l}</th><td>${v||'&nbsp;'}</td></tr>`;
  return `<style>#print .kcp{font-size:13px;line-height:1.45}#print .kcp-lh{display:flex;gap:12px;align-items:center;border-bottom:2px solid #1580c4;padding-bottom:6px;margin-bottom:8px}#print .kcp-lh img{max-height:52px;max-width:120px}
  #print .kcp h1{text-align:center;margin:6px 0 2px;font-size:20px}#print .kcp .kcp-no{display:flex;justify-content:space-between;margin-bottom:8px}
  #print .kcp table{width:100%;border-collapse:collapse;margin:6px 0}#print .kcp th,#print .kcp td{border:1px solid #888;padding:4px 8px;vertical-align:top}#print .kcp th{width:34%;text-align:left;background:#f3f6f8;font-weight:600;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  #print .kcp td.r{text-align:right}#print .kcp tr.t td,#print .kcp tr.t th{font-weight:700}
  #print .kcp-sg{display:grid;grid-template-columns:repeat(5,1fr);gap:0;border:1px solid #888;margin-top:14px;page-break-inside:avoid}#print .kcp-sg>div{border-right:1px solid #888;padding:22px 4px 6px;text-align:center;font-size:11.5px}#print .kcp-sg>div:last-child{border-right:0}
  #print .kcp-sg p{margin:0}#print .kcp-l{border-bottom:1px dotted #000;min-height:18px;margin:0 6px 2px!important;color:#0b3c78;font-weight:600}#print .kcp-sg b{display:block;margin:3px 0}
  #print .kcp-rc{margin-top:10px;padding:8px 10px;border:1px dashed #888;font-size:12.5px}</style>
  <div class="kcp" data-doc-name="${esc(['ใบเบิก'+kcKind(e),e.no,nm].filter(Boolean).join(' '))}">
  <div class="kcp-lh">${C.logo?`<img src="${C.logo}" alt="">`:''}<div><b>${esc(C.name||'')}</b><br>${esc(C.addr||'')}${C.tax?`<br>เลขประจำตัวผู้เสียภาษี ${esc(C.tax)}`:''}</div></div>
  <h1>ใบเบิก${esc(kcKind(e))}</h1><div class="kcp-no"><span>${ext?'จ่ายบุคคลภายนอก':'จ่ายพนักงาน (รวมกับเงินเดือน)'}</span><span>เลขที่ <b>${esc(e.no)}</b> · วันที่ ${thDL(e.date)}</span></div>
  <table><tbody>${r('ผู้รับเงิน',esc(nm))}${ext?r('เลขบัตรประชาชน / เลขผู้เสียภาษี',esc(e.idno))+r('ที่อยู่',esc(e.addr))+(e.phone?r('โทร',esc(e.phone)):''):r('ตำแหน่ง / แผนก',esc([s.role,tvDept(s)].filter(Boolean).join(' · ')))+r('รหัสพนักงาน',esc(s.code))}
    ${r('โอนเข้าบัญชี',esc(bk))}${r('ผู้ขอเบิก',esc(stf(e.req).name))}</tbody></table>
  <table><tbody>${r('ใบเสนอราคา',Q?esc(`${Q.no} ${Q.title||Q.cust||''}`):'')}${pj&&typeof pjJob==='function'?(J=>J.pj?r('โครงการ',esc(J.pj))+r('งาน',esc(J.job)):r('โครงการ',esc(J.job)))(pjJob(pj)):r('โครงการ',pj?esc(pj.name):'')}${r('รายละเอียด / เงื่อนไข',esc(e.ref))}${e.note?r('หมายเหตุ',esc(e.note)):''}</tbody></table>
  <table><tbody>${n(e.pct)>0?`<tr><th>ยอดฐาน (ก่อน VAT)</th><td class="r">${fmt(e.base,2)} บาท</td></tr><tr><th>อัตรา</th><td class="r">${fmtq(e.pct)}%</td></tr>`:''}
    <tr><th>${esc(kcKind(e))}</th><td class="r">${fmt(c.amt,2)} บาท</td></tr>
    ${ext?`<tr><th>หัก ณ ที่จ่าย ${fmtq(e.whtp)}% (${e.ent==='co'?'ภ.ง.ด.53':'ภ.ง.ด.3'})</th><td class="r">${fmt(c.w,2)} บาท</td></tr>`:`<tr><th>ภาษีหัก ณ ที่จ่าย</th><td class="r">คิดรวมในเงินเดือน (ภ.ง.ด.1)</td></tr>`}
    <tr class="t"><th>${ext?'จ่ายสุทธิ':'ยอดเบิก'}</th><td class="r">${fmt(ext?c.net:c.amt,2)} บาท</td></tr><tr><th>ตัวอักษร</th><td class="r">(${esc(bahtText(ext?c.net:c.amt))})</td></tr></tbody></table>
  ${ext?`<div class="kcp-rc">ข้าพเจ้า ${esc(nm)} ได้รับเงินจำนวน ${fmt(c.net,2)} บาท (${esc(bahtText(c.net))}) ไว้ถูกต้องแล้ว${ext&&(e.bkf||e.idf)?` · แนบ${[e.idf?'สำเนาบัตรประชาชน':'',e.bkf?'สำเนาสมุดบัญชี':''].filter(Boolean).join(' และ ')}`:''}</div>`:''}
  <div class="kcp-sg">${sg('ผู้ขอเบิก','send')}${sg('หัวหน้าแผนก','pend')}${sg('ผู้จัดการ','mgr')}${sg('ผู้ตรวจสอบ (บัญชี)','acc')}${ext?sg('ผู้รับเงิน','rcv'):sg('ผู้จ่ายเงิน','pay')}</div></div>${ext&&typeof spvAtt==='function'?spvAtt(`ใบเบิก${kcKind(e)} ${e.no}`,[],Object.assign({},e,{name:nm})):''}`};

/* ===== wiring: บุคคล › เบิกค่าคอม/อินเซนทีฟ (everyone), บัญชี › เบิกค่าคอม/อินเซนทีฟ, menu search, หน้าแรกของฉัน, alerts, chat ===== */
{const sb=subTabs;subTabs=function(k,list){if(k==='hr'&&!list.some(x=>x[0]==='com')){const i=list.findIndex(x=>x[0]==='trv');list=i<0?[...list,['com','เบิกค่าคอม/อินเซนทีฟ']]:[...list.slice(0,i+1),['com','เบิกค่าคอม/อินเซนทีฟ'],...list.slice(i+1)]}
  if(k==='acct'&&!list.some(x=>x[0]==='com')){const i=list.findIndex(x=>x[0]==='trv');list=i<0?[...list,['com','เบิกค่าคอม/อินเซนทีฟ']]:[...list.slice(0,i+1),['com','เบิกค่าคอม/อินเซนทีฟ'],...list.slice(i+1)]}return sb(k,list)}}
{const f=hrSubOk;hrSubOk=k=>k==='com'||f(k)}
{const f=CVIEWS.hr;CVIEWS.hr=()=>{if(S.sub.hr!=='com')return f();return hrTabs()+kcPage()}}
{const f=CVIEWS.acct;CVIEWS.acct=()=>{if(S.sub.acct!=='com')return f();const {html}=subTabs('acct',[['ar','ลูกหนี้ (เงินรับ)'],['bn','ใบวางบิล'],['ap','เจ้าหนี้ (เงินจ่าย)'],['pc','เงินสดย่อย/เงินทดรอง'],['cf','กระแสเงินสด'],['vat','ภาษีซื้อ-ภาษีขาย'],['wht','ภาษีหัก ณ ที่จ่าย']]);return html+kcPage()}}
if(typeof SBSUB!=='undefined'){if(SBSUB['co.hr']&&!/\bcom=/.test(SBSUB['co.hr']))SBSUB['co.hr']+='|com=เบิกค่าคอม/อินเซนทีฟ';if(SBSUB['co.acct']&&!/\bcom=/.test(SBSUB['co.acct']))SBSUB['co.acct']+='|com=เบิกค่าคอม/อินเซนทีฟ'}
if(typeof SBKW!=='undefined')Object.assign(SBKW,{'co.hr.com':'เบิกค่าคอม ค่าคอมมิชชั่น ค่านายหน้า อินเซนทีฟ incentive commission ส่วนแบ่งยอดขาย','co.acct.com':'จ่ายค่าคอม ค่าคอมมิชชั่น ค่านายหน้า อินเซนทีฟ incentive commission 50 ทวิ ภ.ง.ด.3'});
{const f=CVIEWS.mine;if(f)CVIEWS.mine=()=>f().replace(/(data-s="trv">[^<]*<\/button>)/,'$1<button type="button" class="btn" data-a="go" data-m="co" data-k="hr" data-s="com">เบิกค่าคอม/อินเซนทีฟ</button>')}
{const f=alerts;alerts=function(){const A=f();try{const L=(CO().com||[]).filter(e=>kcCan(e)&&e.status!=='ok');if(L.length)A.push({lv:'warn',kind:'ใบเบิกค่าคอม/อินเซนทีฟรออนุมัติ',p:null,txt:`${L.length} ใบ`,due:L[0].sentAt||L[0].date,go:{m:'co',k:'hr',s:'com'}});
  const P2=(CO().com||[]).filter(e=>e.status==='ok'&&e.payee==='ext'&&canAcc());if(P2.length)A.push({lv:'warn',kind:'ค่าคอมคนนอกอนุมัติแล้ว รอจ่าย',p:null,txt:`${P2.length} ใบ · ${fmt(sum(P2,e=>kcCalc(e).net))} บาท`,due:today(),go:{m:'co',k:'acct',s:'com'}})}catch(x){}return A}}
if(typeof CHAP==='object'){CHAP.com=['เบิกค่าคอม/อินเซนทีฟ','คอม','#8e44ad'];
  {const f=chQueue;chQueue=function(){const Q=f();if(!cmMe())return Q;(CO().com||[]).filter(e=>kcCan(e)&&e.status!=='ok').forEach(e=>{const c=kcCalc(e);
    Q.push({k:'com',id:e.id,no:e.no,who:e.req,amt:c.amt,sub:`${kcKind(e)} · ${kcName(e)} · ${kcSt(e)[1]}`,det:[e.payee==='ext'?'บุคคลภายนอก':'พนักงาน',kcPj(e)].filter(Boolean).join(' · ')})});return Q}}
  {const f=ACT.chAp;ACT.chAp=b=>{if(b.dataset.k!=='com')return f(b);const e=CO().com.find(x=>x.id===b.dataset.id);
    if(!e||!kcCan(e)||e.status==='ok'){toast('รายการนี้ไม่ต้องอนุมัติแล้ว');CH.rej='';chDraw();return}
    const ok=!!b.dataset.ok,wi=$('#chPop [data-chwhy]'),why=!ok&&wi?wi.value.trim().slice(0,300):'';
    if(ok)kcAdvance(e);else{kcLog(e,'no');e.status='no';e.why=why}save();render();CH.rej='';
    let m='';if(CH.apN!==false&&e.req&&e.req!==cmMe()){chPost(chDm(cmMe(),e.req),`${ok?'✅ อนุมัติ':'❌ ไม่อนุมัติ'} ใบเบิก${kcKind(e)} ${e.no} · ${kcName(e)} · ${fmt(kcCalc(e).amt,2)} บาท${why?'\nเหตุผล: '+why:''}`);m=' · แจ้ง '+chFirst(e.req)+' ทางแชทแล้ว'}
    toast((ok?'อนุมัติแล้ว':'บันทึกไม่อนุมัติแล้ว')+m);chBadge();chDraw()}}
  {const f=ACT.chApGo;ACT.chApGo=b=>{if(b.dataset.k!=='com')return f(b);if(me()&&!allowed('co','hr')){toast('หน้านี้ไม่ได้เปิดให้ชื่อผู้ใช้งานนี้');return}
    S.sel.com=b.dataset.id;S.mode='co';S.ctab='hr';S.sub.hr='com';render();window.scrollTo(0,0)}}}
document.head.insertAdjacentHTML('beforeend',`<style>
.tv-g2.kc-g4{grid-template-columns:repeat(4,minmax(0,1fr))}
@media (max-width:900px){.tv-g2.kc-g4{grid-template-columns:1fr 1fr}}
</style>`);
/* 4.99.100 โครงการ › งบและเบิกงวด › ค่าคอม/อินเซนทีฟ (user: "ควรจะอยู่ข้อ งบและเบิกงวดไหม"): the requests charged to this project, their
   totals and a button that starts one for it. The requests themselves stay in บุคคล / บัญชี (payroll and accounting approve and pay). */
{const sb=subTabs;subTabs=function(k,list){if(k==='cost'&&Array.isArray(list)&&!list.some(x=>x[0]==='com')&&list.some(x=>x[0]==='exp'))list=[...list,['com','ค่าคอม/อินเซนทีฟ']];return sb(k,list)}}
/* 4.99.125 (user: "ทำไมอีกหน้าไม่ขึ้น · ข้อมูลไม่เชื่อมกันหรอ"): a project split into jobs (911, same name before " - ")
   lists the requests of every job of that project, each one naming its job when it is not the open one */
const kcPjIn=e=>{if(!P||!e.proj)return false;if(e.proj===P.id)return true;const q=DB.projects[e.proj];return !!q&&typeof pjGk==='function'&&pjGk(q)===pjGk(P)};
const kcPjJob=e=>e.proj&&e.proj!==P.id&&DB.projects[e.proj]&&typeof pjJobName==='function'?`<br><small class="muted">งาน: ${esc(pjJobName(DB.projects[e.proj]))}</small>`:'';
function kcPjPage(){kcEnsure();const L=CO().com.filter(kcPjIn),oth=L.some(e=>e.proj!==P.id),paid=L.filter(e=>e.status==='paid'),wait=L.filter(e=>!['paid','no','draft'].includes(e.status));
  const row=e=>{const c=kcCalc(e),st=kcSt(e);return `<tr><td><b>${esc(e.no)}</b>${kcPjJob(e)}</td><td>${thD(e.date)}</td><td>${esc(kcKind(e))}</td><td>${esc(kcName(e))}<br><small class="muted">${e.payee==='ext'?'บุคคลภายนอก':'พนักงาน'}</small></td><td>${esc(e.ref||'')}</td><td class="r">${fmt(c.amt,2)}</td><td>${pl5(st[0],st[1])}</td><td><button type="button" class="btn sm" data-a="kcOpen" data-id="${e.id}">เปิด</button>${kcEdit(e)?` <button type="button" class="btn sm ghost" data-a="kcDel" data-id="${e.id}" title="ลบใบนี้" aria-label="ลบ ${esc(e.no)}">🗑</button>`:''}</td></tr>`};
  return `<dl class="stats"><div><dt>จ่ายแล้ว (ลงต้นทุนโครงการ)${oth?' · ทุกงาน':''}</dt><dd>${fmt(sum(paid,e=>kcCalc(e).amt))} <small>บาท · ${paid.length} ใบ</small></dd></div><div><dt>รออนุมัติ / รอจ่าย${oth?' · ทุกงาน':''}</dt><dd>${fmt(sum(wait,e=>kcCalc(e).amt))} <small>บาท · ${wait.length} ใบ</small></dd></div></dl>
  <section class="card"><h2><span>ค่าคอมมิชชั่น / ค่าอินเซนทีฟของโครงการนี้</span><small>ใบที่จ่ายแล้วลงเป็นค่าใช้จ่ายอื่นของโครงการให้เอง · ใบเบิกอนุมัติและจ่ายที่ บุคคล / บัญชี › เบิกค่าคอม/อินเซนทีฟ</small></h2>
  <div class="tw"><table><thead><tr><th>เลขที่</th><th>วันที่</th><th>ประเภท</th><th>ผู้รับเงิน</th><th>รายละเอียด</th><th class="r">จำนวนเงิน</th><th>สถานะ</th><th></th></tr></thead><tbody>${L.length?L.map(row).join(''):'<tr><td colspan="8" class="empty">ยังไม่มีใบเบิกค่าคอม / อินเซนทีฟของโครงการนี้</td></tr>'}</tbody></table></div>
  <div class="row" style="margin-top:8px"><button type="button" class="btn sm pri" data-a="kcNewPj">+ เบิกค่าคอม / อินเซนทีฟของโครงการนี้</button></div></section>`}
{const f=VIEWS.cost;VIEWS.cost=function(){if(S.sub.cost!=='com'||!P)return f.apply(this,arguments);
  const {html}=subTabs('cost',[['sum','สรุปงบประมาณ'],['plan','แผนงวดเงิน'],['bill','เบิกงวด'],['sub','ผู้รับเหมาช่วง'],['exp','ค่าใช้จ่ายอื่น']]);return html+kcPjPage()}}
const kcGoHr=id=>{S.sel.com=id;S.mode='co';S.ctab='hr';S.sub.hr='com';render();window.scrollTo(0,0);setTimeout(()=>{const d=document.querySelector('.kc-doc');if(d)d.scrollIntoView({block:'start'})},40)};
ACT.kcOpen=b=>kcGoHr(b.dataset.id);
ACT.kcNewPj=()=>{if(!P)return;kcEnsure();const L=CO().com,e=Object.assign(NEW.com(L),{id:uid(),proj:P.id});
  const Q=(CO().quotes||[]).find(q=>q.pj===P.id&&q.status==='won');if(Q){e.q=Q.id;try{e.base=Math.round(qCalc(Q).net*100)/100}catch(x){}}
  L.push(e);save();kcGoHr(e.id)};
