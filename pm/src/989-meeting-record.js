/* ---------- 4.99.83 บันทึกประชุม: อัดเสียงประชุม ถอดความ และสรุปเป็น MOM ----------
   User (2026-11-29): "อยากทำโปรแกรมเก็บข้อมูลเวลาประชุมโดยทำเหมือนให้คุณเข้าประชุมด้วยและสรุปให้ผม" … "ให้เริ่มส่วนนี้ได้เลย".
   A company page (CO().mtgs, menu โครงการ and ขาย › บันทึกประชุม). Each meeting: details (project, customer, who, agenda),
   a consent tick before recording, then the browser records the microphone in parts of 10 minutes (IndexedDB 'mtga-…',
   kept on this device only and saved every 30 s so a closed page loses at most half a minute). A recording made with
   another app can be picked instead (cut into 5-minute WAV parts in the page when it is long).
   Each part goes to the Supabase Edge Function penum-meet (tools/penum-meet/index.ts): OpenAI speech-to-text, then
   Claude writes the minutes (overview, topics, decisions, action items with owner and date, open issues, next meeting).
   The keys live only in that function's secrets; limits per company and month in tools/meet-setup.sql.
   The transcript is kept in IndexedDB ('mtgt-…', a new key on each edit, in photoKeys so cloud/folder sync carry it);
   the minutes are fields of the meeting, editable, printed as an A4 MOM, and marked AI ร่าง until a person presses ตรวจแล้ว. */
