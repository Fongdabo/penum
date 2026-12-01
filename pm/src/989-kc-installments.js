/* ---------- 4.99.114 commission paid in instalments (user, 2026-12-01: "หักนะที่จ่ายให้เลือกใด้จะหักตามงวดหรืองวดสุดท้าย") ----------
   An outside payee's request (DB.co.com, payee 'ext') can be split into งวด (e.inst = [{id, amt, st 'wait'|'paid', paidAt}]).
   หัก ณ ที่จ่าย (e.whtMode): 'each' = whtp % of every instalment as it is paid; 'last' = nothing on the earlier ones and
   whtp % of the whole request on the last one. Accounting marks each instalment paid; the request becomes จ่ายแล้ว when all are.
   Paid instalments go into the project's costs and the withholding-tax list one by one (dated when paid). */
const kciOn=e=>!!e&&e.payee==='ext'&&Array.isArray(e.inst)&&e.inst.length>0;
// tax withheld on instalment i
function kciW(e,i){const r=n(e.whtp);if(!(r>0))return 0;const L=e.inst,x=L[i];if(!x)return 0;
  if(e.whtMode==='last')return i===L.length-1?Math.round((e.__tot!=null?e.__tot:kcCalc(e).amt)*r)/100:0;return Math.round(n(x.amt)*r)/100}
/* 4.99.122 (user: "อยากให้เลือกได้แบบนี้"): whoever may edit the request can also set จ่ายแล้ว/ยังไม่จ่าย on its
   instalments while it is still a draft (and a slip marks the instalment paid there too) */
