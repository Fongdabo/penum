/* ---------- 4.99.86 ข้อมูลงานที่ประชุม: everything PM holds about the job being met on, right on the meeting page ----------
   User 2026-11-29: "อยากให้ดึงข้อมูลทั้งหมดของโครงการที่เราจะประชุมมาไว้ที่นี้ จะได้ไม่ต้องเปิดไปมา" — e.g. presentation files, the
   quotation, งวดงาน, reports from site — files open, download and can be added from here; meetings are with the customer or internal etc.
   - m.kind: cust (กับลูกค้า), in (ภายในบริษัท), sub (ผู้รับเหมาช่วง / ผู้ขาย), site (ประชุมหน้างาน). Old meetings: cust when a customer is set.
     Only 'in' shows our costs, margin and supplier POs (so the screen can be shown to a customer); 'sub' also hides selling prices and billing.
   - The panel (mxBox) reads the project (DB.projects[m.pj]) and/or the quotation (m.q, or quotations of that project).
   - Files: the project's แฟ้มเอกสารโครงการ (P.pfiles, 989-project-files.js); a job that is still only a quotation keeps them in Q.pfiles,
     same shape, moved into the project once the quotation becomes one (mxMoveQ in render). Both are in photoKeys (280).
   - The same facts go to the AI summary as meta.context (mxText), with the same hiding rules.
   - Action items are follow-up tasks: one list of every open item on the meeting page (mxTodo), and items due within 2 days or late
     go into ต้องดูวันนี้ (alerts). ผู้รับผิดชอบ offers staff names.
   - The printed MOM differs per kind (mxPrint wraps PRINT.mtg): title, signature boxes, "เอกสารภายใน" mark. ---------- */
const MXK=[['cust','ประชุมกับลูกค้า'],['in','ประชุมภายในบริษัท'],['sub','ประชุมกับผู้รับเหมาช่วง / ผู้ขาย'],['site','ประชุมหน้างาน']];
const mxKind=m=>m&&MXK.some(k=>k[0]===m.kind)?m.kind:m&&m.cust?'cust':'in';
const mxKindN=m=>(MXK.find(k=>k[0]===mxKind(m))||MXK[1])[1];
const mxIn=m=>mxKind(m)==='in',mxMoney=m=>mxKind(m)!=='sub';
// a new meeting starts as one with the customer, so costs stay hidden until someone picks ภายในบริษัท
{const f=NEW.mtgs;NEW.mtgs=arr=>Object.assign(f(arr),{kind:'cust'})}
const mxPj=m=>m&&m.pj&&DB.projects[m.pj]||null;
const mxQs=m=>{const C=CO(),L=(C.quotes||[]).filter(q=>(m.q&&q.id===m.q)||(m.pj&&q.pj===m.pj));return L};
const mxCut=(s,k=90)=>{s=String(s||'').replace(/\s+/g,' ').trim();return s.length>k?s.slice(0,k-1)+'…':s};
const mxQRev=Q=>{const L=Q.revs||[];return L.length?'Rev.'+(L[L.length-1].n??L.length-1):''};
const mxDocs=x=>{if(!x)return [];if(!Array.isArray(x.pfiles))x.pfiles=[];return x.pfiles};
// where the job's files live: the project, else the (first) quotation
function mxOwner(m){const p=mxPj(m);if(p)return {o:'p:'+p.id,x:p};const Q=mxQs(m)[0];return Q?{o:'q:'+Q.id,x:Q}:null}
function mxFind(o){if(!o)return null;const id=o.slice(2);return o[0]==='p'?DB.projects[id]||null:(CO().quotes||[]).find(q=>q.id===id)||null}

// ---- everything the panel and the AI need, gathered once ----
function mxData(m){const p=mxPj(m),Qs=mxQs(m),R={p,Qs,kind:mxKind(m),inn:mxIn(m),money:mxMoney(m)};
  R.quotes=Qs.map(Q=>{let c=null;try{c=qCalc(Q)}catch(e){}const st=(QST.find(s=>s[0]===Q.status)||QST[0])[1];
    return {Q,st,rev:mxQRev(Q),grand:c?c.grand:0,net:c?c.net:0,cost:c?c.cost:0,pay:(Q.qpay||[]).filter(x=>x&&(x.desc||n(x.pct)))}});
  if(p)withP(p,()=>{let K=null;try{K=pjKpi(p)}catch(e){}R.k=K;
    const C=K?K.C:contract(),bs=billsSorted();
    R.inst=(P.inst||[]).map(it=>{const b=bs.find(x=>x.inst===it.id)||null;return {it,b,amt:C.total*n(it.pct)/100,st:b?(BSTAT.find(s=>s[0]===b.status)||BSTAT[0])[1]:''}});
    R.bills=bs.filter(b=>!(P.inst||[]).some(it=>it.id===b.inst)).map(b=>{let c=null;try{c=billCalc(b)}catch(e){}return {b,net:c?c.net:0,st:(BSTAT.find(s=>s[0]===b.status)||BSTAT[0])[1]}});
    if(K&&K.T)R.cost={bud:n(K.T.bud),com:n(K.T.com)};
    R.daily=(P.daily||[]).slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,5);
    R.open=[
      ['RFI รอคำตอบ',(P.rfis||[]).filter(r=>r.status!=='closed'&&r.status!=='ans').map(r=>`${r.no} ${r.subject||''}${okD(r.due)?' · ตอบภายใน '+thD(r.due):''}`),{k:'site',s:'rfi'}],
      ['งานเพิ่ม-ลด (VO) รออนุมัติ',(P.vos||[]).filter(v=>v.status==='pending').map(v=>`${v.no} ${v.desc||''}${R.money?' · '+(v.type==='omit'?'-':'')+fmt(v.amt)+' บาท':''}`),{k:'site',s:'vo'}],
      ['เอกสารรออนุมัติ (Submittal)',(P.subm||[]).filter(r=>r.status==='pending'&&okD(r.date)).map(r=>`${r.no} ${r.title||''}`),{k:'docs'}],
      ['Punch list / ปัญหาหน้างานค้าง',(P.punch||[]).filter(r=>r.status!=='done').map(r=>`${r.no} ${r.item||''} ${r.loc||''}${okD(r.due)?' · '+thD(r.due):''}`),{k:'hand',s:'punch'}],
      ...(R.inn?[['ของส่งล่าช้า (PO)',(P.pos||[]).filter(po=>{try{return poState(po).k==='bad'}catch(e){return false}}).map(po=>`${po.no} ${typeof vName==='function'?vName(po.vid):''} · กำหนด ${thD(po.due)}`),{k:'buy',s:'po'}]]:[]),
      ['ขอเบิกวัสดุรอดำเนินการ',(P.mreq||[]).filter(r=>r.status==='req').map(r=>`${r.no||''} ${thD(r.date)} ${mxCut(r.where||r.note||'',60)}`),{k:'buy'}]
    ].filter(x=>x[1].length)});
  // earlier meetings of the same job: what is still open
  R.prev=mtL().filter(x=>x.id!==m.id&&((m.pj&&x.pj===m.pj)||(m.q&&x.q===m.q))).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
  R.acts=[].concat(...R.prev.map(x=>(x.act||[]).filter(a=>!a.done&&String(a.t||'').trim()).map(a=>({a,m:x}))));
  R.iss=R.prev.length&&R.prev[0].mom?mtLines(R.prev[0].mom.iss):[];
  const O=mxOwner(m);R.own=O;R.docs=O?mxDocs(O.x):[];
  return R}

