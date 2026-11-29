/* ---------- 4.99.84 แฟ้มเอกสารโครงการ: every file of a project, by category, name, date and Rev. ----------
   User (2026-11-29, KCE SM Exposure): "อยากเอาข้อมูลพวกที่เราทำไปไว้ใน Pm … จะได้หาข้อมูลง่ายๆ". PM kept submittals and TORs but had
   no place for the project's own files (quotation PDF, work plan, material spec, meeting slides, MOM, the customer's questionnaire).
   P.pfiles holds one row per document: {id, cat, name, rev, date, by, note, files:[{k,name,type,size}]}. A document can carry
   several files (the PDF and its Word/PowerPoint/Excel source). The files are kept like photos (IndexedDB 'pdc-…', listed in
   photoKeys in 280), so backups, folder/cloud sync and phones carry them. The page is เอกสาร › แฟ้มเอกสารโครงการ; it has its own
   search box, and the / search (side bar and title bar) finds the open project's documents by name, category, Rev. or date.
   A ready-made set (.penfiles, {fmt:'penum-pfiles',v:1,pj,docs,data:{k:dataURL}}) comes in with นำเข้าชุดเอกสาร: documents already
   here (same id) are kept, so importing twice adds nothing. */
const PDCAT=[['qt','ใบเสนอราคา'],['plan','แผนงาน'],['spec','สเปควัสดุ'],['meet','เอกสารประชุม'],['ask','แบบสอบถาม / ข้อมูลจากลูกค้า'],
  ['draw','แบบ / รูปประกอบ'],['con','สัญญา / ใบสั่งจ้าง'],['letter','หนังสือเข้า-ออก'],['pres','งานนำเสนอ / พรีเซนต์'],['oth','อื่น ๆ']];
const pdcL=()=>{if(!P)return [];if(!Array.isArray(P.pfiles))P.pfiles=[];return P.pfiles};
const pdcCatN=k=>(PDCAT.find(c=>c[0]===k)||PDCAT[PDCAT.length-1])[1];
const pdcGuess=nm=>/ใบเสนอราคา|quotation|^QT|QT-/i.test(nm)?'qt':/แผน|s-?curve|gantt|schedule/i.test(nm)?'plan':/สเปค|สเปก|spec|วัสดุ/i.test(nm)?'spec':
  /พรีเซน|นำเสนอ|present|pitch|สไลด์|slide|\.(pptx?|key|odp)$/i.test(nm)?'pres':/ประชุม|mom/i.test(nm)?'meet':/แบบสอบถาม|rfi|q&a|questionnaire/i.test(nm)?'ask':/สัญญา|contract|ใบสั่งจ้าง|\bPO\b/i.test(nm)?'con':
  /แบบ|drawing|\.dwg$|\.dxf$|\.(png|jpe?g)$/i.test(nm)?'draw':'oth';
const pdcExt=f=>{const m=/\.([a-z0-9]+)$/i.exec(f.name||'');return m?m[1].toUpperCase():(f.type||'').includes('pdf')?'PDF':'ไฟล์'};
const pdcSize=b=>!b?'':b>=1e6?(b/1e6).toFixed(1)+' MB':Math.max(1,Math.round(b/1e3))+' KB';
const pdcNorm=s=>String(s||'').toLowerCase().replace(/\s+/g,' ');
const pdcKw=d=>pdcNorm([d.name,pdcCatN(d.cat),d.rev?'rev.'+d.rev+' rev '+d.rev:'',d.date,thD(d.date),d.by,d.note,...(d.files||[]).map(f=>f.name)].join(' '));
const pdcMtgs=()=>{const C=typeof CO==='function'?CO():null;return P&&C&&Array.isArray(C.mtgs)?C.mtgs.filter(m=>m&&m.pj===P.id).map(m=>({id:m.id,no:m.no,name:m.title||'บันทึกการประชุม',date:m.date,cat:'meet',rev:'',note:[m.place,m.who].filter(Boolean).join(' · '),files:[],mtg:1})):[]};
window.__mtDocsOwn=true;// 989-meeting-record: its project card is not added under every เอกสาร tab, the meetings show in this page's เอกสารประชุม
const pdcMatch=(d,q)=>{const ws=pdcNorm(q).split(' ').filter(Boolean);if(!ws.length)return true;const k=pdcKw(d);return ws.every(w=>k.includes(w))};
async function pdcRead(file){return await new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(file)})}

