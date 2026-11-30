/* ---------- 4.99.96 แบบฟอร์ม "BOQ สรุป 3 ระดับ" (user, 2026-11-30, งานวงศ์เอก: "ทำฟร้อมคล้ายๆของเขา... เป็นฟร้อมของเรา", then
   "หน้าฟร้อมไม่เหมือนที่คุณส่ง PDF") ----------
   The layout of a consultant's BOQ form: page 1 sums the work by system (material, labour, total) above the extras, VAT, terms and
   signatures; then one summary page per system lists its sections; then each system's lines with material and labour per unit and in total.
   A section named "<system> <no> <name>" ("ปรับอากาศ 4 Air Handling Unit", as BOQ imports and live sends name them) belongs to <system>;
   any other section is a system of its own. Built over the ORIEN Modern print (981 qmPrint): its header, totals box, terms and signatures stay. */
const B3_RX=/^(.+?)\s+(\d+(?:\.\d+)*)\.?\s+(.+)$/;
const b3Sec=g=>{const s=gName(g),m=s.match(B3_RX);return m?{sys:m[1].trim(),no:m[2],nm:m[3].trim()}:{sys:s,no:'',nm:s}};
// systems in the order their first section appears; each with its sections, and each section with its lines
function b3Tree(Q){const S=[],byS={},byG={};
  Q.items.forEach(i=>{let G=byG[i.g];if(!G){const x=b3Sec(i.g);let Y=byS[x.sys];if(!Y){Y=byS[x.sys]={nm:x.sys,secs:[],m:0,l:0,t:0};S.push(Y)}
      G=byG[i.g]={g:i.g,no:x.no||String(Y.secs.length+1),nm:x.nm,items:[],m:0,l:0,t:0,Y};Y.secs.push(G)}
    const L=qLine(Q,i);G.items.push([i,L]);G.m+=L.mt;G.l+=L.lt;G.t+=L.t;G.Y.m+=L.mt;G.Y.l+=L.lt;G.Y.t+=L.t});
  return S}