// ---- the panel ----
function mxBox(m){if(!m.pj&&!m.q)return `<div class="mx-none hint">เลือก <b>โครงการ / งานตามใบเสนอราคา</b> ด้านบน แล้วข้อมูลของงาน (ใบเสนอราคา งวดงาน รายงานหน้างาน แฟ้มเอกสาร เรื่องค้าง) จะขึ้นที่นี่</div>`;
  const D=mxData(m),p=D.p,off=!!S.mxOff;
  const hide=!D.inn?`<span class="pill ${D.kind==='cust'?'warn':''}" title="ประชุมภายในบริษัทเท่านั้นที่แสดงต้นทุน กำไร และใบสั่งซื้อผู้ขาย">ซ่อนต้นทุนและกำไร${D.money?'':' และราคาขาย'}</span>`:'<span class="pill">ภายใน: แสดงต้นทุนและกำไร</span>';
  const head=`<div class="mx-h"><b>ข้อมูลงานที่ประชุม</b><span class="hint">${esc(mtWorkName(m))}${custName(m.cust)?' · ผู้ว่าจ้าง: '+esc(custName(m.cust)):''}</span>${hide}<span class="sp"></span>
    <button type="button" class="btn ghost sm" data-a="mxTog">${off?'แสดง ▾':'ย่อ ▴'}</button></div>`;
  if(off)return `<div class="mx">${head}</div>`;
  const B=[],box=(t,body,btn='')=>B.push(`<div class="mx-b"><div class="mx-t"><b>${t}</b><span class="sp"></span>${btn}</div>${body}</div>`);
  const go=(k,s,l='เปิด')=>p?`<button type="button" class="btn ghost sm" data-a="go" data-m="pj" data-p="${p.id}" data-k="${k}"${s?` data-s="${s}"`:''}>${l} ›</button>`:'';
  // 0 files first: the thing people open most during a meeting
  B.push(mxFiles(m,D));
  // 1 the job
  if(p){const I=p.info||{},K=D.k;
    const own=mxOwnerName(p);
    box('โครงการ',`<dl class="mx-dl"><dt>ผู้ว่าจ้าง (ลูกค้า)</dt><dd>${esc(mxHirer(p)||'–')}</dd>${own?`<dt>เจ้าของงาน</dt><dd>${esc(own)}</dd>`:''}${I.site?`<dt>สถานที่</dt><dd>${esc(I.site)}</dd>`:''}
      <dt>ระยะเวลา</dt><dd>${thD(I.start)} – ${thD(I.finish)}</dd>
      ${K&&D.money?`<dt>มูลค่าสัญญา</dt><dd>${K.C.total?fmt(K.C.total)+' บาท':'<span class="muted">ยังไม่ได้ใส่ในข้อมูลโครงการ</span>'}</dd>`:''}
      ${K&&!(p.tasks||[]).length?`<dt>ความคืบหน้า</dt><dd><span class="muted">ยังไม่มีแผนงาน</span></dd>`:''}${K&&(p.tasks||[]).length?`<dt>ความคืบหน้า</dt><dd><span class="mx-bar"><i style="width:${Math.min(100,Math.max(0,K.act)).toFixed(1)}%"></i><s style="left:${Math.min(100,Math.max(0,K.plan)).toFixed(1)}%"></s></span>
        จริง ${fmt(K.act,1)}% · แผน ${fmt(K.plan,1)}%${K.act+3<K.plan?' <span class="pill bad">ช้ากว่าแผน</span>':''}</dd>`:''}
      ${K&&D.money&&(K.billed||K.recv)?`<dt>เบิกแล้ว / รับเงินแล้ว</dt><dd>${fmt(K.billed)} / ${fmt(K.recv)} บาท</dd>`:''}
      ${D.inn&&D.cost&&D.cost.bud?`<dt>งบต้นทุน / ใช้ไปแล้ว</dt><dd>${fmt(D.cost.bud)} / ${fmt(D.cost.com)} บาท (${fmt(D.cost.com*100/D.cost.bud,0)}%)</dd>`:''}</dl>`,go('dash','','ภาพรวม'))}
  // 2 quotations
  if(D.quotes.length)box('ใบเสนอราคา',`<table class="mx-tb"><tbody>${D.quotes.map(r=>`<tr><td><b>${esc(r.Q.no||'')}</b> ${esc(r.rev)}<br><small>${esc(mxCut(r.Q.title,60))}</small></td>
      <td><span class="pill ${r.Q.status==='won'?'ok':r.Q.status==='lost'?'bad':''}">${esc(r.st)}</span><br><small>${thD(r.Q.date)}</small></td>
      <td class="r">${D.money?`${fmt(r.grand)}<br><small>รวม VAT</small>`:''}${D.inn&&r.net?`<br><small class="${r.net>r.cost?'':'bad'}">กำไร ${fmt(r.net?(r.net-r.cost)*100/r.net:0,1)}%</small>`:''}</td>
      <td><button type="button" class="btn ghost sm" data-a="mxQ" data-id="${r.Q.id}">เปิด ›</button></td></tr>`).join('')}</tbody></table>`);
  // 3 instalments: the project's payment plan, else the quotation's payment terms
  if(D.money){const q=D.quotes.find(r=>r.pay.length);
    if(p&&(D.inst||[]).length)box('งวดงาน / งวดเงิน',`<table class="mx-tb"><thead><tr><th>งวด</th><th>เมื่อ</th><th class="r">%</th><th class="r">จำนวนเงิน</th><th>กำหนด</th><th>สถานะ</th></tr></thead><tbody>
      ${D.inst.map(x=>`<tr><td>${esc(x.it.no||'')}</td><td>${esc(mxCut(x.it.desc,32))}</td><td class="r">${fmt(x.it.pct,0)}</td><td class="r nw">${fmt(x.amt)}</td><td class="nw">${thD(x.it.date)}</td><td>${x.b?`<span class="pill ${x.b.status==='paid'?'ok':x.b.status==='draft'?'':'info'}">${esc(x.st)}</span> <small>${esc(x.b.no||'')}</small>`:'<small class="muted nw">ยังไม่เบิก</small>'}</td></tr>`).join('')}</tbody></table>`
      +((D.bills||[]).length?mxBills(D):''),go('cost','','งบและเบิกงวด'));
    else if(p&&(D.bills||[]).length)box('งวดงาน / งวดเงิน',mxBills(D),go('cost','','งบและเบิกงวด'));
    else if(q)box('งวดเงินตามใบเสนอราคา',`<table class="mx-tb"><thead><tr><th>งวด</th><th>เมื่อ</th><th class="r">%</th><th class="r">จำนวนเงิน (รวม VAT)</th></tr></thead><tbody>
      ${q.pay.map(x=>`<tr><td>${esc(x.no||'')}</td><td>${esc(mxCut(x.desc,60))}</td><td class="r">${fmt(x.pct,0)}</td><td class="r">${fmt(q.grand*n(x.pct)/100)}</td></tr>`).join('')}</tbody></table><small class="hint">${esc(q.Q.no||'')} · เมื่อได้งานจะกลายเป็นแผนงวดของโครงการ</small>`)}
  // 4 site reports
  if(p)box('รายงานจากหน้างาน',(D.daily||[]).length?`<ul class="mx-ul">${D.daily.map(d=>{const men=sum(d.men||[],x=>n(x.n)),ph=(d.photos||[]).length;
      return `<li><button type="button" class="btn ghost sm" data-a="mxDaily" data-p="${p.id}" data-id="${d.id}">${thD(d.date)}</button> ${esc(mxCut(d.work,110))}${d.issue?`<br><span class="mx-iss">ปัญหา: ${esc(mxCut(d.issue,100))}</span>`:''}
        <small class="muted">${men?' · คนงาน '+men+' คน':''}${ph?' · รูป '+ph:''}</small></li>`}).join('')}</ul>`:'<p class="hint" style="margin:0">ยังไม่มีรายงานประจำวัน</p>',go('site','daily','ทั้งหมด'));
  // 5 open matters
  if(p&&(D.open||[]).length)box('เรื่องที่ค้างอยู่',D.open.map(([t,L,g])=>`<div class="mx-o"><div class="mx-t"><span>${esc(t)} <b>${L.length}</b></span><span class="sp"></span>${go(g.k,g.s)}</div>
      <ul class="mx-ul">${L.slice(0,4).map(x=>`<li>${esc(mxCut(x,100))}</li>`).join('')}${L.length>4?`<li class="muted">และอีก ${L.length-4} รายการ</li>`:''}</ul></div>`).join(''));
  // 6 earlier meetings
  if(D.prev.length)box(`งานค้างจากประชุมก่อน <small class="muted">(${D.prev.length} ครั้ง)</small>`,(D.acts.length?`<ul class="mx-ul">${D.acts.slice(0,8).map(({a,m:x})=>`<li><label class="mx-ck"><input type="checkbox" data-t="chk" data-p="co.mtgs.${x.id}.act.${a.id}.done"> ${esc(mxCut(a.t,100))}</label>
      <small class="muted">${a.who?' · '+esc(a.who):''}${a.due?` · <span class="${a.due<today()?'bad':''}">${thD(a.due)}</span>`:''} · ${esc(x.no)}</small></li>`).join('')}${D.acts.length>8?`<li class="muted">และอีก ${D.acts.length-8} งาน</li>`:''}</ul>`:'<p class="hint" style="margin:0">งานจากประชุมก่อนเสร็จหมดแล้ว</p>')
    +(D.iss.length?`<div class="mx-t" style="margin-top:6px"><span>เรื่องที่ต้องติดตามจาก ${esc(D.prev[0].no)}</span></div><ul class="mx-ul">${D.iss.slice(0,5).map(x=>`<li>${esc(mxCut(x,100))}</li>`).join('')}</ul>`:''),
    `<button type="button" class="btn ghost sm" data-a="mtOpen" data-id="${D.prev[0].id}">${esc(D.prev[0].no)} ›</button>`);
  return `<div class="mx">${head}<div class="mx-g">${B.join('')}</div></div>`}