SBSUB['pj.docs']=(SBSUB['pj.docs']?SBSUB['pj.docs']+'|':'')+'files=แฟ้มเอกสารโครงการ';
SBKW['pj.docs.files']='แฟ้ม ไฟล์ เอกสารโครงการ ใบเสนอราคา แผนงาน สเปค ประชุม mom สไลด์ แบบสอบถาม files documents';

{const f=subTabs;subTabs=function(k,list){if(curTab()==='docs'&&list.some(x=>x[0]==='all')&&!list.some(x=>x[0]==='files'))list=[...list,['files','📁 แฟ้มเอกสารโครงการ']];return f(k,list)}}

function pdcView(){const L=pdcL(),q=S.pdcq||'',cat=S.pdcc||'all',hit=S.pdcHit;
  const shown=L.filter(d=>(cat==='all'||d.cat===cat)&&pdcMatch(d,q));
  const nm=pdcMtgs().length,cats=PDCAT.filter(c=>L.some(d=>d.cat===c[0])||(c[0]==='meet'&&nm));
  const nf=L.reduce((s,d)=>s+(d.files||[]).length,0);
  const row=d=>`<tr class="${d.id===hit?'pdc-hit':''}" id="pdc-${d.id}"><td><b>${esc(d.name||'(ไม่มีชื่อ)')}</b>${d.note?`<br><small class="muted">${esc(d.note)}</small>`:''}</td>
    <td class="c">${d.rev!==''&&d.rev!=null?'Rev.'+esc(d.rev):'–'}</td><td>${thD(d.date)}</td>
    <td><div class="pdc-fs">${(d.files||[]).map((f,i)=>`<button type="button" class="pdc-f" data-a="pdcOpen" data-id="${d.id}" data-i="${i}" title="${esc(f.name)} ${pdcSize(f.size)}"><span class="pdc-x pdc-${pdcExt(f).toLowerCase()}">${pdcExt(f)}</span>${pdcSize(f.size)}</button>`).join('')||'<span class="hint">ยังไม่มีไฟล์</span>'}</div></td>
    <td class="r nowrap"><button type="button" class="btn ghost sm" data-a="pdcEdit" data-id="${d.id}" title="แก้ชื่อ หมวด วันที่ Rev.">แก้</button><button type="button" class="btn ghost sm" data-a="pdcAdd" data-id="${d.id}" title="แนบไฟล์เพิ่มในเอกสารนี้">+ไฟล์</button><button type="button" class="btn ghost sm" data-a="pdcDel" data-id="${d.id}" title="ลบ">ลบ</button></td></tr>`;
  // meetings recorded in PM (CO().mtgs, 989-meeting-record) show in เอกสารประชุม next to the files, so one list holds every MOM
  const M=pdcMtgs().filter(m=>(cat==='all'||cat==='meet')&&pdcMatch(m,q));
  const mrow=m=>`<tr class="${m.id===hit?'pdc-hit':''}"><td><b>${esc(m.name)}</b><br><small class="muted">บันทึกการประชุมใน PM${m.note?' · '+esc(m.note):''}</small></td><td class="c">${esc(m.no||'')}</td><td>${thD(m.date)}</td>
    <td><div class="pdc-fs"><button type="button" class="pdc-f" data-a="print" data-k="mtg" data-id="${m.id}"><span class="pdc-x pdc-mom">MOM</span>พิมพ์</button></div></td><td class="r nowrap">${ACT.mtOpen?`<button type="button" class="btn ghost sm" data-a="mtOpen" data-id="${m.id}">เปิด</button>`:''}</td></tr>`;
  const groups=(cat==='all'?PDCAT:PDCAT.filter(c=>c[0]===cat)).map(c=>{const R=shown.filter(d=>d.cat===c[0]).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(a.name).localeCompare(String(b.name),'th')),MM=c[0]==='meet'?M:[];
    return R.length+MM.length?`<tr class="pdc-g"><td colspan="5">${esc(c[1])} <small>${R.length+MM.length} รายการ</small>${c[0]==='meet'&&ACT.mtNew?`<button type="button" class="btn ghost sm" style="float:right" data-a="mtNew" data-pj="${P.id}">+ บันทึกประชุมใหม่</button>`:''}</td></tr>${MM.map(mrow).join('')}${R.map(row).join('')}`:''}).join('');
  return `<dl class="stats"><div><dt>เอกสาร</dt><dd>${L.length}</dd></div><div><dt>ไฟล์</dt><dd>${nf}</dd></div><div><dt>หมวด</dt><dd>${cats.length}</dd></div><div><dt>ล่าสุด</dt><dd style="font-size:15px">${thD(L.map(d=>d.date).filter(okD).sort().pop())}</dd></div></dl>
  <section class="card pdc"><h2><span>แฟ้มเอกสารโครงการ</span><small>ทุกไฟล์ของโครงการนี้ แยกหมวด ตั้งชื่อ วันที่ และ Rev.</small><span class="sp"></span>
    <button type="button" class="btn sm" data-a="pdcImport">นำเข้าชุดเอกสาร…</button><button type="button" class="btn sm pri" data-a="pdcAdd">+ เพิ่มไฟล์</button></h2>
    <div class="pdc-bar"><input type="search" id="pdcQ" placeholder="ค้นหาชื่อ หมวด Rev. วันที่ เช่น MOM, S-curve, Rev.5" value="${esc(q)}" autocomplete="off">
      <div class="pdc-cats"><button type="button" class="chip${cat==='all'?' on':''}" data-a="pdcCat" data-c="all">ทั้งหมด ${L.length}</button>${cats.map(c=>`<button type="button" class="chip${cat===c[0]?' on':''}" data-a="pdcCat" data-c="${c[0]}">${esc(c[1])} ${L.filter(d=>d.cat===c[0]).length+(c[0]==='meet'?nm:0)}</button>`).join('')}</div></div>
    ${L.length||nm?(shown.length||M.length?`<div class="tw"><table class="pdc-t"><thead><tr><th>ชื่อเอกสาร</th><th class="c" style="width:64px">ฉบับ</th><th style="width:90px">วันที่</th><th>ไฟล์ (กดเพื่อเปิด)</th><th style="width:150px"></th></tr></thead><tbody>${groups}</tbody></table></div>`
      :`<p class="hint">ไม่พบเอกสารที่ตรงกับ “${esc(q)}”</p>`)
      :`<p class="hint">ยังไม่มีเอกสาร กด “+ เพิ่มไฟล์” แล้วเลือกได้หลายไฟล์พร้อมกัน PM จะเดาหมวดจากชื่อไฟล์ให้ หรือกด “นำเข้าชุดเอกสาร…” ถ้ามีไฟล์ .penfiles</p>`}
  </section>`}
{const f=VIEWS.docs;VIEWS.docs=()=>{if(!P||S.sub.docs!=='files')return f();const {html}=subTabs('docs',[['all','ทั้งหมด'],...STY]);if(S.sub.docs!=='files')return f();return html+pdcView()}}