const kciCanPay=e=>['ok','paid'].includes(e.status)&&(!me()||canAcc())||kcEdit(e);
function kciPanel(e){const ed=kcEdit(e),b=`co.com.${e.id}`,c=kcCalc(e),L=e.inst||[],tot=sum(L,x=>n(x.amt)),diff=Math.round((c.amt-tot)*100)/100,pay=kciCanPay(e);
  const head=`<div class="tv-pnh"><span class="tv-ic">🗓</span><b>แบ่งจ่ายเป็นงวด</b><small class="tv-fx" style="margin-left:auto">${L.length?`${L.filter(x=>x.st==='paid').length}/${L.length} งวดจ่ายแล้ว`:'จ่ายครั้งเดียว ถ้าจะแบ่งจ่ายกด + เพิ่มงวด'}</small></div>`;
  const mode=n(e.whtp)>0?`<div class="row kci-m"><b>หัก ณ ที่จ่าย ${fmtq(e.whtp)}%</b>${[['each','หักทุกงวดที่จ่าย'],['last','หักครั้งเดียวที่งวดสุดท้าย']].map(([v,l])=>`<label><input type="radio" name="kciM-${e.id}" data-p="${b}.whtMode" value="${v}"${(e.whtMode||'each')===v?' checked':''}${ed?'':' disabled'}> ${l}</label>`).join('')}</div>`:'';
  if(!L.length)return `<div class="tv-pn kci" style="margin-top:12px">${head}${ed?`<div class="row" style="gap:8px"><button type="button" class="btn sm" data-a="kciAdd" data-id="${e.id}">+ เพิ่มงวด</button><button type="button" class="btn sm" data-a="kciEq" data-id="${e.id}">แบ่งเท่า ๆ กัน…</button></div>`:''}</div>`;
  const rows=L.map((x,i)=>{const w=kciW(e,i),ok=x.st==='paid';
    return `<tr><td>งวดที่ ${i+1}</td><td class="r">${ed?`<input class="r" inputmode="decimal" data-t="num" data-p="${b}.inst.${x.id}.amt" value="${x.amt===''||x.amt==null?'':esc(x.amt)}" aria-label="ยอดงวดที่ ${i+1}">`:fmt(n(x.amt),2)}</td>
      <td class="r">${w?fmt(w,2):'–'}</td><td class="r"><b>${fmt(n(x.amt)-w,2)}</b></td>
      <td>${pay?`<select class="sps ${ok?'ok':'wait'}" data-p="${b}.inst.${x.id}.st" aria-label="สถานะงวดที่ ${i+1}"><option value="wait"${ok?'':' selected'}>ยังไม่จ่าย</option><option value="paid"${ok?' selected':''}>จ่ายแล้ว</option></select>`:`<span class="pill ${ok?'ok':''}">${ok?'จ่ายแล้ว':'ยังไม่จ่าย'}</span>${!ok&&x.slip?`<small class="muted kci-wt">มีสลิปแล้ว · เป็นจ่ายแล้วเองเมื่อใบนี้อนุมัติครบ</small>`:''}`}${ok&&x.paidAt?`<small class="muted" style="display:block">${thD(x.paidAt)}</small>`:''}${typeof slipCell==='function'&&(pay||ed||x.slip)?`<div style="margin-top:4px">${slipCell({id:`${e.id}~${x.id}`,slip:x.slip},'kci')}</div>`:''}</td>
      <td style="white-space:nowrap"><button type="button" class="btn sm" data-a="print" data-k="comi" data-id="${e.id}~${x.id}" title="พิมพ์ใบเบิกเฉพาะงวดที่ ${i+1}" aria-label="พิมพ์ใบเบิกงวดที่ ${i+1}">🖨</button>${ed?` <button type="button" class="btn sm ghost" data-a="kciDel" data-id="${e.id}" data-k="${x.id}" aria-label="ลบงวดที่ ${i+1}">✕</button>`:''}</td></tr>`}).join('');
  return `<div class="tv-pn kci" style="margin-top:12px">${head}${mode}<div class="tw"><table><thead><tr><th>งวด</th><th class="r">ยอดงวด</th><th class="r">หัก ณ ที่จ่าย</th><th class="r">จ่ายสุทธิ</th><th>สถานะ</th><th></th></tr></thead><tbody>${rows}</tbody>
    <tfoot><tr><th>รวม</th><th class="r">${fmt(tot,2)}</th><th class="r">${fmt(sum(L,(x,i)=>kciW(e,L.indexOf(x))),2)}</th><th class="r">${fmt(tot-sum(L,x=>kciW(e,L.indexOf(x))),2)}</th><th colspan="2"></th></tr>${(()=>{const pd=sum(L.filter(x=>x.st==='paid'),x=>n(x.amt));return `<tr class="kci-pl"><th>จ่ายแล้ว</th><th class="r">${fmt(pd,2)}</th><th colspan="2" class="r">คงเหลือ</th><th class="r" colspan="2" style="text-align:left"><b>${fmt(c.amt-pd,2)}</b> บาท</th></tr>`})()}</tfoot></table></div>
    ${diff?`<p class="kci-warn">ยอดรวมทุกงวด${diff>0?'ยังขาด':'เกิน'}ยอดเบิก ${fmt(Math.abs(diff),2)} บาท</p>`:''}${ed?`<div class="row" style="gap:8px;margin-top:6px"><button type="button" class="btn sm" data-a="kciAdd" data-id="${e.id}">+ เพิ่มงวด</button><button type="button" class="btn sm" data-a="kciEq" data-id="${e.id}">แบ่งเท่า ๆ กัน…</button></div>`:''}</div>`}
{const f=kcEditor;kcEditor=function(e){const h=f.apply(this,arguments);if(!e||e.payee!=='ext')return h;return h.replace('<div class="tv-sum">',kciPanel(e)+'<div class="tv-sum">')}}
const kciGet=b=>(CO().com||[]).find(x=>x.id===b.dataset.id);
ACT.kciAdd=b=>{const e=kciGet(b);if(!e||!kcEdit(e))return;const L=e.inst=e.inst||[],left=Math.round((kcCalc(e).amt-sum(L,x=>n(x.amt)))*100)/100;
  L.push({id:uid(),amt:left>0?left:'',st:'wait'});if(!e.whtMode)e.whtMode='each';save();render()};
ACT.kciEq=b=>{const e=kciGet(b);if(!e||!kcEdit(e))return;const a=kcCalc(e).amt;if(!(a>0)){toast('ใส่ยอดเบิกก่อน');return}
  const k=Math.round(n(prompt('แบ่งจ่ายกี่งวด',String((e.inst||[]).length||2))));if(!(k>=1&&k<=24))return;
  const one=Math.floor(a/k*100)/100;e.inst=Array.from({length:k},(_,i)=>({id:uid(),amt:i<k-1?one:Math.round((a-one*(k-1))*100)/100,st:'wait'}));if(!e.whtMode)e.whtMode='each';save();render()};