function mxBills(D){return `<table class="mx-tb"><tbody>${D.bills.map(x=>`<tr><td>${esc(x.b.no||'')}</td><td>${thD(x.b.date)}</td><td class="r">${fmt(x.net)}</td><td><span class="pill ${x.b.status==='paid'?'ok':''}">${esc(x.st)}</span></td></tr>`).join('')}</tbody></table>`}
function mxFiles(m,D){const O=D.own;if(!O)return '';const L=D.docs.filter(d=>(d.files||[]).length),cats=typeof PDCAT!=='undefined'?PDCAT:[['oth','อื่น ๆ']];
  const catOf=d=>cats.some(c=>c[0]===d.cat)?d.cat:'oth';
  // 4.99.91: the old category select looked like a filter (user: "เลือกนำเสนอ/พรีเซนแล้วไม่ขึ้นเลย"); now chips filter, new files take their category from the name
  const by=cats.map(([k,l])=>[k,l,L.filter(d=>catOf(d)===k)]).filter(x=>x[2].length),cur=S.mxCat&&by.some(x=>x[0]===S.mxCat)?S.mxCat:'';
  const row=d=>(d.files||[]).map((f,i)=>`<li><span class="mx-ext">${esc(typeof pdcExt==='function'?pdcExt(f):'')}</span>
      <button type="button" class="btn ghost sm mx-fn" data-a="mxOpen" data-o="${O.o}" data-d="${d.id}" data-i="${i}" title="เปิด ${esc(f.name||'')}">${esc(mxCut(d.files.length>1?f.name:(d.name||f.name),60))}</button>
      <small class="muted">${d.rev?'Rev.'+esc(d.rev)+' · ':''}${thD(d.date)}${typeof pdcSize==='function'&&f.size?' · '+pdcSize(f.size):''}</small>
      <button type="button" class="btn ghost sm" data-a="mxOpen" data-dl="1" data-o="${O.o}" data-d="${d.id}" data-i="${i}" title="ดาวน์โหลด" aria-label="ดาวน์โหลด ${esc(f.name||'')}">⤓</button></li>`).join('');
  const where=O.o[0]==='p'?'แฟ้มเอกสารโครงการ':'แฟ้มเอกสารของใบเสนอราคา '+esc(O.x.no||'');
  const chips=by.length>1?`<div class="mx-chips" role="group" aria-label="กรองตามหมวด"><button type="button" class="mx-chip" data-a="mxCatF" data-c="" aria-pressed="${!cur}">ทั้งหมด <b>${L.length}</b></button>${by.map(([k,l,ds])=>`<button type="button" class="mx-chip" data-a="mxCatF" data-c="${k}" aria-pressed="${cur===k}">${esc(l)} <b>${ds.length}</b></button>`).join('')}</div>`:'';
  const show=by.filter(x=>!cur||x[0]===cur);
  return `<div class="mx-b mx-f"><div class="mx-t"><b>แฟ้มเอกสาร</b><small class="muted">${where} · ${L.length} เรื่อง</small><span class="sp"></span>
    <button type="button" class="btn sm" data-a="mxAdd" data-o="${O.o}">+ เพิ่มไฟล์</button><button type="button" class="btn ghost sm" data-a="mxImport" data-o="${O.o}" title="ไฟล์ .penfiles ที่รวมเอกสารหลายเรื่องไว้ในไฟล์เดียว">นำเข้าชุดเอกสาร…</button>${O.o[0]==='p'?`<button type="button" class="btn ghost sm" data-a="go" data-m="pj" data-p="${O.x.id}" data-k="docs">แฟ้มทั้งหมด ›</button>`:''}</div>
    ${chips}
    ${show.length?show.map(([k,l,ds])=>`<div class="mx-c">${esc(l)} <small class="muted">${ds.length}</small></div><ul class="mx-ul mx-fl">${ds.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(row).join('')}</ul>`).join('')
      :'<p class="hint" style="margin:0">ยังไม่มีไฟล์ในแฟ้มของงานนี้ กด “+ เพิ่มไฟล์” เพื่อแนบไฟล์พรีเซนต์ แบบ สเปค หรือเอกสารอื่น (หมวดตั้งจากชื่อไฟล์ เช่น .pptx เป็นงานนำเสนอ) หรือ “นำเข้าชุดเอกสาร…” ถ้ามีไฟล์ .penfiles ไฟล์จะอยู่ในแฟ้มเอกสารของงานนี้ เปิดจากหน้าโครงการได้ด้วย</p>'}</div>`}
