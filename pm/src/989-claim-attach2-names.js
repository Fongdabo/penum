/* ---------- 4.99.130 เอกสารแนบท้าย: ชื่อที่อ่านรู้เรื่อง ----------
   User (2026-12-04, a claim set with 14 files from LINE/scanner): สิ่งที่ส่งมาด้วย ข้อ 7 read "เอกสารแนบท้าย: 206402_0 (1 หน้า),
   206403_0 (1 หน้า), … S__55156744_0 (1 หน้า)", which tells the customer nothing. "ข้อ 7 ตัดออกดีไหม" → "งั้นเปลี่ยนชื่อให้ดูดีกว่านี้ไหม".
   Each attached file can now carry its own title (b.atf[].tt, ✎ on its chip, or ✎ ตั้งชื่อ for every untitled file at once).
   A file name that already reads as words (Thai, or real English words) is used as it is; camera/scanner/LINE numbers are not.
   The letter then says the total and lists the titles, files with the same title added together, untitled files lumped:
   "เอกสารแนบท้าย 14 หน้า", or "เอกสารแนบท้าย 14 หน้า ได้แก่ รายงาน PM (8 หน้า) และเอกสารอื่น 6 หน้า". */
const SAT_JUNK=/^(img|image|dsc|dscn|dcim|pxl|vid|scan|scanned|line|album|doc|docs|document|file|photo|pic|screenshot|screen|shot|whatsapp|mmexport|received|cam|camera|copy|new|untitled|pdf|jpg|jpeg|png)$/i;
// the title to print: one the user typed, else the file name when it reads as words, else ''
const satTitle=f=>{if(f.tt)return f.tt;const n=satName(f).replace(/[_]+/g,' ').replace(/\s+/g,' ').trim();if(/[ก-๙]/.test(n))return n;
  return n.split(/[^A-Za-z]+/).filter(w=>w.length>=2&&!SAT_JUNK.test(w)).join('').length>=4?n:''};
// "เอกสารแนบท้าย 14 หน้า ได้แก่ …" for the letter
function satLine(A){const tot=A.reduce((s,y)=>s+y.pages.length,0),G=[];let rest=0;
  A.forEach(y=>{const t=satTitle(y);if(!t){rest+=y.pages.length;return}const g=G.find(z=>z.t===t);g?g.n+=y.pages.length:G.push({t,n:y.pages.length})});
  if(!G.length)return `เอกสารแนบท้าย ${tot} หน้า`;
  if(G.length===1&&!rest)return `เอกสารแนบท้าย: ${esc(G[0].t)} (${tot} หน้า)`;
  const L=G.map(g=>`${esc(g.t)} (${g.n} หน้า)`);if(rest)L.push(`เอกสารอื่น ${rest} หน้า`);
  return `เอกสารแนบท้าย ${tot} หน้า ได้แก่ `+(L.length>1?L.slice(0,-1).join(', ')+' และ'+L[L.length-1]:L[0])}
{const f=subLetter;subLetter=function(b,x,pk){const h=f.apply(this,arguments),A=satFiles(b);if(!pk.att||!A.length)return h;
  const old='เอกสารแนบท้าย: '+A.map(y=>`${esc(satName(y))} (${y.pages.length} หน้า)`).join(', ');
  return h.includes(old)?h.replace(old,()=>satLine(A)):h}}
const satBill=bt=>P.bills.find(y=>y.id===bt.dataset.id);
ACT.subAtName=bt=>{const b=satBill(bt),y=b&&(b.atf||[]).find(z=>z.id===bt.dataset.k);if(!y)return;
  const v=prompt(`ชื่อเอกสารที่จะขึ้นในหนังสือนำส่ง\n(ไฟล์: ${y.name})\nเว้นว่าง = ใช้ชื่อเดิม`,satTitle(y));if(v==null)return;
  const t=v.replace(/\s+/g,' ').trim();if(t)y.tt=t;else delete y.tt;save();render()};
ACT.subAtNameAll=bt=>{const b=satBill(bt),A=b?satFiles(b):[],U=A.filter(y=>!satTitle(y)),T=U.length?U:A;if(!T.length)return;
  const v=prompt(`ตั้งชื่อให้ ${T.length} ไฟล์${U.length?'ที่ยังไม่มีชื่อ':''} เช่น ใบตรวจรับงาน, รายงาน PM, สำเนาใบสั่งซื้อ\n(ไฟล์ที่ชื่อเดียวกันจะรวมเป็นรายการเดียวในหนังสือนำส่ง)`,'');
  if(v==null)return;const t=v.replace(/\s+/g,' ').trim();if(!t)return;T.forEach(y=>y.tt=t);save();render()};
// the card: chips show the title (untitled ones as เอกสารแนบ N, in grey), ✎ renames, and the letter line shows below
{const f=subCard;subCard=function(b){const h=f.apply(this,arguments),A=satFiles(b),i0=h.indexOf('<div class="sat-row">');if(!A.length||i0<0)return h;
  const i1=h.indexOf('</div>',i0);if(i1<0)return h;const on=subPk(b).att,un=A.filter(y=>!satTitle(y)).length;
  const row=`<div class="sat-row"><b>📎 เอกสารแนบท้ายชุด</b>${A.map((x,i)=>{const t=satTitle(x);
      return `<span class="sat-f${on?'':' off'}${t?'':' sat-un'}" title="ไฟล์ ${esc(x.name||'')} · แนบเมื่อ ${esc(thD(x.at||''))}">${esc(t||'เอกสารแนบ '+(i+1))} <small>(${x.pages.length} หน้า)</small><button type="button" data-a="subAtName" data-id="${b.id}" data-k="${x.id}" title="ตั้งชื่อที่จะขึ้นในหนังสือนำส่ง" aria-label="ตั้งชื่อ">✎</button>${i?`<button type="button" data-a="subAtUp" data-id="${b.id}" data-k="${x.id}" title="เลื่อนขึ้น" aria-label="เลื่อนขึ้น">↑</button>`:''}<button type="button" data-a="subAtDel" data-id="${b.id}" data-k="${x.id}" title="เอาออก" aria-label="เอาออก">✕</button></span>`}).join('')}
    <button type="button" class="btn sm" data-a="subAtAdd" data-id="${b.id}">+ แนบไฟล์ PDF / รูป</button>${A.length>1?`<button type="button" class="btn sm" data-a="subAtNameAll" data-id="${b.id}" title="ตั้งชื่อเดียวกันให้หลายไฟล์ เช่น ใบตรวจรับงาน">✎ ตั้งชื่อ${un?` ${un} ไฟล์ที่ยังไม่มีชื่อ`:'ทุกไฟล์'}</button>`:''}${!on?'<span class="muted">(ไม่ได้ติ๊ก จะไม่พิมพ์)</span>':''}
    <div class="sat-ln">ในหนังสือนำส่งจะเขียนว่า: <b>${satLine(A)}</b></div></div>`;
  return h.slice(0,i0)+row+h.slice(i1+6)}}
document.head.insertAdjacentHTML('beforeend',`<style>
.sat-f.sat-un{border-style:dashed;color:var(--muted)}
.sat-ln{flex-basis:100%;font-size:12.5px;color:var(--muted)}.sat-ln b{color:var(--ink,inherit);font-weight:500}
</style>`);
if(typeof SBKW==='object')SBKW['pj.cost.bill']=(SBKW['pj.cost.bill']||'')+' ตั้งชื่อเอกสารแนบ ชื่อไฟล์แนบ';