ACT.kciDel=b=>{const e=kciGet(b);if(!e||!kcEdit(e))return;e.inst=(e.inst||[]).filter(x=>x.id!==b.dataset.k);save();render()};
// marking instalments paid; all paid → the request is paid (dated by the last one)
HOOK.push(p=>{const m=/^co\.com\.([^.]+)\.inst\.([^.]+)\.st$/.exec(p);if(!m)return;const e=(CO().com||[]).find(x=>x.id===m[1]);if(!e)return;const x=(e.inst||[]).find(y=>y.id===m[2]);if(!x)return;
  if(x.st==='paid')x.paidAt=x.paidAt||today();else delete x.paidAt;
  const all=e.inst.every(y=>y.st==='paid');
  if(all&&e.status==='ok'){kcLog(e,'ok');e.status='paid';e.paidAt=e.inst.map(y=>y.paidAt).sort().pop();e.payBy=whoName();toast(`จ่ายครบทุกงวดแล้ว · ${e.no} เป็นจ่ายแล้ว`)}
  else if(!all&&e.status==='paid'){e.status='ok';delete e.paidAt}});
// accounting's "บันทึกจ่ายเงิน" on a split request pays the instalments still open
{const f=kcAdvance;kcAdvance=function(e){if(kciOn(e)&&e.status==='ok'){const t=today();e.inst.forEach(x=>{if(x.st!=='paid'){x.st='paid';x.paidAt=t}})}return f.apply(this,arguments)}}
/* 4.99.121 (user: "แนบสลิป ทำไมยังขึ้นยังไม่จ่าย"): a slip attached while the request waits for approval marks its
   instalment paid as soon as the request is approved (ACC step), dated that day */
{const f=kcAdvance;kcAdvance=function(e){const r=f.apply(this,arguments);if(kciOn(e)&&e.status==='ok'){const t=today();
  e.inst.forEach(x=>{if(x.slip&&x.st!=='paid'){x.st='paid';x.paidAt=t;HOOK.forEach(h=>h(`co.com.${e.id}.inst.${x.id}.st`,'paid'))}})}return r}}
// project costs: one row per paid instalment instead of one per paid request
{const f=kcSync;kcSync=function(){f.apply(this,arguments);const L=(DB.co.com||[]).filter(e=>e.proj&&kciOn(e));if(!L.length)return;
  Object.values(DB.projects).forEach(p=>{if(!p.costs)return;const ids=new Set(L.filter(e=>e.proj===p.id).map(e=>e.id));
    const keep=p.costs.filter(c=>!(c.com&&ids.has(c.com))),add=[];
    L.filter(e=>e.proj===p.id&&e.status!=='no').forEach(e=>e.inst.forEach((x,i)=>{if(x.st!=='paid')return;
      add.push({id:`kc-${e.id}-${x.id}`,com:e.id,inst:x.id,date:x.paidAt||e.date,g:'',desc:`${kcKind(e)} ${kcName(e)} งวดที่ ${i+1}/${e.inst.length}`.trim(),who:kcName(e),amt:n(x.amt),ref:e.no,vat:false,whtp:0,tax:e.idno||'',ent:e.ent||'ind'})}));
    const old=p.costs.filter(c=>c.com&&ids.has(c.com)),same=old.length===add.length&&old.every((c,i)=>c.id===add[i].id&&c.amt===add[i].amt&&c.date===add[i].date);
    if(!same)p.costs=[...keep,...add]})}}
// withholding tax: by instalment, in the month each one was paid
{const f=whtRows;whtRows=function(m){const R=f.apply(this,arguments).filter(r=>!(r&&r.x&&(r.kind==='com'&&kciOn(r.x)||r.kind==='costs'&&r.x.inst)));
  (CO().com||[]).filter(e=>kciOn(e)&&n(e.whtp)>0).forEach(e=>e.inst.forEach((x,i)=>{if(x.st!=='paid'||ym(x.paidAt||'')!==m)return;const w=kciW(e,i);if(!w)return;
    R.push({x:e,p:e.proj&&DB.projects[e.proj]||KCPJ,kind:'com',date:x.paidAt,who:e.name||'',tax:e.idno||'',addr:e.addr||'',ent:e.ent||'ind',what:e.kind==='inc'?KCI40:KC40,
      a:e.whtMode==='last'?kcCalc(e).amt:n(x.amt),rate:n(e.whtp),w,inst:i+1})}));
  return R.sort((a,b)=>String(a.date).localeCompare(String(b.date)))}}