document.addEventListener('input',e=>{if(e.target.id!=='pdcQ')return;const t=e.target,pos=t.selectionStart;S.pdcq=t.value;S.pdcHit='';render();const q=$('#pdcQ');if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(err){}}});
ACT.pdcCat=b=>{S.pdcc=b.dataset.c;render()};

// เพิ่มไฟล์: several at once, each its own document (category guessed from the name); on a row, the files join that document
ACT.pdcAdd=b=>{const id=b&&b.dataset&&b.dataset.id,fi=$('#fileIn');fi.accept='';fi.multiple=true;
  fi.onchange=async()=>{const fs=[...fi.files];fi.value='';fi.multiple=false;if(!fs.length)return;const L=pdcL();let d0=id&&L.find(x=>x.id===id),n0=0;
    for(const file of fs){if(file.size>25e6){toast(`${file.name} ใหญ่เกิน 25 MB ข้ามไฟล์นี้`);continue}
      try{const v=await pdcRead(file),k='pf-'+uid();await IDB.put(k,v);phCache[k]=v;const x={k,name:file.name,type:file.type||'',size:file.size};
        if(d0)d0.files.push(x);else L.push({id:uid(),cat:pdcGuess(file.name),name:file.name.replace(/\.[a-z0-9]+$/i,'').replace(/[-_]+/g,' ').trim(),rev:'',date:today(),by:(me()||{}).name||'',note:'',files:[x]});n0++}
      catch(err){console.warn('pdcAdd',file.name,err);toast(`แนบ ${file.name} ไม่ได้`)}}
    if(n0){S.pdcc='all';save();render();toast(`เพิ่ม ${n0} ไฟล์แล้ว กด “แก้” เพื่อตั้งหมวด วันที่ และ Rev.`)}};fi.click()};
