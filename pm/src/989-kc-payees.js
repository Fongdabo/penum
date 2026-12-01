/* ---------- 4.99.117 commission payees register (user, 2026-12-01: "อยากให้มีช่องแบบนี้ด้วย ตอนตั้งเบิกจะได้มีประวัติข้อมูลของแต่ละคน",
   with a screenshot of ผู้รับเหมาช่วงและค่าแรง) ----------
   Above the requests in บุคคล / บัญชี › เบิกค่าคอม/อินเซนทีฟ (and in the project's ค่าคอม tab, for that project): one row per person paid
   (outside payees by ID number or name, staff by staff record) with their details, number of requests, total requested (not rejected),
   paid (paid instalments, or paid requests) and left. ประวัติ opens their requests; + เบิกใหม่ starts a request filled with their details. */
const KCP={};
const kcpKey=e=>e.payee==='staff'?'s:'+(e.staff||''):'x:'+(String(e.idno||'').replace(/\D/g,'')||String(e.name||'').trim().replace(/\s+/g,' '));
const kcpPaid=e=>e.status==='no'?0:typeof kciOn==='function'&&kciOn(e)?sum(e.inst.filter(x=>x.st==='paid'),x=>n(x.amt)):e.status==='paid'?kcCalc(e).amt:0;
function kcpRows(L){const M=new Map();L.filter(e=>kcName(e).trim()).forEach(e=>{const k=kcpKey(e);if(!M.has(k))M.set(k,{k,L:[]});M.get(k).L.push(e)});
  return [...M.values()].map(g=>{g.L.sort((a,b)=>String(a.date+a.no).localeCompare(String(b.date+b.no)));const e=g.L[g.L.length-1];
    return Object.assign(g,{e,tot:sum(g.L.filter(x=>x.status!=='no'),x=>kcCalc(x).amt),paid:sum(g.L,kcpPaid)})}).sort((a,b)=>String(b.e.date).localeCompare(String(a.e.date)))}
function kcpTable(L,pj){const R=kcpRows(L);if(!R.length)return '';const ext=R.some(g=>g.e.payee==='ext');
  const row=g=>{const e=g.e,x=e.payee==='ext',s=x?null:stf(e.staff),on=KCP.open===g.k;
    return `<tr${on?' class="sel"':''}><td><b>${esc(kcName(e))}</b><br><small class="muted">${x?'บุคคลภายนอก':'พนักงาน'+(s&&s.pos?' · '+esc(s.pos):'')}</small></td>
      <td>${x?esc(e.idno||''):'–'}</td><td>${x?esc((KCENT.find(k=>k[0]===(e.ent||'ind'))||['',''])[1]):'คิดในเงินเดือน'}</td><td>${esc(x?e.phone||'':s&&s.phone||'')}</td>
      <td>${esc(x?(typeof sbkLabel==='function'?sbkLabel(e):''):'บัญชีเงินเดือน')}</td><td class="r">${g.L.length}</td><td class="r">${fmt(g.tot,2)}</td><td class="r">${fmt(g.paid,2)}</td><td class="r"><b>${fmt(g.tot-g.paid,2)}</b></td>
      <td style="white-space:nowrap"><button type="button" class="btn sm" data-a="kcpHist" data-k="${esc(g.k)}" aria-expanded="${on}">${on?'ซ่อนประวัติ':'ประวัติ'}</button> <button type="button" class="btn sm pri" data-a="kcpNew" data-id="${e.id}"${pj?` data-pj="${esc(pj)}"`:''}>+ เบิกใหม่</button></td></tr>
      ${on?`<tr class="kcp-h"><td colspan="10"><table><thead><tr><th>เลขที่</th><th>วันที่</th><th>ประเภท</th><th>โครงการ / ใบเสนอราคา</th><th class="r">ยอดเบิก</th><th class="r">จ่ายแล้ว</th><th>สถานะ</th><th></th></tr></thead><tbody>${g.L.slice().reverse().map(r=>{const st=kcSt(r),pjx=r.proj&&DB.projects[r.proj],Q=kcQ(r);
        return `<tr><td><b>${esc(r.no)}</b></td><td>${thD(r.date)}</td><td>${esc(kcKind(r))}</td><td>${esc([pjx&&pjx.name,Q&&Q.no].filter(Boolean).join(' · ')||'–')}</td><td class="r">${fmt(kcCalc(r).amt,2)}</td><td class="r">${fmt(kcpPaid(r),2)}</td><td>${pl5(st[0],st[1])}</td><td><button type="button" class="btn sm" data-a="kcOpen" data-id="${r.id}">เปิด</button></td></tr>`}).join('')}</tbody></table></td></tr>`:''}`};
  return `<section class="card kcp-reg"><h2><span>ผู้รับค่าคอม / อินเซนทีฟ${pj?'ของโครงการนี้':''}</span><small>${R.length} คน · ยอดเบิก ${fmt(sum(R,g=>g.tot),2)} · จ่ายแล้ว ${fmt(sum(R,g=>g.paid),2)} · คงเหลือ ${fmt(sum(R,g=>g.tot-g.paid),2)} บาท</small></h2>
    <div class="tw"><table><thead><tr><th>ผู้รับเงิน</th><th>เลขบัตรประชาชน / เลขผู้เสียภาษี</th><th>ประเภท</th><th>โทร</th><th>โอนเข้าบัญชี</th><th class="r">ใบ</th><th class="r">ยอดเบิก</th><th class="r">จ่ายแล้ว</th><th class="r">คงเหลือ</th><th></th></tr></thead>
    <tbody>${R.map(row).join('')}</tbody><tfoot><tr><th>รวม</th><th colspan="4"></th><th class="r">${sum(R,g=>g.L.length)}</th><th class="r">${fmt(sum(R,g=>g.tot),2)}</th><th class="r">${fmt(sum(R,g=>g.paid),2)}</th><th class="r">${fmt(sum(R,g=>g.tot-g.paid),2)}</th><th></th></tr></tfoot></table></div></section>`}