const MTURL=()=>SBCFG.url+'/functions/v1/penum-meet';
const MTSEG=window.__mtSeg||600,MTFSEG=window.__mtFSeg||300,MTTHB=33;// seconds in a recorded part, seconds in a cut WAV part (tests may set them smaller), baht per USD for the cost line
const MTAUTH='penum.pm.meetAuth';
const MTGUIDE='https://github.com/Fongdabo/penum/blob/main/tools/penum-meet/README.md';
const mtL=()=>{const C=CO();if(!Array.isArray(C.mtgs))C.mtgs=[];return C.mtgs};
const mtGet=id=>mtL().find(m=>m.id===id)||null;
const mtHM=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const mtClock=s=>{s=Math.max(0,Math.round(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
const mtDur=m=>(m.parts||[]).reduce((a,p)=>a+(+p.sec||0),0);
const mtBaht=u=>'฿'+fmt(Math.max(0,u||0)*MTTHB,0);
const mtLines=s=>String(s||'').split(/\n+/).map(x=>x.replace(/^\s*[-•*]\s*/,'').trim()).filter(Boolean);
NEW.mtgs=arr=>({no:nextNo('MTG-',arr),title:'',date:today(),time:mtHM(),place:'',pj:S.mode==='pj'&&P?P.id:'',cust:'',who:'',agenda:'',
  ok:false,parts:[],st:'new',txk:'',mom:null,act:[],usd:0,by:S.me||'',chk:''});
NEW.act=()=>({t:'',who:'',due:'',done:false});
const MTST={new:['ยังไม่อัด',''],rec:['กำลังอัด','bad'],wait:['รอถอดเสียง','warn'],tx:['กำลังถอดเสียง','info'],sum:['กำลังสรุป','info'],done:['สรุปแล้ว','ok']};
const mtSt=m=>MR.id===m.id?'rec':m.st==='rec'?'wait':m.st||'new';

// ---- menu and access: everyone who holds meetings may use it ----
COTABS.push(['mtg','บันทึกประชุม']);
ICO.mtg='<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/>';
{const d=NAVD.find(x=>x[0]==='pj');if(d)d[2].push(['co','mtg','','บันทึกประชุม'])}
{const d=NAVD.find(x=>x[0]==='sales');if(d)d[2].push(['co','mtg','','บันทึกประชุม'])}
{const f=allowed;allowed=function(mode,tab){return mode==='co'&&tab==='mtg'?true:f(mode,tab)}}
if(typeof SBKW==='object')SBKW['co.mtg']='บันทึกประชุม ประชุม อัดเสียง ถอดเสียง สรุปประชุม MOM minutes of meeting meeting record รายงานการประชุม action item งานที่ต้องทำ';

// ---- the page ----
CVIEWS.mtg=()=>{const L=mtL(),m=mtGet(S.sel.mtg);mtInfo();return mtList(L)+(m?mtOne(m):'')};
function mtList(L){const F=S.mtF||'',R=L.filter(m=>!F||m.pj===F).slice().sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
  const open=[].concat(...R.map(m=>(m.act||[]).filter(a=>!a.done&&String(a.t||'').trim())));
  const pjs=[...new Set(L.map(m=>m.pj).filter(p=>p&&DB.projects[p]))];
  return `<dl class="stats"><div><dt>ประชุมทั้งหมด</dt><dd>${R.length}</dd></div><div><dt>ชั่วโมงที่อัด</dt><dd>${fmt(R.reduce((a,m)=>a+mtDur(m),0)/3600,1)}</dd></div>
    <div><dt>งานที่ต้องทำค้าง</dt><dd>${open.length}</dd></div><div><dt>ค่าใช้จ่าย AI ประมาณ</dt><dd>${mtBaht(R.reduce((a,m)=>a+(+m.usd||0),0))}</dd></div></dl>
  ${mtSetupCard()}
  <section class="card"><h2><span>บันทึกประชุม</span><small>อัดเสียงประชุม ให้ AI ถอดความและสรุปเป็นบันทึกการประชุม (MOM) พร้อมงานที่ต้องทำ ผู้รับผิดชอบ และกำหนดส่ง</small><span class="sp"></span>
    ${pjs.length?`<label class="inl">โครงการ <select id="mtF"><option value="">ทั้งหมด</option>${pjs.map(p=>`<option value="${p}"${F===p?' selected':''}>${esc(DB.projects[p].name||'')}</option>`).join('')}</select></label>`:''}
    <button type="button" class="btn sm pri" data-a="mtNew">+ ประชุมใหม่</button></h2>
  <div class="tw"><table><thead><tr><th>เลขที่</th><th>วันที่</th><th>เรื่อง</th><th>โครงการ / ลูกค้า</th><th class="r">ความยาว</th><th class="r">งานค้าง</th><th>สถานะ</th></tr></thead><tbody>
  ${R.length?R.map(m=>{const st=MTST[mtSt(m)]||MTST.new,oa=(m.act||[]).filter(a=>!a.done&&String(a.t||'').trim()).length;
    return `<tr class="${S.sel.mtg===m.id?'sel':''}"><td><button type="button" class="btn ghost sm" data-a="sel" data-k="mtg" data-id="${m.id}"><b>${esc(m.no)}</b></button></td>
    <td>${thD(m.date)} ${esc(m.time||'')}</td><td>${esc(m.title||'')}</td><td>${esc([mtWorkName(m),custName(m.cust)].filter(Boolean).join(' · '))}</td>
    <td class="r">${mtDur(m)?mtClock(mtDur(m)):'–'}</td><td class="r">${oa||''}</td>
    <td><span class="pill ${st[1]}">${st[0]}</span>${m.mom&&!m.chk?' <span class="pill warn">AI ร่าง</span>':''}${m.err&&mtSt(m)!=='rec'&&MT.busy!==m.id?' <span class="pill bad">ค้าง</span>':''}</td></tr>`}).join('')
  :`<tr><td colspan="7" class="empty">ยังไม่มีบันทึกประชุม กด “+ ประชุมใหม่” ก่อนเริ่มประชุม</td></tr>`}</tbody></table></div></section>`}

// what it costs and whether the cloud side is set up (asked once a minute at most)
const MTI={at:0,v:null,err:''};
function mtInfo(force){if(!force&&Date.now()-MTI.at<60000)return;MTI.at=Date.now();
  mtCall({op:'info',company:mtCo()}).then(j=>{const o=JSON.stringify(MTI.v);MTI.v=j;MTI.err='';if(JSON.stringify(j)!==o&&S.mode==='co'&&S.ctab==='mtg')rerender()})
  .catch(e=>{const o=MTI.err;MTI.err=e.message;MTI.v=null;if(o!==MTI.err&&S.mode==='co'&&S.ctab==='mtg')rerender()})}
function mtSetupCard(){const v=MTI.v,ok=v&&v.tx&&v.sum&&v.sql&&v.use&&v.use.member;
  const rate=v&&v.txUsdMin||0.0045;
  const cost=`ค่าใช้จ่ายโดยประมาณ: ถอดเสียง ${mtBaht(rate*60)} ต่อชั่วโมง + สรุป ราว ฿10–15 ต่อการประชุม 1 ชั่วโมง รวมราว ฿20–25 ต่อชั่วโมงประชุม จ่ายตามที่ใช้จริง (อัตรา ${MTTHB} บาท/USD)`;
  if(ok)return `<p class="hint" style="margin:0 0 10px">${cost} · เดือนนี้บริษัทใช้ถอดเสียงไป ${fmt(v.use.min||0,0)} จาก ${fmt(v.use.max||0,0)} นาที</p>`;
  const Y='<b style="color:var(--good)">✓</b>',N='<b style="color:var(--danger)">✗</b>';
  const rows=v?[[v.sql,'รันไฟล์ meet-setup.sql ใน Supabase แล้ว'],[v.tx,'ใส่รหัส OpenAI (OPENAI_API_KEY) สำหรับถอดเสียง'],[v.sum,'ใส่รหัส Claude (ANTHROPIC_API_KEY) สำหรับสรุป'],[v.use&&v.use.member,'เครื่องนี้อยู่ในคลาวด์ PENUM ของบริษัท']]:null;
  return `<section class="card mt-setup"><h2><span>ยังใช้ถอดเสียงและสรุปอัตโนมัติไม่ได้</span><small>อัดเสียงและพิมพ์บันทึกเองได้ตามปกติ ไฟล์เสียงเก็บในเครื่องนี้ พอตั้งค่าเสร็จค่อยกดถอดเสียงทีหลังได้</small></h2>
    ${rows?`<ul class="mt-chk">${rows.map(([y,t])=>`<li>${y?Y:N} ${t}</li>`).join('')}</ul>`:`<p>${esc(MTI.err||'กำลังตรวจการตั้งค่า…')}</p>`}
    <p class="hint">${cost}</p>
    <div class="row" style="gap:6px;flex-wrap:wrap"><a class="btn sm" href="${MTGUIDE}" target="_blank" rel="noopener">คู่มือตั้งค่าทีละขั้น (ผู้ดูแลระบบ ทำครั้งเดียว)</a><button type="button" class="btn sm" data-a="mtInfo">ตรวจอีกครั้ง</button></div></section>`}
ACT.mtInfo=()=>{MTI.at=0;MTI.v=null;MTI.err='';render();mtInfo(true)};
document.addEventListener('change',e=>{if(e.target.id==='mtF'){S.mtF=e.target.value;render()}});
ACT.mtNew=b=>{if(b&&b.dataset&&b.dataset.pj){ACT.mtNewPj(b);return}const L=mtL(),m=Object.assign({id:uid()},NEW.mtgs(L));L.push(m);S.sel.mtg=m.id;save();render();setTimeout(()=>{const e=$('#mtOne');if(e)e.scrollIntoView({block:'start'})},60)};

function mtOne(m){const C=CO(),b=`co.mtgs.${m.id}`,st=mtSt(m),rec=st==='rec',busy=MT.busy===m.id,has=(m.parts||[]).length>0;
  const f=(k,l,o={})=>`<label class="${o.cls||''}">${l}<input${o.type?` type="${o.type}"`:''} data-p="${b}.${k}" value="${esc(m[k]??'')}"${o.ph?` placeholder="${esc(o.ph)}"`:''}></label>`;
  const opt=(L,v)=>L.map(([k,l])=>`<option value="${esc(k)}"${String(k)===String(v||'')?' selected':''}>${esc(l)}</option>`).join('');
  const head=`<section class="card" id="mtOne"><h2><span>${esc(m.no)} ${esc(m.title||'ประชุมใหม่')}</span><small>${thDL(m.date)} ${esc(m.time||'')}</small><span class="sp"></span>
    ${m.mom?`<button type="button" class="btn sm" data-a="mtCopy" data-id="${m.id}">คัดลอกข้อความ</button><button type="button" class="btn sm" data-a="print" data-k="mtg" data-id="${m.id}">พิมพ์ MOM</button>`:''}
    <button type="button" class="btn sm del" data-a="mtDel" data-id="${m.id}"${rec?' disabled':''}>ลบ</button></h2>
  <div class="form">${f('title','เรื่อง',{cls:'w2',ph:'เช่น ประชุมติดตามงานติดตั้ง AHU ครั้งที่ 3'})}${f('date','วันที่',{type:'date'})}${f('time','เวลา',{type:'time'})}
    <label>โครงการ / งานตามใบเสนอราคา<select id="mtWork" data-id="${m.id}">${mtWorkOpts(m)}</select></label>
    <label>ลูกค้า<select data-p="${b}.cust">${opt([['','–'],...(C.customers||[]).map(c=>[c.id,c.name])],m.cust)}</select></label>${f('place','สถานที่',{ph:'เช่น ห้องประชุมหน้างาน / Zoom'})}
    <label class="w2">ผู้เข้าประชุม<textarea data-p="${b}.who" rows="2" placeholder="ชื่อ (บริษัท) คั่นด้วยจุลภาคหรือขึ้นบรรทัดใหม่ ช่วยให้ AI สะกดชื่อถูก">${esc(m.who||'')}</textarea></label>
    <label class="w2">วาระการประชุม<textarea data-p="${b}.agenda" rows="2" placeholder="หัวข้อที่จะคุย (ไม่บังคับ)">${esc(m.agenda||'')}</textarea></label></div>`;
  return head+mtRecBox(m,st,busy,has)+mtMomBox(m)+`</section>`}

function mtRecBox(m,st,busy,has){const rec=st==='rec',idle=!MR.id;
  const consent=`<label class="mt-ok"><input type="checkbox" data-t="chk" data-p="co.mtgs.${m.id}.ok"${m.ok?' checked':''}${rec?' disabled':''}> แจ้งผู้เข้าประชุมแล้วว่าจะอัดเสียงเพื่อทำบันทึกการประชุม และทุกคนยินยอม</label>
    <p class="hint" style="margin:2px 0 8px">พูดก่อนเริ่ม เช่น “ขออนุญาตอัดเสียงการประชุมนี้ไว้ทำบันทึกการประชุมนะครับ ใช้ภายในงานนี้เท่านั้น” (กฎหมาย PDPA: ต้องแจ้งก่อนอัดและเก็บไว้เท่าที่จำเป็น)</p>`;
  const parts=(m.parts||[]).map((p,i)=>`<li>ช่วงที่ ${i+1} · ${mtClock(p.sec)} · ${fmt((p.size||0)/1e6,1)} MB ${p.done?'<span class="pill ok">ถอดแล้ว</span>':p.miss?'<span class="pill bad">ไม่มีไฟล์ในเครื่องนี้</span>':''}
    ${!rec?`<button type="button" class="btn ghost sm" data-a="mtDl" data-id="${m.id}" data-i="${i}" title="ดาวน์โหลดไฟล์เสียง">⤓</button>`:''}</li>`).join('');
  let ctl='';
  if(rec)ctl=`<div class="mt-live"><span class="mt-dot"></span><b id="mtClk">${mtClock(MR.elapsed())}</b><span class="mt-lv"><i id="mtLv"></i></span>
      <button type="button" class="btn sm" data-a="mtPause">${MR.paused?'▶ อัดต่อ':'⏸ พัก'}</button><button type="button" class="btn sm pri" data-a="mtStop">■ จบการประชุม</button></div>
    <p class="hint">วางเครื่องไว้กลางโต๊ะ อย่าปิดหน้าจอหรือสลับไปแอปอื่นระหว่างอัด (โทรศัพท์บางรุ่นจะหยุดอัด) เสียงบันทึกลงเครื่องทุก 30 วินาที</p>`;
  else if(!idle)ctl=`<p class="hint">กำลังอัดประชุมอื่นอยู่ (${esc((mtGet(MR.id)||{}).no||'')}) จบประชุมนั้นก่อน</p>`;
  else ctl=`<div class="row" style="gap:6px;flex-wrap:wrap">
      <button type="button" class="btn pri mt-recb" data-a="mtRec" data-id="${m.id}"${m.ok&&!busy?'':' disabled'}>● ${has?'อัดต่อ':'เริ่มอัดเสียง'}</button>
      <button type="button" class="btn sm" data-a="mtFile" data-id="${m.id}"${busy?' disabled':''}>เลือกไฟล์เสียงที่อัดไว้</button>
      <button type="button" class="btn sm" data-a="mtPaste" data-id="${m.id}"${busy?' disabled':''}>วางข้อความถอดเสียงเอง</button></div>
      ${m.ok?'':'<p class="hint">ติ๊กช่องด้านบนก่อน จึงจะกดเริ่มอัดได้</p>'}`;
  const todo=(m.parts||[]).some(p=>!p.done&&!p.miss),run=busy?`<p class="mt-busy"><span class="mt-spin"></span> <span id="mtMsg">${esc(MT.msg||'กำลังทำงาน…')}</span> <small>ปิดหน้านี้ได้ กลับมากด ทำต่อ ภายหลัง</small></p>`
    :(!rec&&(todo||(m.txk&&!m.mom)))?`<div class="row" style="gap:6px;margin-top:8px"><button type="button" class="btn pri" data-a="mtRun" data-id="${m.id}">${m.err?'ทำต่อ: ':''}ถอดเสียงและสรุป</button>
      <small class="hint">${todo?`ยาว ${mtClock(mtDur(m))} · ค่าใช้จ่ายประมาณ ${mtBaht(mtDur(m)/60*((MTI.v&&MTI.v.txUsdMin)||0.0045)+mtDur(m)/3600*0.35+0.03)}`:''}</small></div>`:'';
  return `<h3 style="margin:16px 0 6px">อัดเสียงประชุม</h3>${consent}${ctl}
    ${parts?`<ul class="mt-parts">${parts}</ul>`:''}${m.err&&!busy?`<p class="mt-err">${esc(m.err)}</p>`:''}${run}`}

function mtMomBox(m){const b=`co.mtgs.${m.id}`,o=m.mom;
  const tx=m.txk?`<details class="mt-tx"><summary>ข้อความที่ถอดจากเสียง</summary><textarea id="mtTx" data-id="${m.id}" rows="10" placeholder="กำลังโหลด…"></textarea>
    <div class="row" style="gap:6px;margin-top:6px"><small class="hint">แก้คำที่ถอดผิดได้ แล้วกด สรุปใหม่</small><span class="sp"></span><button type="button" class="btn sm" data-a="mtResum" data-id="${m.id}"${MT.busy?' disabled':''}>สรุปใหม่จากข้อความนี้</button></div></details>`:'';
  if(m.txk)setTimeout(()=>mtTxFill(m),0);
  if(!o)return tx;
  const ta=(k,l,r=3,ph='')=>`<label class="w2">${l}<textarea data-p="${b}.mom.${k}" rows="${r}"${ph?` placeholder="${esc(ph)}"`:''}>${esc(o[k]||'')}</textarea></label>`;
  const A=m.act||[];
  return `<h3 style="margin:18px 0 6px">บันทึกการประชุม (MOM) ${m.chk?`<span class="pill ok">ตรวจแล้ว · ${esc(m.chk)}</span>`:'<span class="pill warn">AI ร่าง ยังไม่ได้ตรวจ</span>'}</h3>
  <div class="form">${ta('ov','สรุปภาพรวม',3)}${ta('top','ประเด็นที่หารือ',8,'หัวข้อ แล้วตามด้วยบรรทัดที่ขึ้นต้นด้วย -')}${ta('dec','ข้อสรุป / มติที่ประชุม (บรรทัดละข้อ)',4)}
    ${ta('iss','เรื่องที่ต้องติดตาม / ยังไม่ได้ข้อยุติ (บรรทัดละข้อ)',3)}<label class="w2">ประชุมครั้งต่อไป<input data-p="${b}.mom.next" value="${esc(o.next||'')}"></label></div>
  <h3 style="margin:14px 0 6px">งานที่ต้องทำ (Action items)</h3>
  <div class="tw"><table class="mt-act"><thead><tr><th>#</th><th>งาน</th><th>ผู้รับผิดชอบ</th><th>กำหนดส่ง</th><th class="c">เสร็จ</th><th></th></tr></thead><tbody>
  ${A.length?A.map((a,i)=>`<tr><td>${i+1}</td><td><input data-p="${b}.act.${a.id}.t" value="${esc(a.t||'')}" style="min-width:260px"></td><td><input data-p="${b}.act.${a.id}.who" value="${esc(a.who||'')}" style="width:150px"></td>
    <td><input type="date" data-p="${b}.act.${a.id}.due" value="${esc(a.due||'')}" style="width:140px"></td><td class="c"><input type="checkbox" data-t="chk" data-p="${b}.act.${a.id}.done"${a.done?' checked':''}></td>
    <td><button type="button" class="x" data-a="delRow" data-c="${b}.act" data-id="${a.id}" aria-label="ลบ">✕</button></td></tr>`).join(''):`<tr><td colspan="6" class="empty">ไม่มีงานที่ต้องทำ</td></tr>`}</tbody></table></div>
  <div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" data-a="add" data-c="${b}.act">+ เพิ่มงาน</button><span class="sp"></span>
    ${m.chk?`<button type="button" class="btn sm" data-a="mtChk" data-id="${m.id}">ยกเลิกตรวจแล้ว</button>`:`<button type="button" class="btn sm pri" data-a="mtChk" data-id="${m.id}">ตรวจแล้ว ใช้พิมพ์จริงได้</button>`}</div>
  <p class="hint">สรุปโดย AI จากเสียงที่อัด อาจถอดชื่อ ตัวเลข หรือศัพท์เทคนิคผิด ตรวจและแก้ก่อนส่งให้ลูกค้า${m.usd?` · ค่าใช้จ่ายของประชุมนี้ประมาณ ${mtBaht(m.usd)}`:''}</p>${tx}`}

ACT.mtChk=b=>{const m=mtGet(b.dataset.id);if(!m)return;const u=me();m.chk=m.chk?'':((u&&u.name)||'ผู้ใช้')+' '+thD(today());save();render()};
ACT.mtDel=b=>{const L=mtL(),i=L.findIndex(m=>m.id===b.dataset.id);if(i<0||MR.id===b.dataset.id)return;const m=L[i];
  if(!confirm(`ลบ ${m.no} ${m.title||''}? ไฟล์เสียงและข้อความที่ถอดไว้ในเครื่องนี้จะถูกลบด้วย`))return;
  (m.parts||[]).forEach(p=>{IDB.del(p.k).catch(()=>{});IDB.del(p.k+'-t').catch(()=>{})});if(m.txk)IDB.del(m.txk).catch(()=>{});L.splice(i,1);S.sel.mtg='';save();render()};
ACT.mtDl=async b=>{const m=mtGet(b.dataset.id),p=m&&(m.parts||[])[+b.dataset.i];if(!p)return;const v=await IDB.get(p.k).catch(()=>null);
  if(!v){toast('ไม่มีไฟล์เสียงช่วงนี้ในเครื่องนี้');return}download(`${m.no}-${+b.dataset.i+1}.${mtExt(p.mime)}`,v,p.mime||'audio/webm')};
const mtExt=t=>/wav/.test(t||'')?'wav':/mp4|m4a|aac/.test(t||'')?'m4a':/mpeg|mp3/.test(t||'')?'mp3':/ogg/.test(t||'')?'ogg':'webm';

// ---- recording ----
const MR={id:'',stream:null,rec:null,chunks:[],part:null,ms:0,t:0,paused:false,timer:0,wake:null,an:null,ac:null,
  elapsed(){const m=mtGet(this.id);return (m?mtDur(m)-(this.part?this.part.sec:0):0)+this.partSec()},
  partSec(){return (this.ms+(this.paused||!this.t?0:Date.now()-this.t))/1000}};
const mtMime=()=>['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t))||'';
ACT.mtRec=async b=>{const m=mtGet(b.dataset.id);if(!m||MR.id)return;if(!m.ok){toast('ติ๊กว่าแจ้งผู้เข้าประชุมแล้วก่อน');return}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){alert('เบราว์เซอร์นี้อัดเสียงไม่ได้ ใช้ Chrome หรือ Safari รุ่นใหม่ หรืออัดด้วยแอปอัดเสียงของโทรศัพท์ แล้วกด เลือกไฟล์เสียงที่อัดไว้');return}
  let st;try{st=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}
  catch(e){alert(e&&e.name==='NotAllowedError'?'ยังไม่ได้อนุญาตให้ใช้ไมโครโฟน กดรูปกุญแจข้างช่องที่อยู่เว็บ › ไมโครโฟน › อนุญาต แล้วลองใหม่':'เปิดไมโครโฟนไม่ได้: '+(e&&e.message||e));return}
  Object.assign(MR,{id:m.id,stream:st,paused:false});m.st='rec';delete m.err;
  try{const AC=window.AudioContext||window.webkitAudioContext;MR.ac=new AC();const an=MR.ac.createAnalyser();an.fftSize=512;MR.ac.createMediaStreamSource(st).connect(an);MR.an=an}catch(e){MR.an=null}
  try{MR.wake=navigator.wakeLock?await navigator.wakeLock.request('screen'):null}catch(e){MR.wake=null}
  mtSeg();MR.timer=setInterval(mtTick,400);save();render();mtBadge()};
function mtSeg(){const m=mtGet(MR.id);if(!m)return;const mime=mtMime();let rec;
  try{rec=new MediaRecorder(MR.stream,Object.assign({audioBitsPerSecond:32000},mime?{mimeType:mime}:{}))}catch(e){rec=new MediaRecorder(MR.stream)}
  const p={k:'mtga-'+m.id+'-'+uid(),sec:0,size:0,mime:(rec.mimeType||mime||'audio/webm').split(';')[0]};m.parts.push(p);
  const ch=[];Object.assign(MR,{rec,part:p,chunks:ch,ms:0,t:Date.now()});
  rec.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data);mtKeep(p,ch)};
  rec.onstop=()=>{const nx=MR.next;MR.next='';if(nx==='seg')mtSeg();else if(nx==='end')mtEnd()};
  rec.start(30000)}
// the part so far goes to storage on every 30-second slice, so a closed page keeps what was said
function mtKeep(p,ch){if(!ch.length)return;const bl=new Blob(ch,{type:p.mime});p.size=bl.size;if(p===MR.part)p.sec=Math.round(MR.partSec());IDB.put(p.k,bl).catch(()=>toast('บันทึกเสียงลงเครื่องไม่ได้ พื้นที่อาจเต็ม'));save()}
function mtTick(){const c=$('#mtClk');if(c)c.textContent=mtClock(MR.elapsed());
  if(MR.an){const a=new Uint8Array(MR.an.fftSize);MR.an.getByteTimeDomainData(a);let pk=0;for(const v of a)pk=Math.max(pk,Math.abs(v-128));const l=$('#mtLv');if(l)l.style.width=Math.min(100,pk/0.9)+'%'}
  const bd=$('#mtBadge b');if(bd)bd.textContent=mtClock(MR.elapsed());
  if(!MR.paused&&MR.rec&&MR.rec.state==='recording'&&MR.partSec()>=MTSEG&&!MR.next){MR.part.sec=Math.round(MR.partSec());MR.next='seg';MR.rec.stop()}}
ACT.mtPause=()=>{if(!MR.rec)return;if(MR.paused){MR.rec.resume();MR.t=Date.now();MR.paused=false}else{MR.rec.pause();MR.ms+=Date.now()-MR.t;MR.paused=true}render()};
ACT.mtStop=()=>{if(!MR.rec)return;if(MR.paused){MR.paused=false}else MR.ms+=Date.now()-MR.t;MR.t=0;MR.part.sec=Math.round(MR.ms/1000);MR.next='end';
  if(MR.rec.state==='inactive')mtEnd();else MR.rec.stop()};
function mtEnd(){const m=mtGet(MR.id);clearInterval(MR.timer);try{MR.stream.getTracks().forEach(t=>t.stop())}catch(e){}try{MR.ac&&MR.ac.close()}catch(e){}try{MR.wake&&MR.wake.release()}catch(e){}
  Object.assign(MR,{id:'',stream:null,rec:null,part:null,chunks:[],an:null,ac:null,wake:null,paused:false});mtBadge();
  if(m){m.parts=(m.parts||[]).filter(p=>p.size>0);m.st=m.parts.length?'wait':'new';save();render();
    if(m.parts.length&&mtReady())mtRun(m.id);else if(m.parts.length)toast('เก็บเสียงไว้ในเครื่องแล้ว ตั้งค่าถอดเสียงเสร็จเมื่อไรกด ถอดเสียงและสรุป')}}
const mtReady=()=>!!(MTI.v&&MTI.v.tx&&MTI.v.sum&&MTI.v.sql&&MTI.v.use&&MTI.v.use.member);
// a small red badge stays on top while recording, whatever page is open
function mtBadge(){let e=$('#mtBadge');if(!MR.id){if(e)e.remove();return}
  if(!e){e=document.createElement('button');e.id='mtBadge';e.type='button';e.className='mt-badge';e.dataset.a='mtBack';document.body.appendChild(e)}
  e.innerHTML=`<span class="mt-dot"></span> กำลังอัดประชุม <b>${mtClock(MR.elapsed())}</b>`}
ACT.mtBack=()=>{if(!MR.id)return;S.sel.mtg=MR.id;ACT.go({dataset:{m:'co',k:'mtg'}})};
addEventListener('beforeunload',e=>{if(MR.id){e.preventDefault();e.returnValue='กำลังอัดเสียงประชุมอยู่'}});
document.addEventListener('visibilitychange',async()=>{if(MR.id&&document.visibilityState==='visible'&&!MR.wake&&navigator.wakeLock){try{MR.wake=await navigator.wakeLock.request('screen')}catch(e){}}});

// ---- a recording made with another app ----
ACT.mtFile=b=>{const m=mtGet(b.dataset.id);if(!m)return;const fi=$('#fileIn');fi.accept='audio/*,video/mp4,.m4a,.mp3,.wav,.aac,.ogg,.webm,.mp4';
  fi.onchange=async()=>{const file=fi.files[0];fi.value='';fi.accept='';fi.onchange=null;if(!file)return;
    MT.busy=m.id;MT.msg='กำลังเตรียมไฟล์เสียง…';render();
    try{await mtAddFile(m,file);delete m.err;m.st='wait';save();MT.busy='';render();if(mtReady())mtRun(m.id)}
    catch(e){MT.busy='';m.err=e.message;save();render()}};fi.click()};
function mtLen(file){return new Promise(ok=>{const a=document.createElement('audio'),u=URL.createObjectURL(file);let d=false;const end=v=>{if(d)return;d=true;URL.revokeObjectURL(u);ok(v)};
  a.preload='metadata';a.onloadedmetadata=()=>end(isFinite(a.duration)?a.duration:0);a.onerror=()=>end(0);setTimeout(()=>end(0),8000);a.src=u})}
async function mtAddFile(m,file){const sec=await mtLen(file);
  // short and small enough: the file itself
  if(file.size<=10e6&&sec>0&&sec<=1200){const p={k:'mtga-'+m.id+'-'+uid(),sec:Math.round(sec),size:file.size,mime:file.type||'audio/mpeg',name:file.name};await IDB.put(p.k,file);m.parts.push(p);return}
  // longer: decoded here and cut into 5-minute WAV parts (16 kHz mono, about 9.6 MB each)
  const AC=window.AudioContext||window.webkitAudioContext;let ac,buf;
  try{try{ac=new AC({sampleRate:16000})}catch(e){ac=new AC()}buf=await ac.decodeAudioData(await file.arrayBuffer())}
  catch(e){throw new Error('เปิดไฟล์เสียงนี้ไม่ได้ ('+(e&&e.message||e)+') ลองแปลงเป็น mp3 หรือ m4a แล้วเลือกใหม่ หรือทำบนคอมพิวเตอร์ถ้าไฟล์ยาวมาก')}
  finally{try{ac&&ac.close()}catch(e){}}
  const mono=mtMono(buf),x=mtRate(mono,buf.sampleRate,16000),per=MTFSEG*16000,n=Math.ceil(x.length/per);
  for(let i=0;i<n;i++){MT.msg=`กำลังแบ่งไฟล์เสียง ช่วงที่ ${i+1}/${n}…`;const s=$('#mtMsg');if(s)s.textContent=MT.msg;
    const bl=mtWav(x.subarray(i*per,Math.min(x.length,(i+1)*per)),16000),p={k:'mtga-'+m.id+'-'+uid(),sec:Math.round(Math.min(per,x.length-i*per)/16000),size:bl.size,mime:'audio/wav',name:file.name};
    await IDB.put(p.k,bl);m.parts.push(p);save()}}
function mtMono(b){const n=b.numberOfChannels,L=b.length;if(n===1)return b.getChannelData(0);const o=new Float32Array(L);for(let c=0;c<n;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++)o[i]+=d[i]/n}return o}
function mtRate(x,from,to){if(from===to)return x;const r=from/to,n=Math.floor(x.length/r),o=new Float32Array(n);
  for(let i=0;i<n;i++){const a=Math.floor(i*r),b=Math.min(x.length,Math.floor((i+1)*r));let s=0;for(let j=a;j<b;j++)s+=x[j];o[i]=b>a?s/(b-a):x[a]||0}return o}