ACT.pdcOpen=async b=>{const d=pdcL().find(x=>x.id===b.dataset.id),f=d&&(d.files||[])[+b.dataset.i];if(!f)return;
  const v=await phSrc(f.k);if(!v){toast('ไม่พบไฟล์ในเครื่องนี้ ให้เครื่องที่แนบไฟล์เชื่อมคลาวด์หรือโฟลเดอร์ก่อน');return}
  let blob;try{blob=await (await fetch(v)).blob()}catch(e){toast('เปิดไฟล์ไม่ได้');return}
  const ty=blob.type||f.type||'';
  if(/^(application\/pdf|image\/|text\/plain)/.test(ty)){const u=URL.createObjectURL(blob),w=window.open(u,'_blank');setTimeout(()=>URL.revokeObjectURL(u),60000);if(w)return}
  download(f.name||'file',blob,ty||'application/octet-stream')};
ACT.pdcDel=b=>{const L=pdcL(),i=L.findIndex(x=>x.id===b.dataset.id);if(i<0)return;if(!confirm(`ลบเอกสาร “${L[i].name}” และไฟล์ทั้งหมดของมัน?`))return;
  (L[i].files||[]).forEach(f=>f.k&&IDB.del(f.k).catch(()=>{}));L.splice(i,1);save();render()};
ACT.pdcEdit=b=>{const d=pdcL().find(x=>x.id===b.dataset.id);if(!d)return;const dl=$('#dlg');if(!dl)return;
  dl.innerHTML=`<form method="dialog" class="pdc-dlg"><h3>แก้รายละเอียดเอกสาร</h3>
    <label>ชื่อเอกสาร<input id="pdcN" value="${esc(d.name)}"></label>
    <label>หมวด<select id="pdcC">${PDCAT.map(c=>`<option value="${c[0]}"${c[0]===d.cat?' selected':''}>${esc(c[1])}</option>`).join('')}</select></label>
    <div class="row"><label>ฉบับ (Rev.)<input id="pdcR" value="${esc(d.rev)}" style="width:90px"></label><label>วันที่<input id="pdcD" type="date" value="${esc(d.date||'')}"></label></div>
    <label>หมายเหตุ<input id="pdcM" value="${esc(d.note||'')}"></label>
    ${(d.files||[]).length?`<div class="hint">ไฟล์: ${(d.files||[]).map((f,i)=>`${esc(f.name)} <button type="button" class="btn ghost sm" data-a="pdcFDel" data-id="${d.id}" data-i="${i}">เอาออก</button>`).join('<br>')}</div>`:''}
    <div class="row" style="justify-content:flex-end"><button class="btn" value="x">ยกเลิก</button><button class="btn pri" value="ok" data-a="pdcSave" data-id="${d.id}">บันทึก</button></div></form>`;
  dl.showModal()};
ACT.pdcSave=b=>{const d=pdcL().find(x=>x.id===b.dataset.id);if(!d)return;d.name=$('#pdcN').value.trim()||d.name;d.cat=$('#pdcC').value;d.rev=$('#pdcR').value.trim().replace(/^rev\.?\s*/i,'');
  d.date=$('#pdcD').value;d.note=$('#pdcM').value.trim();$('#dlg').close();save();render()};
ACT.pdcFDel=b=>{const d=pdcL().find(x=>x.id===b.dataset.id);if(!d)return;const f=d.files[+b.dataset.i];if(!f||!confirm(`เอาไฟล์ ${f.name} ออก?`))return;
  d.files.splice(+b.dataset.i,1);if(f.k)IDB.del(f.k).catch(()=>{});save();ACT.pdcEdit({dataset:{id:d.id}})};

// นำเข้าชุดเอกสาร (.penfiles): documents with their files, put into the open project; ones already here are kept
ACT.pdcImport=()=>{const fi=$('#fileIn');fi.accept='.penfiles,.json';fi.multiple=false;
  fi.onchange=async()=>{const file=fi.files[0];fi.value='';fi.accept='';if(!file)return;let J;
    try{J=JSON.parse(await file.text())}catch(e){toast('ไฟล์นี้ไม่ใช่ชุดเอกสาร PENUM');return}
    if(!J||J.fmt!=='penum-pfiles'||!Array.isArray(J.docs)){toast('ไฟล์นี้ไม่ใช่ชุดเอกสาร PENUM');return}
    if(J.pjName&&P.id!==J.pj&&!confirm(`ชุดเอกสารนี้ทำไว้สำหรับโครงการ\n“${J.pjName}”\n\nแต่ตอนนี้เปิดโครงการ\n“${P.name}”\n\nนำเข้าที่โครงการนี้ต่อไหม?`))return;
    const {nd,nf}=await pdcMerge(J,P);
    S.pdcc='all';S.pdcq='';save();render();toast(nd?`นำเข้า ${nd} เอกสาร (${nf} ไฟล์) แล้ว`:'เอกสารชุดนี้อยู่ในโครงการนี้ครบแล้ว')};fi.click()};