ACT.mxCatF=b=>{S.mxCat=b.dataset.c||'';render()};
// นำเข้าชุดเอกสาร (.penfiles) into this job's folder; a document already here is replaced when its files changed (a newer set)
async function mxImportSet(L,J){const have=new Map(L.map((d,i)=>[d.id,i]));let nd=0,nu=0,nf=0;const cats=typeof PDCAT!=='undefined'?PDCAT:[];
  for(const d of J.docs){if(!d||!d.id)continue;const old=have.has(d.id)?L[have.get(d.id)]:null;
    const keys=(d.files||[]).map(f=>f.k).join('|');if(old&&(old.files||[]).map(f=>f.k).join('|')===keys)continue;
    const x={id:d.id,cat:cats.some(c=>c[0]===d.cat)?d.cat:'oth',name:String(d.name||''),rev:d.rev==null?'':String(d.rev),date:d.date||'',by:d.by||'',note:d.note||'',files:[]};
    for(const f of d.files||[]){const v=J.data&&J.data[f.k];if(!f.k||!v)continue;try{await IDB.put(f.k,v);phCache[f.k]=v;x.files.push({k:f.k,name:f.name,type:f.type||'',size:f.size||0});nf++}catch(e){console.warn('mxImport',f.name,e)}}
    if(old){L[have.get(d.id)]=x;nu++}else{L.push(x);nd++}}
  return {nd,nu,nf}}
ACT.mxImport=b=>{const o=b.dataset.o,fi=$('#fileIn');if(!fi)return;fi.accept='.penfiles,.json';fi.multiple=false;
  fi.onchange=async()=>{const file=fi.files[0];fi.value='';fi.accept='';fi.onchange=null;if(!file)return;let J;
    try{J=JSON.parse(await file.text())}catch(e){toast('ไฟล์นี้ไม่ใช่ชุดเอกสาร PENUM');return}
    if(!J||J.fmt!=='penum-pfiles'||!Array.isArray(J.docs)){toast('ไฟล์นี้ไม่ใช่ชุดเอกสาร PENUM');return}
    const x=mxFind(o);if(!x){toast('ไม่พบงานนี้แล้ว');return}toast('กำลังนำเข้า…');
    const r=await mxImportSet(mxDocs(x),J);S.mxCat='';save();render();
    toast(r.nd||r.nu?`นำเข้า ${r.nd} เอกสาร${r.nu?` อัปเดต ${r.nu} เอกสาร`:''} (${r.nf} ไฟล์) แล้ว`:'เอกสารชุดนี้อยู่ในแฟ้มของงานนี้ครบแล้ว')};fi.click()};
// ---- actions ----
ACT.mxTog=()=>{S.mxOff=!S.mxOff;saveUI();render()};
ACT.mxQ=b=>{S.sel.quote=b.dataset.id;ACT.go({dataset:{m:'co',k:'sales',s:'quote'}})};
ACT.mxDaily=b=>{ACT.go({dataset:{m:'pj',p:b.dataset.p,k:'site',s:'daily'}});S.sel.daily=b.dataset.id;render()};
ACT.mxOpen=async b=>{const x=mxFind(b.dataset.o),d=x&&mxDocs(x).find(y=>y.id===b.dataset.d),f=d&&(d.files||[])[+b.dataset.i];if(!f)return;
  const v=await phSrc(f.k);if(!v){toast('ไม่พบไฟล์ในเครื่องนี้ ให้เครื่องที่แนบไฟล์เชื่อมคลาวด์หรือโฟลเดอร์ก่อน');return}
  let blob;try{blob=await (await fetch(v)).blob()}catch(e){toast('เปิดไฟล์ไม่ได้');return}
  const ty=blob.type||f.type||'';
  if(!b.dataset.dl&&/^(application\/pdf|image\/|text\/plain)/.test(ty)){const u=URL.createObjectURL(blob),w=window.open(u,'_blank');setTimeout(()=>URL.revokeObjectURL(u),60000);if(w)return}
  download(f.name||'file',blob,ty||'application/octet-stream')};
ACT.mxAdd=b=>{const o=b.dataset.o,fi=$('#fileIn');if(!fi)return;const cat='';fi.accept='';fi.multiple=true;
  fi.onchange=async()=>{const fs=[...fi.files];fi.value='';fi.multiple=false;if(!fs.length)return;const x=mxFind(o);if(!x){toast('ไม่พบงานนี้แล้ว');return}const L=mxDocs(x);let k0=0;
    for(const file of fs){if(file.size>25e6){toast(`${file.name} ใหญ่เกิน 25 MB ข้ามไฟล์นี้`);continue}
      try{const v=await pdcRead(file),k='pf-'+uid();await IDB.put(k,v);phCache[k]=v;
        L.push({id:uid(),cat:cat||pdcGuess(file.name),name:file.name.replace(/\.[a-z0-9]+$/i,'').replace(/[-_]+/g,' ').trim(),rev:'',date:today(),by:(me()||{}).name||'',note:'',
          files:[{k,name:file.name,type:file.type||'',size:file.size}]});k0++}
      catch(err){console.warn('mxAdd',file.name,err);toast(`แนบ ${file.name} ไม่ได้`)}}
    if(k0){S.mxCat='';save();render();toast(`เพิ่ม ${k0} ไฟล์ในแฟ้มเอกสารของงานนี้แล้ว หมวดตั้งจากชื่อไฟล์ แก้ได้ที่ แฟ้มทั้งหมด`)}};fi.click()};