const B3_CSS=`<style>
#print .qm table.b3{width:100%;border-collapse:collapse;table-layout:fixed;font-size:9.6px;margin:0 0 10px;font-variant-numeric:tabular-nums}
#print .qm table.b3 th{background:var(--qn);color:#fff;font-weight:600;text-align:center;vertical-align:middle;padding:4px 4px;border:1px solid rgba(255,255,255,.25);line-height:1.3}
#print .qm table.b3 td{padding:3px 4px;border:1px solid var(--ql);vertical-align:top;line-height:1.35;background:#fff}
#print .qm table.b3 .r{text-align:right;white-space:nowrap}#print .qm table.b3 .c{text-align:center}
#print .qm table.b3 tr.sh td{background:var(--qs);font-weight:700;color:var(--qn)}
#print .qm table.b3 tr.st td{background:var(--qs);font-weight:700}
#print .qm table.b3 tr.tt td{background:var(--qn);color:#fff;font-weight:700;border-color:var(--qn)}
#print .qm table.b3 tr.hd td{font-weight:600;font-style:italic;color:var(--qn)}
#print .qm table.b3 thead{display:table-header-group}#print .qm table.b3 tr{break-inside:avoid}
#print .qm table.b3.dt{font-size:8.6px}#print .qm table.b3.dt td{padding:2px 3px}
#print .qm .b3-h{margin:4px 0 6px;padding:6px 10px;border-radius:8px;background:linear-gradient(120deg,var(--qn),var(--qt));color:#fff;break-after:avoid}
#print .qm .b3-h b{font-size:13px}#print .qm .b3-h small{display:block;font-size:9.5px;opacity:.85}
</style>`;
function b3Print(Q,bq){const h=qmPrint(Q,bq),C=CO(),L=qmLang(Q),EN=L==='en',S=b3Tree(Q);
  const t=(th,en)=>L==='en'?en:L==='th'?th:`${th}<i class="en il">${en}</i>`,M=v=>Math.abs(v)<0.005?'-':fmt(v,2),U=v=>Math.abs(v)<0.005?'-':fmt(v,2),t2=(th,en)=>L==='en'?en:th;
  const pj=[Q.title,Q.pname].filter(Boolean).map(esc).join(' · '),no=esc(Q.no||'');
  const hd=(a,b)=>`<div class="b3-h"><b>${a}</b><small>${[pj,no].filter(Boolean).join(' · ')}${b?' · '+b:''}</small></div>`;
  const cg5=`<colgroup><col style="width:7%"><col style="width:45%"><col style="width:16%"><col style="width:16%"><col style="width:16%"></colgroup>`;
  const th5=`<thead><tr><th>${t('ลำดับ','No.')}</th><th>${t('รายการ','Description')}</th><th>${t('ค่าวัสดุ','Material')}</th><th>${t('ค่าแรง','Labour')}</th><th>${t('รวม (บาท)','Amount')}</th></tr></thead>`;
  const tot=(lb,o,n0)=>`<tr class="tt"><td colspan="${n0}" class="r">${lb}</td><td class="r">${M(o.m)}</td><td class="r">${M(o.l)}</td><td class="r">${M(o.t)}</td></tr>`;
  const all=S.reduce((a,Y)=>({m:a.m+Y.m,l:a.l+Y.l,t:a.t+Y.t}),{m:0,l:0,t:0});
  // page 1: one row per system
  const p1=`<table class="b3">${cg5}${th5}<tbody>${S.map((Y,k)=>`<tr><td class="c">${k+1}</td><td>${esc(Y.nm)}</td><td class="r">${M(Y.m)}</td><td class="r">${M(Y.l)}</td><td class="r"><b>${M(Y.t)}</b></td></tr>`).join('')}
    ${tot(t('รวมราคางานระบบ','Total of all systems'),all,2)}</tbody></table>`;
  // one summary page per system: its sections
  const sum=S.map((Y,k)=>`<div style="page-break-before:always"></div>${hd(`${t('สรุปราคา','Summary')} · ${esc(Y.nm)}`,'')}<table class="b3">${cg5}${th5}<tbody>
    ${Y.secs.map(G=>`<tr><td class="c">${esc(G.no)}</td><td>${esc(G.nm)}</td><td class="r">${M(G.m)}</td><td class="r">${M(G.l)}</td><td class="r"><b>${M(G.t)}</b></td></tr>`).join('')}
    ${tot(`${t('รวม','Total')} ${esc(Y.nm)}`,Y,2)}</tbody></table>`).join('');
  // each system's lines: quantity, unit, material and labour per unit and in total
  const cgD=`<colgroup><col style="width:5.5%"><col style="width:29%"><col style="width:6.5%"><col style="width:5.5%"><col style="width:8.5%"><col style="width:9.5%"><col style="width:8%"><col style="width:9%"><col style="width:8.5%"><col style="width:10%"></colgroup>`;
  const thD=`<thead><tr><th rowspan="2">${t2('ลำดับ','No.')}</th><th rowspan="2">${t2('รายการ','Description')}</th><th rowspan="2">${t2('จำนวน','Qty')}</th><th rowspan="2">${t2('หน่วย','Unit')}</th>
    <th colspan="2">${t2('ค่าวัสดุ','Material')}</th><th colspan="2">${t2('ค่าแรง','Labour')}</th><th colspan="2">${t2('รวม','Total')}</th></tr>
    <tr><th>${t2('ต่อหน่วย','Unit')}</th><th>${t2('รวม','Amount')}</th><th>${t2('ต่อหน่วย','Unit')}</th><th>${t2('รวม','Amount')}</th><th>${t2('ต่อหน่วย','Unit')}</th><th>${t2('รวม','Amount')}</th></tr></thead>`;
  const totD=(lb,o)=>`<tr class="st"><td colspan="5" class="r">${lb}</td><td class="r">${M(o.m)}</td><td></td><td class="r">${M(o.l)}</td><td></td><td class="r">${M(o.t)}</td></tr>`;
  const det=S.map(Y=>`<div style="page-break-before:always"></div>${hd(`${t('รายละเอียดราคา (BOQ)','Bill of quantities')} · ${esc(Y.nm)}`,'')}<table class="b3 dt">${cgD}${thD}<tbody>
    ${Y.secs.map(G=>{let hh='',k=0;return `<tr class="sh"><td class="c">${esc(G.no)}</td><td colspan="9">${esc(G.nm)}</td></tr>`+G.items.map(([i,x])=>{
        const head=i.head&&i.head!==hh?`<tr class="hd"><td></td><td colspan="9">${esc(i.head)}</td></tr>`:'';hh=i.head||hh;k++;
        return `${head}<tr><td class="c">${esc(G.no)}.${k}</td><td>${esc(i.desc||'')}</td><td class="r">${fmtq(x.q)}</td><td class="c">${esc(i.unit||'')}</td><td class="r">${U(x.mu)}</td><td class="r">${M(x.mt)}</td><td class="r">${U(x.lu)}</td><td class="r">${M(x.lt)}</td><td class="r">${U(x.mu+x.lu)}</td><td class="r"><b>${M(x.t)}</b></td></tr>`}).join('')
        +totD(`${t('รวม','Total')} ${esc(G.no)} ${esc(G.nm)}`,G)}).join('')}
    <tr class="tt"><td colspan="5" class="r">${t('รวมทั้งสิ้น','Grand total')} ${esc(Y.nm)}</td><td class="r">${M(Y.m)}</td><td></td><td class="r">${M(Y.l)}</td><td></td><td class="r">${M(Y.t)}</td></tr></tbody></table>`).join('');
  // the Modern print: first table = page 1 list, the table after the page break = the detail; swap both
  const a=h.indexOf('<table class="qm-t">'),b=a<0?-1:h.indexOf('</table>',a);if(b<0)return h;
  let r=h.slice(0,a)+p1+h.slice(b+8);
  const pb='<div style="page-break-before:always"></div><table class="qm-t">',c=r.indexOf(pb),d=c<0?-1:r.indexOf('</table>',c);
  r=d<0?(()=>{const k=r.lastIndexOf('</div><div class="ofoot"');return k<0?r+sum+det:r.slice(0,k)+sum+det+r.slice(k)})():r.slice(0,c)+sum+det+r.slice(d+8);
  return B3_CSS+r}