// one set (.penfiles) into one project's แฟ้มเอกสาร; also used by กล่องรับเอกสาร (989-project-inbox) for sets sent by Claude
async function pdcMerge(J,pj){if(!Array.isArray(pj.pfiles))pj.pfiles=[];
    const L=pj.pfiles,have=new Set(L.map(d=>d.id));let nd=0,nf=0;
    // 4.99.91: a newer set (other file keys) replaces the document; the same set is skipped
    for(const d of J.docs){if(!d||!d.id)continue;if(have.has(d.id)){const o=L.find(y=>y.id===d.id);if((o.files||[]).map(f=>f.k).join('|')===(d.files||[]).map(f=>f.k).join('|'))continue;L.splice(L.indexOf(o),1)}const x={id:d.id,cat:PDCAT.some(c=>c[0]===d.cat)?d.cat:'oth',name:String(d.name||''),rev:d.rev==null?'':String(d.rev),date:d.date||'',by:d.by||'',note:d.note||'',files:[]};
      for(const f of d.files||[]){const v=J.data&&J.data[f.k];if(!f.k||!v)continue;try{await IDB.put(f.k,v);phCache[f.k]=v;x.files.push({k:f.k,name:f.name,type:f.type||'',size:f.size||0});nf++}catch(e){console.warn('pdcImport',f.name,e)}}
      L.push(x);nd++}
    return {nd,nf}}

// "/" search: the open project's documents come after the pages
{const f=sbFind;sbFind=function(q){const R=f(q);if(!P||!pdcNorm(q).trim())return R;const base=sbIndex().find(x=>x.pg[0]==='pj'&&x.pg[1]==='docs');if(!base)return R;
  const D=[...pdcL(),...pdcMtgs()].filter(d=>pdcMatch(d,q)).slice(0,6).map(d=>Object.assign({},base,{sub:'files',pdcId:d.id,label:'📁 '+d.name+(d.rev!==''&&d.rev!=null?' Rev.'+d.rev:''),path:[P.name,'แฟ้มเอกสาร',pdcCatN(d.cat)+(okD(d.date)?' · '+thD(d.date):'')]}));
  if(D.length)S.pdcHit=D[0].pdcId;return [...R.slice(0,9-Math.min(D.length,6)),...D]}}

document.head.insertAdjacentHTML('beforeend',`<style>
.pdc-bar{display:flex;flex-direction:column;gap:8px;margin:4px 0 10px}
.pdc-bar input{width:100%;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--sunk);color:var(--ink);font:inherit}
.pdc-cats{display:flex;flex-wrap:wrap;gap:6px}
.pdc .chip{border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:4px 11px;font:inherit;font-size:13px;cursor:pointer}
.pdc .chip.on{background:var(--accent);border-color:var(--accent);color:#fff}
.pdc-t{width:100%}.pdc-t td{vertical-align:middle}
.pdc-g td{background:var(--sunk);font-weight:600;color:var(--accent);padding-top:9px}.pdc-g small{color:var(--muted);font-weight:400;margin-left:6px}
.pdc-hit td{background:color-mix(in srgb,var(--accent) 12%,transparent)}
.pdc-fs{display:flex;flex-wrap:wrap;gap:6px}
.pdc-f{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface);color:var(--muted);border-radius:8px;padding:3px 8px 3px 4px;font:inherit;font-size:12px;cursor:pointer}
.pdc-f:hover{border-color:var(--accent);color:var(--ink)}
.pdc-x{display:inline-block;min-width:34px;text-align:center;border-radius:5px;padding:1px 4px;font-weight:700;font-size:11px;color:#fff;background:#64748b}
.pdc-pdf{background:#dc2626}.pdc-docx,.pdc-doc{background:#2563eb}.pdc-xlsx,.pdc-xls{background:#16a34a}.pdc-pptx,.pdc-ppt{background:#ea580c}.pdc-mom{background:#0d9488}.pdc-png,.pdc-jpg,.pdc-jpeg{background:#7c3aed}
.pdc-dlg{display:grid;gap:10px;min-width:min(440px,86vw)}.pdc-dlg label{display:grid;gap:4px;font-size:13px}.pdc-dlg input,.pdc-dlg select{font:inherit;padding:7px 9px;border-radius:8px;border:1px solid var(--line)}
.pdc-dlg .row{display:flex;gap:10px;flex-wrap:wrap}
</style>`);