// a quotation's files move into the project once it becomes one
function mxMoveQ(){((DB.co&&DB.co.quotes)||[]).forEach(Q=>{if(!Q||!Array.isArray(Q.pfiles)||!Q.pfiles.length)return;const p=Q.pj&&DB.projects[Q.pj];if(!p)return;
  const L=mxDocs(p);Q.pfiles.forEach(d=>{if(!L.some(x=>x.id===d.id))L.push(d)});Q.pfiles=[]})}
{const r=render;render=function(){try{mxMoveQ()}catch(e){}return r.apply(this,arguments)}}

// ---- on the meeting page: kind of meeting in the form, the panel above the recorder ----
{const f=mtOne;mtOne=function(m){const h=f(m),k=mxKind(m);
  const sel=`<label>ประเภทการประชุม<select data-p="co.mtgs.${m.id}.kind">${MXK.map(([v,l])=>`<option value="${v}"${v===k?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
  return h.replace('<div class="form">','<div class="form">'+sel).replace(`<span>${esc(m.no)} `,`<span><span class="pill mx-k mx-k-${k}">${esc(mxKindN(m))}</span> ${esc(m.no)} `)}}
{const f=mtRecBox;mtRecBox=function(m,...a){let x='';try{x=mxBox(m)}catch(e){console.warn('mxBox',e)}return x+f(m,...a)}}
// ผู้รับผิดชอบ: staff names to pick
{const f=mtMomBox;mtMomBox=function(m){const h=f(m);if(!m.mom)return h;
  const names=[...new Set([...(CO().staff||[]).filter(s=>s.active!==false).map(s=>s.name),...String(m.who||'').split(/[,\n]+/).map(x=>x.trim())].filter(Boolean))];
  return h.replace(/(data-p="co\.mtgs\.[^"]+\.act\.[^".]+\.who")/g,'$1 list="mxStaff"')+`<datalist id="mxStaff">${names.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`}}

// ---- the facts for the AI summary (same hiding as the panel) ----
function mxText(m){if(!m.pj&&!m.q)return '';let D;try{D=mxData(m)}catch(e){return ''}const p=D.p,T=[];
  if(p){const I=p.info||{},K=D.k;T.push(`โครงการ: ${p.name||''}${mxHirer(p)?' · ผู้ว่าจ้าง (ลูกค้าของเรา) '+mxHirer(p):''}${mxOwnerName(p)?' · เจ้าของงาน '+mxOwnerName(p):''}${I.site?' · '+I.site:''} · ${I.start||''} ถึง ${I.finish||''}`);
    if(K)T.push(`ความคืบหน้า: จริง ${fmt(K.act,1)}% แผน ${fmt(K.plan,1)}%${D.money?` · มูลค่าสัญญา ${fmt(K.C.total)} บาท · เบิกแล้ว ${fmt(K.billed)} รับเงินแล้ว ${fmt(K.recv)}`:''}`);
    if(D.inn&&D.cost&&D.cost.bud)T.push(`ต้นทุน (ภายใน): งบ ${fmt(D.cost.bud)} ใช้ไป ${fmt(D.cost.com)}`)}
  D.quotes.forEach(r=>T.push(`ใบเสนอราคา ${r.Q.no||''} ${r.rev} ${r.Q.title||''} · ${r.st}${D.money?' · '+fmt(r.grand)+' บาทรวม VAT':''}${D.inn&&r.net?' · กำไร '+fmt((r.net-r.cost)*100/r.net,1)+'%':''}`));
  if(D.money&&(D.inst||[]).length)T.push('งวดงาน: '+D.inst.map(x=>`งวด ${x.it.no} ${mxCut(x.it.desc,40)} ${fmt(x.it.pct,0)}%${x.it.date?' '+x.it.date:''}${x.b?' ('+x.st+')':''}`).join('; '));
  else if(D.money){const q=D.quotes.find(r=>r.pay.length);if(q)T.push('งวดเงินตามใบเสนอราคา: '+q.pay.map(x=>`งวด ${x.no} ${mxCut(x.desc,40)} ${fmt(x.pct,0)}%`).join('; '))}
  (D.daily||[]).slice(0,3).forEach(d=>T.push(`รายงานหน้างาน ${d.date}: ${mxCut(d.work,160)}${d.issue?' · ปัญหา: '+mxCut(d.issue,120):''}`));
  (D.open||[]).forEach(([t,L])=>T.push(`${t}: ${L.slice(0,6).map(x=>mxCut(x,80)).join('; ')}`));
  if(D.acts.length)T.push('งานค้างจากประชุมก่อน: '+D.acts.slice(0,10).map(({a,m:x})=>`${mxCut(a.t,80)}${a.who?' ('+a.who+')':''}${a.due?' ภายใน '+a.due:''} [${x.no}]`).join('; '));
  if(D.iss.length)T.push(`เรื่องที่ต้องติดตามจาก ${D.prev[0].no}: `+D.iss.slice(0,6).map(x=>mxCut(x,80)).join('; '));
  const F=D.docs.filter(d=>(d.files||[]).length);if(F.length)T.push('ไฟล์ในแฟ้ม: '+F.slice(0,15).map(d=>`${d.name}${d.rev?' Rev.'+d.rev:''}`).join(', '));
  return T.join('\n').slice(0,8000)}
{const f=mtCall;mtCall=function(x,...a){if(x&&!(x instanceof FormData)&&x.op==='sum'&&x.meta){const m=mtL().find(y=>y.id===MT.busy)||null;
    if(m){x.meta.kind=mxKind(m);const c=mxText(m);if(c)x.meta.context=c}}return f(x,...a)}}

// ---- action items are follow-up tasks: one list on the meeting page, due ones in ต้องดูวันนี้ ----
function mxTodoAll(){const R=[];mtL().forEach(m=>(m.act||[]).forEach(a=>{if(!a.done&&String(a.t||'').trim())R.push({a,m})}));
  return R.sort((x,y)=>(x.a.due||'9999').localeCompare(y.a.due||'9999'))}
function mxTodo(){const R=mxTodoAll();if(!R.length)return '';const td=today(),mine=(me()||{}).name||'',only=!!S.mxMine&&mine;
  const L=only?R.filter(r=>String(r.a.who||'').includes(mine)):R,max=S.mxAll?L.length:8;
  return `<section class="card"><h2><span>งานจากประชุมที่ยังไม่เสร็จ</span><small>${R.length} งาน · ติ๊กเมื่อเสร็จ งานที่ใกล้กำหนดขึ้นใน ต้องดูวันนี้ ด้วย</small><span class="sp"></span>
    ${mine?`<label class="inl"><input type="checkbox" data-a="mxMine"${only?' checked':''}> เฉพาะของฉัน (${esc(mine)})</label>`:''}</h2>
  <div class="tw"><table><thead><tr><th class="c">เสร็จ</th><th>งาน</th><th>ผู้รับผิดชอบ</th><th>กำหนด</th><th>จากประชุม</th></tr></thead><tbody>
  ${L.slice(0,max).map(({a,m})=>`<tr><td class="c"><input type="checkbox" data-t="chk" data-p="co.mtgs.${m.id}.act.${a.id}.done" aria-label="เสร็จแล้ว"></td><td>${esc(a.t)}</td><td>${esc(a.who||'')}</td>
    <td style="white-space:nowrap">${a.due?`<span class="${a.due<td?'pill bad':a.due<=addD(td,2)?'pill warn':''}">${thD(a.due)}</span>`:'<span class="muted">–</span>'}</td>
    <td><button type="button" class="btn ghost sm" data-a="mtOpen" data-id="${m.id}">${esc(m.no)}</button> <small class="muted">${esc(mxCut(mtWorkName(m)||m.title,40))}</small></td></tr>`).join('')
    ||'<tr><td colspan="5" class="empty">ไม่มีงานของคุณที่ค้าง</td></tr>'}
  ${L.length>max?`<tr><td colspan="5"><button type="button" class="btn ghost sm" data-a="mxAll">ดูทั้งหมด ${L.length} งาน</button></td></tr>`:''}</tbody></table></div></section>`}
ACT.mxMine=()=>{S.mxMine=!S.mxMine;render()};ACT.mxAll=()=>{S.mxAll=!S.mxAll;render()};
{const f=mtList;mtList=function(L){const h=f(L);let t='';try{t=mxTodo()}catch(e){}if(!t)return h;const i=h.indexOf('<section class="card"><h2><span>บันทึกประชุม</span>');return i<0?h+t:h.slice(0,i)+t+h.slice(i)}}
{const f=alerts;alerts=function(){const A=f(),td=today(),soon=addD(td,2);
  try{mxTodoAll().forEach(({a,m})=>{if(!okD(a.due)||a.due>soon)return;A.push({lv:a.due<td?'bad':'warn',kind:'งานจากประชุม',p:mxPj(m),txt:`${a.t}${a.who?' · '+a.who:''} (${m.no})`,due:a.due,go:{m:'co',k:'mtg'}})})}catch(e){}
  return A.sort((x,y)=>(x.lv==='bad'?0:1)-(y.lv==='bad'?0:1)||String(x.due).localeCompare(String(y.due)))}}

// ---- the printed MOM follows the kind of meeting ----
const MXPR={cust:{t:'บันทึกการประชุมร่วมกับลูกค้า (Minutes of Meeting)',s:co=>[`ผู้แทน ${co}`,'ผู้แทนลูกค้า']},
  in:{t:'บันทึกการประชุมภายใน (Internal Meeting)',s:()=>['ผู้บันทึก','ผู้ตรวจสอบ','ผู้อนุมัติ'],int:1},
  sub:{t:'บันทึกการประชุมกับผู้รับเหมาช่วง / ผู้ขาย (Minutes of Meeting)',s:co=>[`ผู้แทน ${co}`,'ผู้แทนผู้รับเหมาช่วง / ผู้ขาย']},
  site:{t:'บันทึกการประชุมหน้างาน (Site Meeting Minutes)',s:co=>[`ผู้แทน ${co}`,'ผู้ควบคุมงาน / ที่ปรึกษา','ผู้แทนลูกค้า']}};
{const f=PRINT.mtg;PRINT.mtg=id=>{let h=f(id);const m=mtGet(id);if(!m||!h)return h;const K=MXPR[mxKind(m)],co=esc(CO().name||'บริษัท');
  h=h.replace('บันทึกการประชุม (Minutes of Meeting)',K.t);
  const sg=K.s(co),w=Math.floor(100/sg.length);
  h=h.replace(/<table class="sg"[\s\S]*?<\/table>/,`<table class="sg" style="margin-top:26px"><tr>${sg.map(x=>`<td style="width:${w}%">..............................<br>${x}<br><small>วันที่ ........../........../..........</small></td>`).join('')}</tr></table>`);
  if(K.int)h=h.replace(/<p class="ft">หากมีข้อแก้ไข[^·]*· /,'<p class="ft">เอกสารภายในบริษัท ห้ามส่งให้บุคคลภายนอก · ').replace('<h1 ','<div style="text-align:right;margin-top:6px"><span class="dr" style="color:#555;border-color:#555">เอกสารภายใน</span></div><h1 ');
  return h}}
if(typeof SBKW==='object')SBKW['co.mtg']=(SBKW['co.mtg']||'')+' ข้อมูลงาน ข้อมูลโครงการ งวดงาน รายงานหน้างาน ไฟล์พรีเซนต์ แฟ้มเอกสาร ดาวน์โหลดไฟล์ ประชุมลูกค้า ประชุมภายใน ประชุมหน้างาน ผู้รับเหมาช่วง งานจากประชุม';

document.head.insertAdjacentHTML('beforeend',`<style>
.mx{color:var(--ink);border:1px solid var(--line);border-radius:12px;background:var(--sunk);padding:10px 12px;margin:12px 0}
.mx-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.mx-h .sp,.mx-t .sp{flex:1}
.mx-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:10px;margin-top:8px}
.mx-b{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0;max-height:330px;overflow:auto}
.mx-f{max-height:none}.mx .nw{white-space:nowrap}
.mx-f{grid-column:1/-1}
.mx-t{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px}
.mx-dl{display:grid;grid-template-columns:max-content 1fr;gap:3px 10px;margin:0;font-size:13px}.mx-dl dt{color:var(--muted)}.mx-dl dd{margin:0}
.mx-bar{position:relative;display:inline-block;width:90px;height:8px;border-radius:4px;background:var(--line);vertical-align:middle;margin-right:6px}
.mx-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:var(--accent)}.mx-bar s{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--danger,#c62828)}
.mx-tb{width:100%;border-collapse:collapse;font-size:12.5px}.mx-tb td,.mx-tb th{padding:3px 4px;border-bottom:1px solid var(--line);vertical-align:top;text-align:left}.mx-tb .r{text-align:right}
.mx-ul{margin:0;padding-left:16px;font-size:13px}.mx-ul li{margin:2px 0}.mx-fl{list-style:none;padding-left:0}.mx-fl li{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.mx-iss{color:var(--warn-c,#b45309)}.mx-o+.mx-o{margin-top:6px;border-top:1px dashed var(--line);padding-top:4px}
.mx-c{font-weight:600;font-size:12.5px;margin:6px 0 2px;color:var(--muted)}
.mx-ext{font-size:10.5px;font-weight:700;border:1px solid var(--line);border-radius:4px;padding:0 4px;min-width:30px;text-align:center}
.mx-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 2px}.mx-chip{font:inherit;font-size:12.5px;padding:3px 10px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--ink);cursor:pointer}.mx-chip b{font-weight:600;color:var(--muted);margin-left:2px}.mx-chip[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
.mx-fn{text-align:left;max-width:100%;white-space:normal}.mx-ck{display:inline;font-weight:400}.mx-none{margin:10px 0}
.mx-k{font-weight:600}.mx-k-cust{background:var(--warn-soft,#fff4dc);color:var(--warn-c,#8a5a00)}.mx-k-in{background:var(--accent-soft,#e6f1f3);color:var(--accent,#1f6f78)}.mx-k-sub{background:rgba(129,140,248,.16);color:var(--accent-2,#5b3ea8)}.mx-k-site{background:var(--good-soft,#e8f4e6);color:var(--good,#2f6b2a)}
@media (max-width:700px){.mx-g{grid-template-columns:1fr}}
</style>`);

// ---- 4.99.87 หัวกระดาษ: our letterhead, the employer's (the customer, with a logo kept on the customer), or none for pre-printed paper
// User 2026-11-29: "มีให้เลือกด้วยว่าจะเอาหัวกระดาษใคร เช่นหัวกระดาษเราหรือของคนที่จ้างเรา". m.lh: own (default) | cust | none.
const MXLH=[['own','หัวกระดาษบริษัทเรา'],['cust','หัวกระดาษผู้ว่าจ้าง (ลูกค้า)'],['none','ไม่มีหัวกระดาษ (พิมพ์ลงกระดาษหัวจดหมาย)']];
const mxLh=m=>MXLH.some(x=>x[0]===m.lh)?m.lh:'own';
const mxCust=m=>m&&m.cust?(CO().customers||[]).find(c=>c.id===m.cust)||null:null;
function mxLhField(m){const k=mxLh(m),c=mxCust(m);
  const sel=`<label>หัวกระดาษใบพิมพ์ MOM<select data-p="co.mtgs.${m.id}.lh">${MXLH.map(([v,l])=>`<option value="${v}"${v===k?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
  if(k!=='cust')return sel;
  const note=!c?'<span class="hint" style="color:var(--warn-c,#b45309)">เลือกลูกค้าก่อน หัวกระดาษจะใช้ชื่อ ที่อยู่ และโลโก้ของลูกค้า</span>'
    :c.logo?`<span class="mx-lhl"><img src="${esc(c.logo)}" alt="โลโก้ ${esc(c.name||'')}"><button type="button" class="btn ghost sm" data-a="mxLogo" data-c="${c.id}">เปลี่ยนโลโก้</button><button type="button" class="btn ghost sm" data-a="mxLogoDel" data-c="${c.id}">ลบ</button></span>`
    :`<span class="mx-lhl"><button type="button" class="btn sm" data-a="mxLogo" data-c="${c.id}">+ ใส่โลโก้ของ ${esc(mxCut(c.name,30))}</button><small class="hint">ไม่ใส่ก็ได้ จะใช้ชื่อและที่อยู่แทน</small></span>`;
  return sel+`<div class="mx-lhn">${note}</div>`}
ACT.mxLogo=b=>{const c=(CO().customers||[]).find(x=>x.id===b.dataset.c),f=$('#fileIn');if(!c||!f)return;f.accept='image/*';f.multiple=false;
  f.onchange=async()=>{const file=f.files[0];f.value='';f.onchange=null;if(!file)return;
    const url=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(file)}),im=new Image();im.src=url;await im.decode().catch(()=>{});
    const k=Math.min(1,400/Math.max(im.naturalWidth||1,im.naturalHeight||1)),cv=document.createElement('canvas');cv.width=Math.round(im.naturalWidth*k)||1;cv.height=Math.round(im.naturalHeight*k)||1;
    cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);c.logo=cv.toDataURL('image/png');save();render();toast(`ใส่โลโก้ของ ${c.name||'ลูกค้า'} แล้ว ใช้ได้ทุกประชุมของลูกค้านี้`)};f.click()};