function mtWav(x,rate){const B=new ArrayBuffer(44+x.length*2),v=new DataView(B),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+x.length*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);
  v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,x.length*2,true);
  for(let i=0;i<x.length;i++){const s=Math.max(-1,Math.min(1,x[i]));v.setInt16(44+i*2,s<0?s*32768:s*32767,true)}return new Blob([B],{type:'audio/wav'})}

// ---- a transcript from somewhere else (a phone's own transcription, a typed note) ----
ACT.mtPaste=b=>{const m=mtGet(b.dataset.id);if(!m)return;
  dialog('วางข้อความถอดเสียง',`<p class="hint">วางข้อความที่ถอดจากเสียงประชุม หรือโน้ตที่จดไว้ แล้วกด สรุป AI จะเขียนบันทึกการประชุมให้ (ใช้เฉพาะส่วนสรุป)</p><textarea id="mtPasteT" rows="14" style="width:100%"></textarea>`,
    `<button type="button" class="btn pri" data-a="mtPasteGo" data-id="${m.id}">สรุป</button>`)};
ACT.mtPasteGo=async b=>{const m=mtGet(b.dataset.id),t=($('#mtPasteT')||{}).value||'';if(!m||!t.trim()){toast('ยังไม่มีข้อความ');return}
  $('#dlg').close();await mtTxPut(m,t.trim());save();render();mtRun(m.id,true)};