ACT.kcpHist=b=>{KCP.open=KCP.open===b.dataset.k?'':b.dataset.k;render()};
// a new request with the payee's details (and the project when started from a project)
ACT.kcpNew=b=>{const s=(CO().com||[]).find(x=>x.id===b.dataset.id);if(!s)return;kcEnsure();const L=CO().com,e=Object.assign(NEW.com(L),{id:uid()});
  ['payee','staff','name','idno','addr','phone','ent','bank','bko','bno','bnm','bkf','idf','whtp','kind'].forEach(k=>{if(s[k]!=null&&s[k]!=='')e[k]=s[k]});
  if(b.dataset.pj){e.proj=b.dataset.pj;const Q=(CO().quotes||[]).find(q=>q.pj===e.proj&&q.status==='won');if(Q){e.q=Q.id;try{e.base=Math.round(qCalc(Q).net*100)/100}catch(x){}}}
  L.push(e);save();kcGoHr(e.id);toast(`ใบเบิกใหม่ ${e.no} ของ ${kcName(e)} · ใส่ยอดแล้วส่งเบิก`)};
{const f=kcPage;kcPage=function(){const h=f.apply(this,arguments),t=kcpTable(CO().com.filter(kcSees));if(!t)return h;
  const i=h.lastIndexOf('<section class="card"><h2><span>');return i<0?h+t:h.slice(0,i)+t+h.slice(i)}}
{const f=kcPjPage;kcPjPage=function(){const h=f.apply(this,arguments),t=P?kcpTable(CO().com.filter(e=>e.proj===P.id),P.id):'';if(!t)return h;
  const i=h.lastIndexOf('<section class="card"><h2><span>');return i<0?h+t:h.slice(0,i)+t+h.slice(i)}}
document.head.insertAdjacentHTML('beforeend',`<style>
.kcp-reg>.tw>table>tbody>tr>td:nth-child(1){min-width:170px}.kcp-reg>.tw>table>tbody>tr>td:nth-child(4){white-space:nowrap}.kcp-reg>.tw>table>tbody>tr>td:nth-child(5){min-width:230px}
.kcp-reg .kcp-h>td{background:var(--sunk);padding:6px 10px}.kcp-reg .kcp-h table{width:100%;font-size:13px}
</style>`);