ACT.mxLogoDel=b=>{const c=(CO().customers||[]).find(x=>x.id===b.dataset.c);if(c&&confirm('ลบโลโก้ของลูกค้านี้?')){delete c.logo;save();render()}};
{const f=mtOne;mtOne=function(m){const h=f(m);const i=h.indexOf('<label class="w2">ผู้เข้าประชุม');return i<0?h:h.slice(0,i)+mxLhField(m)+h.slice(i)}}
{const f=PRINT.mtg;PRINT.mtg=id=>{let h=f(id);const m=mtGet(id);if(!m||!h)return h;const k=mxLh(m),C=CO();if(k==='own')return h;
  const i=h.indexOf('<div class="hd"><div>'),j=i<0?-1:h.indexOf('</div>',i+21);if(i<0||j<0)return h;
  let left;
  if(k==='none')left='<div style="height:26mm"></div>';
  else{const c=mxCust(m)||{};left=`<div style="display:flex;gap:12px;align-items:center">${c.logo?`<img src="${esc(c.logo)}" alt="">`:''}<div><b style="font-size:14px">${esc(c.name||'')}</b>
    ${c.addr?`<br><small>${esc(c.addr).replace(/\n/g,' ')}</small>`:''}${c.tax?`<br><small>เลขประจำตัวผู้เสียภาษี ${esc(c.tax)}</small>`:''}${c.phone?`<small> · โทร ${esc(c.phone)}</small>`:''}</div></div>`}
  h=h.slice(0,i+21)+left+h.slice(j);
  // on the employer's own paper "ร่วมกับลูกค้า" reads wrong: plain title
  if(k==='cust')h=h.replace('บันทึกการประชุมร่วมกับลูกค้า (Minutes of Meeting)','บันทึกการประชุม (Minutes of Meeting)');
  // say who wrote it, since the letterhead is not ours
  return h.replace('<p class="ft">',`<p class="ft">จัดทำโดย ${esc(C.name||'')} · `)}}
