/* ---------- 4.99.111 paid / not yet paid on subcontractor payments (user, 2026-12-01: "เพิ่มช่ออัพเดทจ่ายหรือยังไม่จ่ายด้วย") ----------
   Each row of การจ่ายเงินผู้รับเหมาช่วง (P.spay) gets สถานะ: ยังไม่จ่าย (x.st 'wait') or จ่ายแล้ว (x.paidAt = the day it was marked).
   Rows made before this have no x.st and count as paid. New rows start as ยังไม่จ่าย. Not-yet-paid rows stay out of the
   subcontractor's จ่ายแล้ว / คงเหลือ and out of the withholding-tax list (tax is withheld when the money goes out). */
const spsPaid=x=>!!x&&x.st!=='wait';
{const f=NEW.spay;NEW.spay=function(){const x=f.apply(this,arguments);x.st='wait';return x}}
HOOK.push((p,v)=>{const m=/^spay\.([^.]+)\.st$/.exec(p);if(!m||!P)return;const x=(P.spay||[]).find(y=>y.id===m[1]);if(!x)return;
  if(x.st==='wait')delete x.paidAt;else{x.st='paid';x.paidAt=x.paidAt||today()}});
{const f=gtable;gtable=function(base,rows,cols,o){
  if(base==='spay'&&Array.isArray(cols)&&!cols.some(c=>c.sps)){const st={sps:1,h:'สถานะ',t:'calc',raw:1,tv:x=>spsPaid(x)?'จ่ายแล้ว':'ยังไม่จ่าย',
      f:x=>{const ok=spsPaid(x);return `<td style="min-width:128px"><select class="sps ${ok?'ok':'wait'}" data-p="spay.${x.id}.st" aria-label="สถานะการจ่าย"><option value="wait"${ok?'':' selected'}>ยังไม่จ่าย</option><option value="paid"${ok?' selected':''}>จ่ายแล้ว</option></select>${ok&&x.paidAt?`<small class="muted" style="display:block">${thD(x.paidAt)}</small>`:''}${typeof slipCell==='function'?`<div style="margin-top:4px">${slipCell(x,'spay')}</div>`:''}</td>`}};
    const i=cols.findIndex(c=>c.k==='desc');cols=cols.slice();cols.splice(i>=0?i+1:cols.length,0,st)}
  if(base==='subs'&&Array.isArray(cols)&&P){const pd=s=>sum((P.spay||[]).filter(x=>x.sub===s.id&&spsPaid(x)),x=>n(x.amt)),wt=s=>sum((P.spay||[]).filter(x=>x.sub===s.id&&!spsPaid(x)),x=>n(x.amt));
    cols=cols.map(c=>c.h==='จ่ายแล้ว'&&c.t==='calc'?Object.assign({},c,{f:s=>fmt(pd(s))+(wt(s)?`<small class="muted" style="display:block">รอจ่าย ${fmt(wt(s))}</small>`:''),tv:s=>fmt(pd(s)),sum:pd})
      :c.h==='คงเหลือ'&&c.t==='calc'?Object.assign({},c,{f:s=>fmt(n(s.value)-pd(s)),tv:s=>fmt(n(s.value)-pd(s))}):c)}
  let h=f.call(this,base,rows,cols,o);
  if(base==='spay'&&Array.isArray(rows)){const W=rows.filter(x=>!spsPaid(x));if(W.length)h=`<p class="sps-sum">ยังไม่จ่าย <b>${W.length}</b> งวด · ยอดจ่ายสุทธิ <b>${fmt(sum(W,x=>payCalc(x).net),2)}</b> บาท</p>`+h}
  return h}}
{const f=whtRows;whtRows=function(){return f.apply(this,arguments).filter(r=>!(r&&r.kind==='spay'&&r.x&&!spsPaid(r.x)))}}
document.head.insertAdjacentHTML('beforeend',`<style>
select.sps{font-weight:600;border-radius:999px;padding:3px 10px}
select.sps.ok{color:var(--ok-c,#1e8e5a);border-color:color-mix(in srgb,var(--ok-c,#1e8e5a) 50%,transparent)}
select.sps.wait{color:var(--warn-c,#c98a00);border-color:color-mix(in srgb,var(--warn-c,#c98a00) 60%,transparent)}
.sps-sum{margin:0 0 6px;padding:6px 10px;border-radius:8px;background:color-mix(in srgb,var(--warn-c,#c98a00) 12%,transparent);font-size:13.5px}
</style>`);