// ---- transcript in IndexedDB: a new key each time it changes, so sync sends the new text ----
async function mtTxPut(m,t){const k='mtgt-'+m.id+'-'+uid();await IDB.put(k,t);const o=m.txk;m.txk=k;if(o&&o!==k)IDB.del(o).catch(()=>{});try{delete phCache[o]}catch(e){}}
async function mtTxGet(m){if(!m.txk)return '';return (await phSrc(m.txk))||''}
async function mtTxFill(m){const e=$('#mtTx');if(!e||e.dataset.id!==m.id||e.dataset.ld===m.txk)return;const t=await mtTxGet(m);if(e.dataset.ld===m.txk)return;e.value=t;e.dataset.ld=m.txk;
  if(!t)e.placeholder='ข้อความอยู่ในอีกเครื่อง จะมาเมื่อซิงก์เสร็จ'}
document.addEventListener('change',async e=>{if(e.target.id!=='mtTx')return;const m=mtGet(e.target.dataset.id);if(!m)return;await mtTxPut(m,e.target.value);e.target.dataset.ld=m.txk;save();toast('บันทึกข้อความที่แก้แล้ว')});
ACT.mtResum=async b=>{const m=mtGet(b.dataset.id);if(!m)return;const e=$('#mtTx');if(e&&e.dataset.id===m.id&&e.dataset.ld){const t=await mtTxGet(m);if(e.value!==t){await mtTxPut(m,e.value);e.dataset.ld=m.txk}}
  if(m.mom&&!confirm('สรุปใหม่จะแทนที่บันทึกการประชุมและงานที่ต้องทำที่แก้ไว้ ทำต่อ?'))return;mtRun(m.id,true)};