document.head.insertAdjacentHTML('beforeend','<style>.mx-lhn{grid-column:span 2;display:flex;align-items:center;min-height:36px}.mx-lhl{display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap}.mx-lhl img{max-height:34px;max-width:120px;border:1px solid var(--line);border-radius:4px;padding:2px;background:#fff}@media (max-width:700px){.mx-lhn{grid-column:auto}}</style>');

// ---- 4.99.88 the โครงการ / งาน list follows the customer picked (user 2026-11-29: "เลือกลูกค้าแล้ว ทำไมโครงการกับงานขึ้นมาหมดเลย")
// a project belongs to the customer by P.info.cust, by a quotation of it for that customer, or by the client name; "*" shows every job
function mxOfCust(p,cid){const I=p.info||{};if(I.cust)return I.cust===cid;const nm=custName(cid);
  return (CO().quotes||[]).some(q=>q.pj===p.id&&q.cust===cid)||(!!nm&&!!I.client&&String(I.client).trim()===nm.trim())}
{const f=mtWorkOpts;mtWorkOpts=function(m){const h=f(m);if(!m.cust||S.mtAllW)return h+(m.cust?'<option value="*">– แสดงเฉพาะงานของลูกค้านี้</option>':'');
  const keepP=new Set(projects().filter(p=>mxOfCust(p,m.cust)||p.id===m.pj).map(p=>'p:'+p.id)),keepQ=new Set((CO().quotes||[]).filter(q=>q.cust===m.cust||q.id===m.q).map(q=>'q:'+q.id));
  const d=document.createElement('select');d.innerHTML=h;let n=0;
  d.querySelectorAll('option').forEach(o=>{const v=o.value;if(!v)return;if(v.startsWith('p:')?keepP.has(v):keepQ.has(v))n++;else o.remove()});
  d.querySelectorAll('optgroup').forEach(g=>{if(!g.children.length)g.remove()});
  const nm=custName(m.cust);
  return d.innerHTML+(n?'':`<option value="" disabled>ยังไม่มีโครงการหรือใบเสนอราคาของ ${esc(nm)}</option>`)+`<option value="*">+ แสดงงานของลูกค้าอื่นด้วย</option>`}}