// the request's printout lists the instalments
{const f=PRINT.com;PRINT.com=function(id){const h=f.apply(this,arguments),e=(CO().com||[]).find(x=>x.id===id);if(!kciOn(e))return h;
  const L=e.inst,t=`<table class="kci-p" style="width:100%;border-collapse:collapse;margin:8px 0;font-size:12.5px"><thead><tr>${['งวด','ยอดงวด','หัก ณ ที่จ่าย','จ่ายสุทธิ','สถานะ'].map((x,i)=>`<th style="border:1px solid #888;padding:3px 6px;width:${['22%','20%','18%','18%','22%'][i]};${i&&i<4?'text-align:right':''}">${x}</th>`).join('')}</tr></thead><tbody>${L.map((x,i)=>{const w=kciW(e,i);const cur=e.__cur===x.id,bs=cur?'font-weight:700;background:#fff6d6;-webkit-print-color-adjust:exact;print-color-adjust:exact;':'';return `<tr style="${bs}"><td style="border:1px solid #888;padding:3px 6px">งวดที่ ${i+1}</td><td style="border:1px solid #888;padding:3px 6px;text-align:right">${fmt(n(x.amt),2)}</td><td style="border:1px solid #888;padding:3px 6px;text-align:right">${w?fmt(w,2):'–'}</td><td style="border:1px solid #888;padding:3px 6px;text-align:right">${fmt(n(x.amt)-w,2)}</td><td style="border:1px solid #888;padding:3px 6px">${x.st==='paid'?'จ่ายแล้ว '+thD(x.paidAt)+(cur?' ◀ งวดนี้':''):cur?'◀ เบิกงวดนี้':'ยังไม่จ่าย'}</td></tr>`}).join('')}</tbody></table>${(()=>{const T=e.__tot!=null?e.__tot:kcCalc(e).amt,ci=L.findIndex(x=>x.id===e.__cur),td='border:1px solid #888;padding:3px 6px;text-align:right',th='border:1px solid #888;padding:3px 6px;text-align:left;background:#f3f6f8;width:50%';
      const R=ci>=0?(()=>{const before=sum(L.slice(0,ci).filter(x=>x.st==='paid'),x=>n(x.amt)),cur=n(L[ci].amt);return [['ยอดเบิกทั้งหมด',T],['จ่ายแล้วก่อนงวดนี้',before],[`งวดนี้ (งวดที่ ${ci+1})`,cur],['คงเหลือหลังจ่ายงวดนี้',T-before-cur]]})()
        :(()=>{const pd=sum(L.filter(x=>x.st==='paid'),x=>n(x.amt));return [['ยอดเบิกทั้งหมด',T],['จ่ายแล้ว',pd],['คงเหลือ',T-pd]]})();
      return `<table style="width:60%;margin:0 0 6px auto;border-collapse:collapse;font-size:12.5px"><tbody>${R.map(([l,v],j)=>`<tr${j===R.length-1?' style="font-weight:700"':''}><th style="${th}">${l}</th><td style="${td}">${fmt(v,2)} บาท</td></tr>`).join('')}</tbody></table>`})()}
    <p style="font-size:12px;margin:0 0 6px">หัก ณ ที่จ่าย: ${e.whtMode==='last'?'หักครั้งเดียวที่งวดสุดท้าย คิดจากยอดเบิกทั้งหมด':'หักทุกงวดที่จ่าย'}</p>`;
  return h.replace('<div class="kcp-sg">',`<b style="display:block;margin-top:8px">แบ่งจ่าย ${L.length} งวด</b>${t}<div class="kcp-sg">`)}}
