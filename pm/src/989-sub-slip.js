/* ---------- 4.99.113 transfer slips (user, 2026-12-01: "เพิ่มช่องแนบหลักฐานการโอนด้วยนะ" · "ทั้ง 2เลย") ----------
   A transfer slip (picture or PDF, IndexedDB 'sbk-…', in photoKeys 280) on each subcontractor payment (P.spay x.slip, under สถานะ)
   and on each commission / incentive request (DB.co.com e.slip, above the buttons). It uses 989-sub-bank's file actions
   (sbkAdd / sbkView / sbkDel with data-f="slip") and prints first on the voucher's attachment page (spvAtt).
   Attaching a slip to a payment still marked ยังไม่จ่าย marks it จ่ายแล้ว. */
SBK_F.push(['slip','สลิปโอนเงิน','🧾']);
// the subcontractor table and the commission's own file box keep showing only the bankbook and the ID card
{const f=sbkFileCell;sbkFileCell=function(){const i=SBK_F.findIndex(x=>x[0]==='slip'),r=i>=0?SBK_F.splice(i,1):[];try{return f.apply(this,arguments)}finally{SBK_F.push(...r)}}}
{const f=sbkRead;sbkRead=function(c,id,fld){if(fld!=='slip')return f.apply(this,arguments);
  // 4.99.118 (user: "เพิ่มช่องแนบหลักฐานไหม"): a slip on a commission instalment marks that instalment paid
  if(c==='kci'){const k=String(id).split('~').pop(),e=(CO().com||[]).find(x=>(x.inst||[]).some(y=>y.id===k)),i=e&&e.id,x=e&&e.inst.find(y=>y.id===k);
    if(x&&x.st!=='paid'&&typeof kciCanPay==='function'&&kciCanPay(e)){x.st='paid';HOOK.forEach(f=>f(`co.com.${i}.inst.${k}.st`,'paid'));save();render();toast('แนบสลิปแล้ว · งวดนี้เป็นจ่ายแล้ว')}return}
  if(c==='spay'&&P){const x=(P.spay||[]).find(y=>y.id===id);if(x&&x.st==='wait'){x.st='paid';x.paidAt=today();save();render();toast('แนบสลิปแล้ว · เปลี่ยนสถานะเป็นจ่ายแล้ว')}}}}
function slipCell(r,c){const x=r&&r.slip;
  if(!x||!x.k)return `<button type="button" class="btn sm slip-add" data-a="sbkAdd" data-c="${c}" data-id="${r.id}" data-f="slip" title="แนบสลิป / หลักฐานการโอนเงิน (รูปหรือ PDF)">+ 🧾 สลิปโอน</button>`;
  const pic=/^image\//.test(x.type||'');
  return `<span class="sbk-f slip-f"><button type="button" class="sbk-v" data-a="sbkView" data-c="${c}" data-id="${r.id}" data-f="slip" title="สลิปโอนเงิน · ${esc(x.name||'')} · แนบเมื่อ ${esc(thDL(x.date))}">${pic?`<img data-ph="${esc(x.k)}" alt="สลิปโอนเงิน">`:'<i>📄</i>'}<small>🧾 สลิปโอน</small></button><button type="button" class="x" data-a="sbkDel" data-c="${c}" data-id="${r.id}" data-f="slip" aria-label="ลบสลิปโอนเงิน">✕</button></span>`}
// payments: under the สถานะ select (drawn by 989-sub-pay-status.js, which calls slipCell)
// commission requests: a row above the buttons
{const f=kcEditor;kcEditor=function(e){const h=f.apply(this,arguments);if(!e)return h;
  return h.replace('<div class="tv-act">',`<div class="slip-row"><b>หลักฐานการโอนเงิน</b>${slipCell(e,'com')}<small class="muted">${e.payee==='staff'?'จ่ายพร้อมเงินเดือน แนบสลิปได้ถ้าโอนแยก':'แนบตอนโอนเงินให้ผู้รับแล้ว · พิมพ์ต่อท้ายใบเบิก'}</small></div><div class="tv-act">`)}}
document.head.insertAdjacentHTML('beforeend',`<style>
.slip-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:10px 0 4px;padding:8px 10px;border:1px dashed var(--line);border-radius:10px}
.slip-f .sbk-v img{width:44px;height:44px}
</style>`);