document.addEventListener('change',e=>{if(e.target.id!=='mtWork'||e.target.value!=='*')return;e.stopImmediatePropagation();S.mtAllW=!S.mtAllW;render()},true);

// ---- 4.99.89 project options start with their quotation numbers (user 2026-11-29: "เอาเลขใบเสนอราคามาด้วย จะได้ดูง่ายๆ")
{const f=mtWorkOpts;mtWorkOpts=function(m){const h=f(m),Q=CO().quotes||[];
  return h.replace(/<option value="p:([^"]+)"([^>]*)>([^<]*)<\/option>/g,(all,id,at,tx)=>{const nos=[...new Set(Q.filter(q=>q.pj===id&&q.no).map(q=>q.no))];
    return nos.length?`<option value="p:${id}"${at}>${esc(nos.join(', '))} · ${tx}</option>`:all})}}

// ---- 4.99.92 customer vs job owner (user 2026-11-29: "ลูกค้า/โครงการ ยังมั่วอยู่")
// ผู้ว่าจ้าง = who hires us (the customer, e.g. a main contractor); เจ้าของงาน = whose building (the project name before " - ", or info.client)
const mxHirer=p=>{const I=p&&p.info||{};if(I.cust)return custName(I.cust);const Q=(CO().quotes||[]).find(q=>q.pj===p.id&&q.cust);return Q?custName(Q.cust):I.client||''};
function mxOwnerName(p){const I=p&&p.info||{},h=String(mxHirer(p)||'').trim();let o='';
  if(typeof pjSplit==='function'){const sp=pjSplit(p);if(sp.job)o=sp.base}
  if(!o&&I.client&&String(I.client).trim()!==h)o=String(I.client).trim();
  return o&&o!==h?o:''}
// the customer a job belongs to (project: its customer, else a quotation of it; quotation: its customer)
function mxJobCust(m){const p=mxPj(m);if(p){const I=p.info||{};if(I.cust)return I.cust;const Q=(CO().quotes||[]).find(q=>q.pj===p.id&&q.cust);return Q?Q.cust:''}const Q=mtQ(m);return Q&&Q.cust||''}
const mxJobOk=(m,cid)=>{if(!m.pj&&!m.q)return true;const p=mxPj(m);if(p)return mxOfCust(p,cid);const Q=mtQ(m);return !Q||!Q.cust||Q.cust===cid};
// a new customer drops a job of another customer
HOOK.push((path,v)=>{const r=/^co\.mtgs\.([^.]+)\.cust$/.exec(path);if(!r)return;const m=mtGet(r[1]);if(!m)return;S.mtAllW=false;
  if(v&&!mxJobOk(m,v)){const nm=mtWorkName(m);m.pj='';m.q='';toast(`เอา “${mxCut(nm,40)}” ออก เพราะเป็นงานของลูกค้าอื่น เลือกงานของ ${custName(v)} ใหม่`)}});
// a job of another customer (picked with แสดงงานของลูกค้าอื่นด้วย) brings its customer along
document.addEventListener('change',e=>{if(e.target.id!=='mtWork'||e.target.value==='*')return;const m=mtGet(e.target.dataset.id);if(!m)return;
  const c=mxJobCust(m);if(c&&c!==m.cust){m.cust=c;S.mtAllW=false;save();render();toast(`ลูกค้าเปลี่ยนเป็น ${custName(c)} ตามงานที่เลือก`)}});
// labels say whose jobs are listed; a pick that is not this customer's sits in its own group
{const f=mtWorkOpts;mtWorkOpts=function(m){let h=f(m);if(!m.cust||S.mtAllW)return h;const nm=esc(mxCut(custName(m.cust),40));
  h=h.replace('<optgroup label="โครงการ">',`<optgroup label="โครงการของ ${nm}">`).replace('<optgroup label="งานตามใบเสนอราคา (ยังไม่เป็นโครงการ)">',`<optgroup label="ใบเสนอราคาของ ${nm} (ยังไม่เป็นโครงการ)">`);
  if((m.pj||m.q)&&!mxJobOk(m,m.cust)){const v=m.pj?'p:'+m.pj:'q:'+m.q,re=new RegExp(`<option value="${v}"[^>]*>[^<]*</option>`),o=h.match(re);
    if(o){h=h.replace(o[0],'').replace(/<optgroup label="[^"]*"><\/optgroup>/g,'');h=h.replace('</option>',`</option><optgroup label="ที่เลือกไว้ (ลูกค้าอื่น: ${esc(mxCut(custName(mxJobCust(m))||'ไม่ระบุ',30))})">${o[0]}</optgroup>`)}}
  return h}}
// customer first, then its jobs
{const f=mtOne;mtOne=function(m){let h=f(m);const b=`co.mtgs.${m.id}`;
  const cs=h.indexOf(`<label>ลูกค้า<select data-p="${b}.cust">`),ce=cs<0?-1:h.indexOf('</label>',cs)+8,ws=h.indexOf('<label>โครงการ / งานตามใบเสนอราคา<select id="mtWork"');
  if(cs<0||ws<0||ws>cs)return h;
  const cust=h.slice(cs,ce).replace('<label>ลูกค้า<select','<label>ลูกค้า (ผู้ว่าจ้าง)<select');h=h.slice(0,cs)+h.slice(ce);
  return h.slice(0,ws)+cust+h.slice(ws).replace('<label>โครงการ / งานตามใบเสนอราคา<select id="mtWork"',`<label>${m.cust?'โครงการ / งาน ของลูกค้านี้':'โครงการ / งานตามใบเสนอราคา'}<select id="mtWork"`)}}
