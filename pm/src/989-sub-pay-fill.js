/* ---------- 4.99.103 subcontractor payment rows fill themselves (user, 2026-12-01: "การเบิกเงินไม่มีช่องใส่ตัวเลขเงิน") ----------
   The amount box was there but hard to see in the dark look. In การจ่ายเงินผู้รับเหมาช่วง (P.spay):
   - picking the subcontractor (or adding a row) fills an empty amount with what is left of the contract (value − other payments),
     an empty งวด with "งวดที่ N", and turns VAT off for an individual (บุคคลธรรมดา has no VAT);
   - the amount box has a visible frame and a placeholder. */
// what was filled in is remembered (x.afA / x.afD) so picking another subcontractor replaces it, but never what was typed
function spfFill(x,L){const s=P&&(P.subs||[]).find(y=>y.id===x.sub);if(!s)return;L=L||P.spay||[];const mine=L.filter(y=>y.sub===s.id&&y!==x);
  if(x.afA!=null&&n(x.amt)===n(x.afA))x.amt=0;if(x.afD!=null&&x.desc===x.afD)x.desc='';
  if(!n(x.amt)){const left=Math.round((n(s.value)-sum(mine,y=>n(y.amt)))*100)/100;if(left>0){x.amt=left;x.afA=left}else delete x.afA}
  if(!String(x.desc||'').trim()){x.desc=`งวดที่ ${mine.length+1}`;x.afD=x.desc}
  if(s.ent==='ind')x.vat=false}
{const f=NEW.spay;NEW.spay=function(arr){const x=f.apply(this,arguments);try{spfFill(x,arr)}catch(e){}return x}}
HOOK.push(p=>{const m=/^spay\.([^.]+)\.sub$/.exec(p);if(!m||!P)return;const x=(P.spay||[]).find(y=>y.id===m[1]);if(x)spfFill(x)});
{const f=gtable;gtable=function(base,rows,cols,o){if(base==='spay'){o=Object.assign({},o||{});o.cls=((o.cls||'')+' spf-t').trim()}
  let h=f.call(this,base,rows,cols,o);if(base==='spay')h=h.replace(/(<input class="r" inputmode="decimal" data-p="spay\.[^."]+\.amt" data-t="num" value=")0(")/g,'$1$2 placeholder="ใส่ยอดเงิน"');return h}}
document.head.insertAdjacentHTML('beforeend',`<style>
.spf-t input[data-p$=".amt"]{border:1.5px solid var(--accent,#2aa6c4)!important;border-radius:8px;background:var(--card,transparent);font-weight:600;min-width:110px}
.spf-t input[data-p$=".amt"]::placeholder{color:var(--accent,#2aa6c4);opacity:.8;font-weight:500}
</style>`);