// ---- talking to the cloud function ----
const mtCo=()=>typeof sbOn==='function'&&sbOn()&&SB.cid||'';
async function mtAuth(){if(typeof sbOn==='function'&&sbOn())return sbTok();
  let a={};try{a=JSON.parse(localStorage.getItem(MTAUTH)||'{}')||{}}catch(e){}if(a.at&&Date.now()<a.exp)return a.at;
  const go=async(path,body)=>{const r=await fetch(SBCFG.url+'/auth/v1/'+path,{method:'POST',headers:{apikey:SBCFG.key,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.msg||j.error_description||j.message||('เข้าระบบไม่ได้ ('+r.status+')'));
    a={at:j.access_token,rt:j.refresh_token,exp:Date.now()+((j.expires_in||3600)-60)*1000};try{localStorage.setItem(MTAUTH,JSON.stringify(a))}catch(e){}return a.at};
  if(a.rt){try{return await go('token?grant_type=refresh_token',{refresh_token:a.rt})}catch(e){}}return go('signup',{data:{}})}
const MTERR={nokey_tx:'ยังไม่ได้ใส่รหัส OpenAI สำหรับถอดเสียง (Supabase › Edge Functions › Secrets › OPENAI_API_KEY) ดูคู่มือข้อ 5',
  nokey_sum:'ยังไม่ได้ใส่รหัส Claude สำหรับสรุป (Supabase › Edge Functions › Secrets › ANTHROPIC_API_KEY) ดูคู่มือข้อ 5',
  nosql:'ยังไม่ได้รันไฟล์ตั้งค่า meet-setup.sql ใน Supabase ดูคู่มือข้อ 3',member:'เครื่องนี้ยังไม่ได้เข้าคลาวด์ PENUM ของบริษัท ใช้ถอดเสียงได้เฉพาะเครื่องที่อยู่ในคลาวด์ของบริษัท',
  off:'ผู้ดูแลระบบปิดการถอดเสียงไว้',all:'เดือนนี้ใช้ถอดเสียงครบโควตารวมแล้ว ให้ผู้ดูแลระบบเพิ่ม min_all ใน meet-setup.sql',
  badkey_tx:'รหัส OpenAI ไม่ถูกต้องหรือถูกยกเลิก ให้ผู้ดูแลระบบตรวจที่ platform.openai.com',badkey_sum:'รหัส Claude ไม่ถูกต้องหรือถูกยกเลิก ให้ผู้ดูแลระบบตรวจที่ console.anthropic.com',
  credit_tx:'เครดิต OpenAI หมด ให้ผู้ดูแลระบบเติมที่ platform.openai.com › Billing',credit_sum:'เครดิต Claude หมด ให้ผู้ดูแลระบบเติมที่ console.anthropic.com › Billing',
  rate:'บริการ AI มีคนใช้มาก รอสักครู่แล้วกด ทำต่อ',busy:'ติดต่อบริการ AI ไม่ได้ชั่วคราว กด ทำต่อ',toobig:'ไฟล์เสียงช่วงนี้ใหญ่เกินไป',toolong:'ข้อความยาวเกินไปสำหรับการสรุปครั้งเดียว',
  refused:'AI ไม่สรุปข้อความนี้ ลองแก้ข้อความแล้วกด สรุปใหม่',empty:'ไม่มีข้อความให้สรุป',nomodel:'บัญชี OpenAI นี้ยังใช้โมเดลถอดเสียงไม่ได้ ตรวจที่ platform.openai.com › Limits',
  signin:'เข้าระบบคลาวด์ไม่ได้ ลองรีเฟรชหน้า',bad:'คำขอไม่ถูกต้อง'};
async function mtCall(body){let t;try{t=await mtAuth()}catch(e){throw new Error(navigator.onLine?'เข้าระบบคลาวด์ PENUM ไม่ได้: '+e.message:'ออฟไลน์อยู่ ถอดเสียงต้องใช้อินเทอร์เน็ต')}
  const form=body instanceof FormData;let r;
  try{r=await fetch(MTURL(),{method:'POST',headers:Object.assign({apikey:SBCFG.key,Authorization:'Bearer '+t},form?{}:{'Content-Type':'application/json'}),body:form?body:JSON.stringify(body)})}
  catch(e){throw new Error(navigator.onLine?'ติดต่อบริการถอดเสียงไม่ได้ (ผู้ดูแลระบบอาจยังไม่ได้ติดตั้ง Edge Function penum-meet ตามคู่มือข้อ 4)':'ออฟไลน์อยู่ ถอดเสียงต้องใช้อินเทอร์เน็ต')}
  const txt=await r.text();let j={};try{j=JSON.parse(txt)}catch(e){}
  if(r.status===404)throw new Error('ยังไม่ได้ติดตั้งบริการถอดเสียง: ผู้ดูแลระบบต้องติดตั้ง Edge Function "penum-meet" ตามคู่มือข้อ 4');
  if(r.status===401&&!j.error){localStorage.removeItem(MTAUTH);throw new Error('Edge Function "penum-meet" ไม่รับการเข้าระบบ: ผู้ดูแลระบบต้องปิด Verify JWT ตามคู่มือข้อ 4')}
  if(!r.ok||j.error){if(j.error==='month')throw new Error(`เดือนนี้บริษัทใช้ถอดเสียงครบ ${j.max||''} นาทีแล้ว ให้ผู้ดูแลระบบเพิ่ม min_co ใน meet-setup.sql`);
    if(j.error==='sum')throw new Error(`เดือนนี้บริษัทสรุปประชุมครบ ${j.max||''} ครั้งแล้ว`);
    const e=new Error(MTERR[j.error]||('บริการถอดเสียงตอบกลับผิดพลาด ('+r.status+')'+(j.detail?' '+j.detail:'')));e.code=j.error;throw e}
  return j}

// ---- transcribe every part not done yet, then write the minutes ----
const MT={busy:'',msg:''};
const mtSay=s=>{MT.msg=s;const e=$('#mtMsg');if(e)e.textContent=s};
async function mtRun(id,sumOnly){const m=mtGet(id);if(!m||MT.busy||MR.id===id)return;MT.busy=id;delete m.err;render();
  try{const P0=m.parts||[],vocab=[m.title,mtWorkName(m),custName(m.cust),m.who].filter(Boolean).join(', ');
    if(!sumOnly){let tail='';
      for(let i=0;i<P0.length;i++){const p=P0[i];if(p.done){tail=(await IDB.get(p.k+'-t').catch(()=>''))||tail;continue}
        mtSay(`กำลังถอดเสียง ช่วงที่ ${i+1}/${P0.length}…`);m.st='tx';
        const bl=await IDB.get(p.k).catch(()=>null);if(!bl){p.miss=true;continue}delete p.miss;
        const f=new FormData();f.append('file',new File([bl],`${m.no}-${i+1}.${mtExt(p.mime)}`,{type:p.mime||bl.type||'audio/webm'}));f.append('sec',String(p.sec||0));f.append('company',mtCo());
        f.append('prompt',('ประชุมงานระบบปรับอากาศและงานระบบอาคาร พูดภาษาไทยปนคำภาษาอังกฤษ '+vocab).slice(0,400)+(tail?' … '+String(tail).slice(-400):''));
        const j=await mtCall(f);await IDB.put(p.k+'-t',j.text||'');tail=j.text||tail;p.done=true;m.usd=(+m.usd||0)+(+j.usd||0);save()}
      if(P0.some(p=>p.miss))throw new Error('บางช่วงไม่มีไฟล์เสียงในเครื่องนี้ (อัดจากอีกเครื่อง) ให้กด ถอดเสียงและสรุป จากเครื่องที่อัด');
      if(P0.length){const T=[];let at=0;for(let i=0;i<P0.length;i++){const t=(await IDB.get(P0[i].k+'-t').catch(()=>''))||'';T.push(`[ช่วงที่ ${i+1} · ${mtClock(at)}–${mtClock(at+(+P0[i].sec||0))}]\n${t.trim()}`);at+=+P0[i].sec||0}
        await mtTxPut(m,T.join('\n\n'));save()}}
    const tx=await mtTxGet(m);if(!tx.trim())throw new Error(MTERR.empty);
    mtSay(`กำลังสรุปการประชุม… (ประชุม 1 ชั่วโมงใช้เวลาราว 1–2 นาที)`);m.st='sum';save();
    const j=await mtCall({op:'sum',company:mtCo(),tx,meta:{title:m.title,date:m.date,time:m.time,place:m.place,who:String(m.who||'').replace(/\n/g,', '),agenda:m.agenda,
      project:[mtWorkName(m),custName(m.cust)].filter(Boolean).join(' / ')}});
    mtMom(m,j.mom||{});m.usd=(+m.usd||0)+(+j.usd||0);m.st='done';m.chk='';delete m.err;toast('สรุปการประชุมเสร็จแล้ว ตรวจและแก้ก่อนกด ตรวจแล้ว')}
  catch(e){m.err=e.message;if(m.st==='tx'||m.st==='sum')m.st=m.mom?'done':'wait'}
  finally{MT.busy='';MT.msg='';save();render()}}
// Claude's JSON → plain editable fields
function mtMom(m,o){const L=a=>Array.isArray(a)?a:[];
  m.mom={ov:String(o.overview||''),top:L(o.topics).map((t,i)=>`${i+1}. ${t.topic||''}\n${L(t.points).map(x=>'- '+x).join('\n')}`).join('\n'),
    dec:L(o.decisions).join('\n'),iss:L(o.issues).join('\n'),next:String(o.next||'')};
  m.act=L(o.actions).map(a=>({id:uid(),t:String(a.task||''),who:String(a.owner||''),due:/^\d{4}-\d{2}-\d{2}$/.test(a.due||'')?a.due:'',done:false}));
  if(!m.title&&o.title)m.title=String(o.title);
  const att=L(o.attendees).map(a=>[a.name,a.org].filter(Boolean).join(' (')+(a.org&&a.name?')':'')).filter(Boolean);
  if(!String(m.who||'').trim()&&att.length)m.who=att.join(', ')}

// ---- text for LINE / e-mail, and the A4 print ----
function mtText(m){const o=m.mom||{},A=(m.act||[]).filter(a=>String(a.t||'').trim()),pj=mtWorkName(m);
  return [`บันทึกการประชุม ${m.no} ${m.title||''}`,`วันที่ ${thDL(m.date)} ${m.time||''}${m.place?' · '+m.place:''}`,pj||custName(m.cust)?`โครงการ / งาน ${[pj,custName(m.cust)].filter(Boolean).join(' / ')}`:'',
    m.who?`ผู้เข้าประชุม: ${String(m.who).replace(/\n/g,', ')}`:'','',o.ov?`สรุป: ${o.ov}`:'',o.top?`\nประเด็นที่หารือ\n${o.top}`:'',
    mtLines(o.dec).length?`\nข้อสรุป\n${mtLines(o.dec).map((x,i)=>`${i+1}. ${x}`).join('\n')}`:'',
    A.length?`\nงานที่ต้องทำ\n${A.map((a,i)=>`${i+1}. ${a.t}${a.who?' · '+a.who:''}${a.due?' · ภายใน '+thD(a.due):''}${a.done?' (เสร็จแล้ว)':''}`).join('\n')}`:'',
    mtLines(o.iss).length?`\nเรื่องที่ต้องติดตาม\n${mtLines(o.iss).map(x=>'- '+x).join('\n')}`:'',o.next?`\nประชุมครั้งต่อไป: ${o.next}`:''].filter(x=>x!=='').join('\n').replace(/\n{3,}/g,'\n\n')}
ACT.mtCopy=async b=>{const m=mtGet(b.dataset.id);if(!m)return;toast(await copyText(mtText(m))?'คัดลอกแล้ว วางใน LINE หรืออีเมลได้เลย':'คัดลอกไม่ได้')};
PRINT.mtg=id=>{const m=mtGet(id);if(!m)return '';const C=CO(),o=m.mom||{},A=(m.act||[]).filter(a=>String(a.t||'').trim()),pj=mtWorkName(m);
  const tops=String(o.top||'').split('\n').map(l=>/^\s*[-•*]/.test(l)?`<li>${esc(l.replace(/^\s*[-•*]\s*/,''))}</li>`:l.trim()?`</ul><p class="tp">${esc(l.trim())}</p><ul>`:'').join('');
  return `<style>@page{size:A4;margin:14mm 14mm 16mm}.mom{font-size:12px;line-height:1.5}.mom table{width:100%;border-collapse:collapse}.mom th,.mom td{border:1px solid #bbb;padding:4px 6px;vertical-align:top;text-align:left}
  .mom th{background:#eef3f5;font-weight:600}.mom h3{font-size:13px;margin:12px 0 4px;border-bottom:1.5px solid #2A9DAB;padding-bottom:2px}.mom ul{margin:2px 0;padding-left:20px}.mom .tp{margin:6px 0 0;font-weight:600}
  .mom .hd{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.mom .hd img{max-height:46px;max-width:160px}.mom .dr{color:#b45309;border:1.5px solid #b45309;padding:2px 8px;font-weight:700;display:inline-block}
  .mom .sg td{height:64px;width:33%;border:0!important;background:none;text-align:center;vertical-align:bottom}.mom .ft{margin-top:10px;font-size:10px;color:#666}</style>
  <div class="mom"><div class="hd"><div>${C.logo?`<img src="${esc(C.logo)}" alt=""><br>`:''}<b>${esc(C.name||'')}</b></div><div style="text-align:right">เลขที่ ${esc(m.no)}<br>พิมพ์ ${thDL(today())}${m.chk?'':'<br><span class="dr">ร่าง ยังไม่ได้ตรวจ</span>'}</div></div>
  <h1 style="font-size:18px;margin:10px 0 8px">บันทึกการประชุม (Minutes of Meeting)</h1>
  <table><tr><th style="width:22%">เรื่อง</th><td colspan="3">${esc(m.title||'')}</td></tr>
    <tr><th>วันที่ / เวลา</th><td>${thDL(m.date)} ${esc(m.time||'')}</td><th style="width:16%">สถานที่</th><td>${esc(m.place||'')}</td></tr>
    ${pj||m.cust?`<tr><th>โครงการ / งาน / ลูกค้า</th><td colspan="3">${esc([pj,custName(m.cust)].filter(Boolean).join(' / '))}</td></tr>`:''}
    <tr><th>ผู้เข้าประชุม</th><td colspan="3">${esc(String(m.who||'').replace(/\n/g,', '))}</td></tr>
    ${m.agenda?`<tr><th>วาระ</th><td colspan="3">${esc(m.agenda).replace(/\n/g,'<br>')}</td></tr>`:''}</table>
  ${o.ov?`<h3>สรุปภาพรวม</h3><p style="margin:2px 0">${esc(o.ov).replace(/\n/g,'<br>')}</p>`:''}
  ${o.top?`<h3>ประเด็นที่หารือ</h3><ul>${tops}</ul>`.replace(/<ul><\/ul>/g,''):''}
  ${mtLines(o.dec).length?`<h3>ข้อสรุป / มติที่ประชุม</h3><ol style="margin:2px 0;padding-left:20px">${mtLines(o.dec).map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:''}
  <h3>งานที่ต้องทำ (Action items)</h3><table><thead><tr><th style="width:6%">#</th><th>งาน</th><th style="width:22%">ผู้รับผิดชอบ</th><th style="width:16%">กำหนดส่ง</th><th style="width:9%">สถานะ</th></tr></thead><tbody>
    ${A.length?A.map((a,i)=>`<tr><td>${i+1}</td><td>${esc(a.t)}</td><td>${esc(a.who||'')}</td><td>${a.due?thD(a.due):''}</td><td>${a.done?'เสร็จ':''}</td></tr>`).join(''):'<tr><td colspan="5">–</td></tr>'}</tbody></table>
  ${mtLines(o.iss).length?`<h3>เรื่องที่ต้องติดตาม / ยังไม่ได้ข้อยุติ</h3><ul>${mtLines(o.iss).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
  ${o.next?`<h3>ประชุมครั้งต่อไป</h3><p style="margin:2px 0">${esc(o.next)}</p>`:''}
  <table class="sg" style="margin-top:26px"><tr><td>..............................<br>ผู้บันทึก</td><td>..............................<br>ผู้ตรวจสอบ</td><td>..............................<br>ผู้แทนลูกค้า / ที่ปรึกษา</td></tr></table>
  <p class="ft">หากมีข้อแก้ไขกรุณาแจ้งภายใน 7 วันนับจากวันที่ได้รับบันทึกนี้ มิฉะนั้นถือว่ารับทราบตามบันทึกนี้ · จัดทำจากเสียงบันทึกการประชุมด้วยระบบช่วยสรุป${m.chk?' ตรวจทานโดย '+esc(m.chk):''}</p></div>`};

document.head.insertAdjacentHTML('beforeend',`<style>
.mt-ok{display:flex;gap:8px;align-items:flex-start;font-weight:600}.mt-ok input{margin-top:3px;width:18px;height:18px;flex:none}
.btn.mt-recb{background:#c62828;border-color:#c62828;color:#fff}.btn.mt-recb:disabled{opacity:.45}
.mt-live{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,#c62828 9%,transparent);border:1px solid color-mix(in srgb,#c62828 35%,transparent)}
.mt-live b{font-size:22px;font-variant-numeric:tabular-nums;min-width:74px}
.mt-dot{width:12px;height:12px;border-radius:50%;background:#e53935;display:inline-block;animation:mtBl 1.2s infinite}
@keyframes mtBl{50%{opacity:.25}}
.mt-lv{flex:1;min-width:80px;max-width:240px;height:8px;border-radius:4px;background:var(--line);overflow:hidden}.mt-lv i{display:block;height:100%;width:0;background:var(--good);transition:width .15s}
.mt-parts{margin:8px 0 0;padding-left:18px;font-size:13px}.mt-parts li{margin:2px 0}
.mt-err{color:var(--danger);margin:8px 0 0}.mt-busy{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 0}
.mt-spin{width:14px;height:14px;border:2px solid var(--line);border-top-color:var(--plan,#2A9DAB);border-radius:50%;display:inline-block;animation:mtSp 1s linear infinite}@keyframes mtSp{to{transform:rotate(360deg)}}
.mt-tx{margin-top:14px}.mt-tx summary{cursor:pointer;font-weight:600}.mt-tx textarea{width:100%;margin-top:6px;font-size:13px}
.mt-chk{margin:4px 0 8px;padding-left:4px;list-style:none}.mt-chk li{margin:3px 0}
.mt-setup{border-left:4px solid var(--warn-c,#E0A100)}
.mt-badge{position:fixed;bottom:18px;left:18px;z-index:60;display:flex;align-items:center;gap:6px;padding:6px 14px;border-radius:20px;border:0;background:#c62828;color:#fff;font:inherit;font-size:13px;box-shadow:0 4px 14px rgba(0,0,0,.25);cursor:pointer}
.mt-badge .mt-dot{background:#fff}.mt-badge b{font-variant-numeric:tabular-nums}
.mt-act input{width:100%}
label.inl{display:flex;align-items:center;gap:6px;font-size:13px}
@media print{.mt-badge{display:none}}
</style>`);

// ---- the project's เอกสาร page lists the meetings of that project (เอกสารประชุม); mtProjBox(pid) can be placed elsewhere too ----
function mtProjBox(pid){const L=mtL().filter(m=>m.pj===pid).slice().sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
  return `<section class="card"><h2><span>บันทึกการประชุมของโครงการนี้</span><small>MOM จากหน้า บันทึกประชุม (อัดเสียงแล้ว AI สรุป หรือพิมพ์เอง)</small><span class="sp"></span>
    <button type="button" class="btn sm" data-a="mtNewPj" data-pj="${pid}">+ ประชุมใหม่ของโครงการนี้</button></h2>
  <div class="tw"><table><thead><tr><th>เลขที่</th><th>วันที่</th><th>เรื่อง</th><th class="r">งานค้าง</th><th>สถานะ</th><th></th></tr></thead><tbody>
  ${L.length?L.map(m=>{const st=MTST[mtSt(m)]||MTST.new,oa=(m.act||[]).filter(a=>!a.done&&String(a.t||'').trim()).length;
    return `<tr><td><button type="button" class="btn ghost sm" data-a="mtOpen" data-id="${m.id}"><b>${esc(m.no)}</b></button></td><td>${thD(m.date)}</td><td>${esc(m.title||'')}</td><td class="r">${oa||''}</td>
    <td><span class="pill ${st[1]}">${st[0]}</span>${m.mom&&!m.chk?' <span class="pill warn">AI ร่าง</span>':''}</td>
    <td>${m.mom?`<button type="button" class="btn sm" data-a="print" data-k="mtg" data-id="${m.id}">พิมพ์ MOM</button>`:''}</td></tr>`}).join('')
  :`<tr><td colspan="6" class="empty">ยังไม่มีบันทึกการประชุมของโครงการนี้</td></tr>`}</tbody></table></div></section>`}
ACT.mtOpen=b=>{S.sel.mtg=b.dataset.id;ACT.go({dataset:{m:'co',k:'mtg'}});setTimeout(()=>{const e=$('#mtOne');if(e)e.scrollIntoView({block:'start'})},60)};
ACT.mtNewPj=b=>{const L=mtL(),m=Object.assign({id:uid()},NEW.mtgs(L),{pj:b.dataset.pj||''});const p=DB.projects[m.pj];if(p&&p.info&&p.info.cust)m.cust=p.info.cust;
  L.push(m);save();ACT.mtOpen({dataset:{id:m.id}})};
{const f=VIEWS.docs;VIEWS.docs=()=>{const h=f();return P&&!window.__mtDocsOwn?h+mtProjBox(P.id):h}}

// ---- 4.99.85: a meeting can belong to a job by our quotation that is not a project yet (user 2026-11-29: "ให้เลือกโครงการหรืองานตามใบเสนอราคาของเราได้ด้วย")
// m.q = quotation id; once that quotation becomes a project (Q.pj), m.pj follows by itself, so the project's เอกสาร page lists it
const mtQ=m=>m&&m.q?(CO().quotes||[]).find(q=>q.id===m.q)||null:null;
function mtWorkName(m){const p=m.pj&&DB.projects[m.pj]?DB.projects[m.pj].name||'':'',Q=mtQ(m);
  return p||(Q?`${Q.no||''} ${Q.title||''}`.trim():'')}
function mtWorkOpts(m){const Q=(CO().quotes||[]).filter(q=>!q.pj||!DB.projects[q.pj]||q.id===m.q).slice().reverse(),cur=m.q&&!m.pj?'q:'+m.q:m.pj?'p:'+m.pj:'';
  const o=(v,l)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`;
  return o('','–')+`<optgroup label="โครงการ">${projects().map(p=>o('p:'+p.id,p.name||'')).join('')}</optgroup>`
    +(Q.length?`<optgroup label="งานตามใบเสนอราคา (ยังไม่เป็นโครงการ)">${Q.map(q=>o('q:'+q.id,`${q.no||''} ${q.title||''}${q.cust?' · '+custName(q.cust):''}`)).join('')}</optgroup>`:'')}
document.addEventListener('change',e=>{if(e.target.id!=='mtWork')return;const m=mtGet(e.target.dataset.id);if(!m)return;const v=e.target.value;
  if(v.startsWith('q:')){const Q=(CO().quotes||[]).find(q=>q.id===v.slice(2));m.q=Q?Q.id:'';m.pj=Q&&Q.pj&&DB.projects[Q.pj]?Q.pj:'';if(Q&&Q.cust&&!m.cust)m.cust=Q.cust;if(Q&&!m.place&&Q.site)m.place=Q.site}
  else{m.q='';m.pj=v.startsWith('p:')?v.slice(2):'';const p=DB.projects[m.pj];if(p&&p.info&&p.info.cust&&!m.cust)m.cust=p.info.cust}
  save();render()});
function mtSyncPj(){((DB.co&&DB.co.mtgs)||[]).forEach(m=>{if(m&&m.q&&!m.pj){const Q=mtQ(m);if(Q&&Q.pj&&DB.projects[Q.pj])m.pj=Q.pj}})}
{const r=render;render=function(){try{mtSyncPj()}catch(e){}return r.apply(this,arguments)}}
// the quotation page shows its meetings too
{const f=CVIEWS.sales;CVIEWS.sales=()=>{const h=f();if(S.sub.sales!=='quote')return h;const Q=(CO().quotes||[]).find(q=>q.id===S.sel.quote);if(!Q)return h;
  const L=mtL().filter(m=>m.q===Q.id);
  return h+`<section class="card"><h2><span>บันทึกการประชุมของงานนี้</span><small>${esc(Q.no||'')} ${esc(Q.title||'')}</small><span class="sp"></span><button type="button" class="btn sm" data-a="mtNewQ" data-q="${Q.id}">+ ประชุมของงานนี้</button></h2>
  ${L.length?`<div class="tw"><table><tbody>${L.map(m=>`<tr><td><button type="button" class="btn ghost sm" data-a="mtOpen" data-id="${m.id}"><b>${esc(m.no)}</b></button></td><td>${thD(m.date)}</td><td>${esc(m.title||'')}</td><td>${m.mom?`<button type="button" class="btn sm" data-a="print" data-k="mtg" data-id="${m.id}">พิมพ์ MOM</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint" style="margin:0">ยังไม่มีบันทึกการประชุมของงานนี้</p>'}</section>`}}
ACT.mtNewQ=b=>{const Q=(CO().quotes||[]).find(q=>q.id===b.dataset.q);const L=mtL(),m=Object.assign({id:uid()},NEW.mtgs(L),{pj:'',q:Q?Q.id:''});
  if(Q){if(Q.pj&&DB.projects[Q.pj])m.pj=Q.pj;m.cust=Q.cust||'';m.place=Q.site||'';m.title=''}L.push(m);save();ACT.mtOpen({dataset:{id:m.id}})};