document.head.insertAdjacentHTML('beforeend',`<style>
.kci .tw table input{max-width:130px}.kci-m{gap:14px;margin:0 0 8px;flex-wrap:wrap}.kci-m label{display:flex;gap:6px;align-items:center;white-space:nowrap}.kci-m input[type=radio]{width:16px!important;height:16px!important;min-width:0;margin:0;padding:0;flex:none}
.kci-wt{display:block;font-size:12px;margin-top:3px;max-width:180px;white-space:normal}.kci-warn{margin:6px 0 0;color:var(--warn-c,#c98a00);font-size:13px}
</style>`);
/* 4.99.115 (user: "กรณีใส่จำนวนเงินให้ % ขึ้นออโต้ ถ้าใส่ % เงินก็ขึ้นออโต้เหมือนกัน"): อัตรา % and จำนวนเงิน fill each other from ยอดฐาน */
HOOK.push(p=>{const m=/^co\.com\.([^.]+)\.(pct|amt|base|q)$/.exec(p);if(!m)return;const e=(CO().com||[]).find(x=>x.id===m[1]);if(!e)return;
  const b=n(e.base),r2=v=>Math.round(v*100)/100;
  const byAmt=()=>{if(b>0)e.pct=e.amt===''?'':Math.round(n(e.amt)/b*1e6)/1e4;e.ax=1};
  if(m[2]==='amt'){e.lk='amt';byAmt()}
  else if(m[2]==='pct'){e.lk='pct';if(n(e.pct)>0&&b>0){e.amt=r2(b*n(e.pct)/100);e.ax=1}}
  /* 4.99.121 (user: "เลข % ไม่ขึ้น"): จำนวนเงิน typed before ยอดฐาน left อัตรา empty; a new ยอดฐาน now keeps whichever
     of the two was typed last and works out the other one */
  else if(e.lk==='amt'||(!(n(e.pct)>0)&&n(e.amt)>0))byAmt();
  else if(n(e.pct)>0&&b>0){e.amt=r2(b*n(e.pct)/100);e.ax=1}});
/* 4.99.116 (user: "ให้เลือกได้ด้วยว่าจะเบิกงวดไหน"): 🖨 on each instalment prints the request for that instalment only:
   its amount, the tax withheld on it, its net and the receipt line, with the instalment table marking it. */
PRINT.comi=key=>{const [id,iid]=String(key).split('~'),C=CO(),e=(C.com||[]).find(x=>x.id===id);if(!kciOn(e))return '';const i=e.inst.findIndex(x=>x.id===iid),x=e.inst[i];if(!x)return '';
  const w=kciW(e,i),tmp=Object.assign({},e,{id:'__kci',amt:n(x.amt),pct:'',ax:1,__w:w,__tot:kcCalc(e).amt,__cur:x.id,whtp:w?e.whtp:0,paidAt:x.st==='paid'?x.paidAt:'',payBy:x.st==='paid'?e.payBy:'',slip:x.slip||null});
  C.com.push(tmp);let h='';try{h=PRINT.com('__kci')}finally{C.com.splice(C.com.indexOf(tmp),1)}
  const tag=` งวดที่ ${i+1}/${e.inst.length}`;
  if(e.whtMode==='last'&&n(e.whtp)>0)h=h.replace(/หัก ณ ที่จ่าย [\d.]+% \((ภ\.ง\.ด\.\d+)\)/,(m,f)=>w?`หัก ณ ที่จ่าย ${fmtq(e.whtp)}% ของยอดเบิกทั้งหมด ${fmt(kcCalc(e).amt,2)} (${f})`:'หัก ณ ที่จ่าย (หักครั้งเดียวที่งวดสุดท้าย)');
  return h.replace('</h1>',`<span style="font-size:15px;font-weight:600">${tag}</span></h1>`).replace(/data-doc-name="([^"]*)"/,(m,a)=>`data-doc-name="${a}${tag}"`)};
/* 4.99.124 (user: "เลข % ยังไม่ขึ้นอัตโนมัติเลย"): a request whose ยอดฐาน and จำนวนเงิน were typed before 4.99.121
   still had อัตรา empty, since nothing changed after the update. Opening it now works out the % from the amount. */
{const f=kcEditor;kcEditor=function(e){if(e&&kcEdit(e)&&!(n(e.pct)>0)&&n(e.amt)>0&&n(e.base)>0){e.pct=Math.round(n(e.amt)/n(e.base)*1e6)/1e4;e.ax=1;e.lk=e.lk||'amt';save()}return f.apply(this,arguments)}}