FS_FORMS.push({id:'boq3',g:'pvt',k:'boq',n:'BOQ สรุป 3 ระดับ',d:'หน้าแรกสรุปตามระบบ แล้วสรุปหมวดของแต่ละระบบ แล้วรายละเอียดค่าวัสดุและค่าแรงต่อหน่วย แบบฟอร์ม BOQ ของผู้ว่าจ้าง',p:0,set:{look:'',one:false},
  pr:(Q,bq)=>b3Print(Q,bq),
  smp:it=>({title:'งานระบบอาคารโรงงาน',items:[it('สุขาภิบาล 1 ระบบน้ำประปา','ท่อ PP-R PN10 Dia 50 mm.','ม.',120,216,54),it('สุขาภิบาล 2 ระบบระบายน้ำ','ท่อ PVC 4"','ม.',80,180,60),
    it('ปรับอากาศ 1 Air Handling Unit','AHU 10,000 CFM','ชุด',2,420000,30000),it('ปรับอากาศ 2 Duct Work','ท่อลมสังกะสี','ตร.ฟ.',1200,95,40),
    it('ไฟฟ้า 1 Main Distribution Board','MDB 1600A','ชุด',1,850000,60000),it('ไฟฟ้า 2 Luminaire','โคม LED Panel 36W','ชุด',240,950,180)]})});
