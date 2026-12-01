/* ---------- 4.99.101 subcontractor scope from the BOQ (user, 2026-12-01: "ดึงข้อมูลมาจากใบเสนอราคาเลยดีไหม") ----------
   โครงการ › งบและเบิกงวด › ผู้รับเหมาช่วง: a 📋 button in ขอบเขตงาน opens the project's BOQ lines (the quotation's lines the project was
   made from; the won quotation's when the BOQ is empty), grouped by work category. Ticking whole categories or single lines and pressing
   ใช้รายการนี้ fills the row's ขอบเขตงาน, หมวดงาน (when one category) and มูลค่าสัญญา = Σ qty × (labour, or material + labour). */
const SBS={};
function sbsItems(){const B=(P&&P.boq&&P.boq.items)||[];if(B.length)return {L:B,src:'BOQ ของโครงการ'};
  const Q=(CO().quotes||[]).filter(q=>q.pj===P.id).sort((a,b)=>(b.status==='won')-(a.status==='won'))[0];
  return Q?{L:(Q.items||[]).filter(i=>i.desc||i.head),src:`ใบเสนอราคา ${Q.no}`}:{L:[],src:''}}
const sbsAmt=(i,b)=>n(i.q)*(b==='ml'?n(i.m)+n(i.l):n(i.l));
{const f=gtable;gtable=function(base,rows,cols,o){
  if(base==='subs'&&Array.isArray(cols))cols=cols.map(c=>c.k!=='scope'||c.raw?c:{k:'scope',h:c.h,t:'calc',raw:1,tv:s=>s.scope||'',
    f:s=>`<td style="min-width:${c.w||220}px"><div style="display:flex;gap:4px;align-items:center"><input data-p="subs.${s.id}.scope" value="${esc(s.scope||'')}" aria-label="ขอบเขตงาน" style="flex:1;min-width:0"><button type="button" class="btn sm" data-a="sbsPick" data-id="${s.id}" title="เลือกขอบเขตงานจาก BOQ / ใบเสนอราคา" aria-label="เลือกขอบเขตงานจาก BOQ">📋</button></div></td>`});
  return f.call(this,base,rows,cols,o)}}
ACT.sbsPick=b=>{const s=P&&(P.subs||[]).find(x=>x.id===b.dataset.id);if(!s)return;const {L,src}=sbsItems();
  if(!L.length){toast('โครงการนี้ยังไม่มี BOQ หรือใบเสนอราคา');return}
  SBS.id=s.id;SBS.b=SBS.b||'l';const G=[...new Set(L.map(i=>i.g||''))];
  const grp=g=>{const I=L.filter(i=>(i.g||'')===g);return `<details class="sbs-g"${G.length<=3?' open':''}><summary><label><input type="checkbox" data-sg="${esc(g)}"${s.g&&s.g===g?' checked':''}> <b>${esc(gName(g))}</b></label><small>${I.length} รายการ · ค่าแรง ${fmt(sum(I,i=>sbsAmt(i,'l')))} · รวมของ ${fmt(sum(I,i=>sbsAmt(i,'ml')))}</small></summary>
    ${I.map(i=>`<label class="sbs-i"><input type="checkbox" data-si="${esc(i.id)}" data-ig="${esc(g)}"${s.g&&s.g===g?' checked':''}><span>${esc(itemName(i))}</span><small>${fmtq(i.q)} ${esc(i.unit||'')} · ค่าแรง ${fmt(sbsAmt(i,'l'))}</small></label>`).join('')}</details>`};
  dialog(`เลือกขอบเขตงานของ ${esc(s.name||'ผู้รับเหมาช่วง')}`,`<p class="hint" style="margin-top:0">จาก ${esc(src)} · ติ๊กทั้งหมวดหรือทีละรายการ</p>
    <div class="row" style="gap:14px;margin-bottom:8px"><b>มูลค่าสัญญาคิดจาก</b><label><input type="radio" name="sbsB" value="l"${SBS.b!=='ml'?' checked':''}> ค่าแรงอย่างเดียว</label><label><input type="radio" name="sbsB" value="ml"${SBS.b==='ml'?' checked':''}> ค่าของ + ค่าแรง</label></div>
    <div id="sbsList" class="sbs">${G.map(grp).join('')}</div><p style="margin:10px 0 0"><b>มูลค่าที่เลือก: <span id="sbsTot">0</span> บาท</b> <small class="muted">(ก่อน VAT · แก้ในตารางได้)</small></p>`,
    `<button type="button" class="btn pri" data-a="sbsPut">ใช้รายการนี้</button>`);if(typeof dlgWide==='function')dlgWide(true);
  const box=$('#dlg'),upd=()=>{SBS.b=(box.querySelector('[name="sbsB"]:checked')||{}).value||'l';const ids=new Set([...box.querySelectorAll('[data-si]:checked')].map(x=>x.dataset.si));
    $('#sbsTot').textContent=fmt(sum(L.filter(i=>ids.has(i.id)),i=>sbsAmt(i,SBS.b)))};
  box.querySelectorAll('[data-sg]').forEach(cb=>cb.onchange=()=>{box.querySelectorAll(`[data-ig="${CSS.escape(cb.dataset.sg)}"]`).forEach(x=>x.checked=cb.checked);upd()});
  box.querySelectorAll('[data-si]').forEach(cb=>cb.onchange=()=>{const g=cb.dataset.ig,all=[...box.querySelectorAll(`[data-ig="${CSS.escape(g)}"]`)],h=box.querySelector(`[data-sg="${CSS.escape(g)}"]`);
    if(h){h.checked=all.every(x=>x.checked);h.indeterminate=!h.checked&&all.some(x=>x.checked)}upd()});
  box.querySelectorAll('[name="sbsB"]').forEach(r=>r.onchange=upd);upd()};
ACT.sbsPut=()=>{const s=P&&(P.subs||[]).find(x=>x.id===SBS.id),box=$('#dlg');if(!s)return;const {L}=sbsItems();
  const ids=new Set([...box.querySelectorAll('[data-si]:checked')].map(x=>x.dataset.si)),I=L.filter(i=>ids.has(i.id));if(!I.length){toast('ยังไม่ได้ติ๊กรายการ');return}
  const G=[...new Set(I.map(i=>i.g||''))],whole=G.filter(g=>L.filter(i=>(i.g||'')===g).every(i=>ids.has(i.id)));
  // whole categories by name, single lines by their names
  const parts=[...whole.map(gName),...I.filter(i=>!whole.includes(i.g||'')).map(i=>[i.head||i.desc,i.head&&i.desc?i.desc:''].filter(Boolean).join(' '))];
  s.scope=parts.join(' + ').slice(0,400);if(G.length===1&&G[0])s.g=G[0];s.value=Math.round(sum(I,i=>sbsAmt(i,SBS.b))*100)/100;s.boqIds=[...ids];
  $('#dlg').close();save();render();toast(`ใส่ขอบเขตงาน ${I.length} รายการ มูลค่า ${fmt(s.value)} บาท`)};
document.head.insertAdjacentHTML('beforeend',`<style>
.sbs{max-height:56vh;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:4px 10px}
.sbs-g{border-bottom:1px solid var(--line);padding:6px 0}.sbs-g:last-child{border-bottom:0}
.sbs-g summary{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;cursor:pointer}.sbs-g summary small{color:var(--muted)}
.sbs-i{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:baseline;padding:3px 0 3px 22px;font-size:13.5px}.sbs-i small{color:var(--muted);white-space:nowrap}
</style>`);
