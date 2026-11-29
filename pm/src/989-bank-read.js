/* ---------- 4.99.95 read a company bank account from a passbook photo or a PDF (user, 2026-11-29: "ทำแบบดึงข้อมูลจากไฟล์รูปหรือ PDF ได้ ดีไหม")
   ตั้งค่า › บัญชีธนาคารบริษัท › "อ่านจากรูป / PDF": the picture is read in this browser (no AI service, nothing sent anywhere but the
   OCR program and its Thai/English data, loaded once from jsDelivr like MEP's room-name reader). A PDF with text is read as text first.
   1. a passbook photo is often sideways: the page is read turned 0/270/90/180° and the turn with the best confidence is kept
      (it stops at the first turn that reads well and shows bank words);
   2. that turn is read again for digits only (account numbers printed spaced out, "1 7 1 - 3 - 7 8 5 3 6 - 5", read badly in Thai mode);
   3. bkrParse picks the bank, branch, type, account number and name; the form opens filled in and nothing is saved until the user
      checks it and presses บันทึก. */
const BKR_OCR='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
// words that name each bank (Thai, English, short); checked in this order, a longer word wins over a short one
const BKR_KEYS={KBANK:['กสิกรไทย','กสิกร','kasikorn','kbank','k plus'],SCB:['ไทยพาณิชย์','siam commercial','scb'],BBL:['ธนาคารกรุงเทพ','bangkok bank','bualuang','บัวหลวง'],
  KTB:['กรุงไทย','krungthai','krung thai'],BAY:['กรุงศรี','krungsri','ayudhya'],TTB:['ทหารไทยธนชาต','ทีเอ็มบีธนชาต','ทีทีบี','tmbthanachart','ttb','ธนชาต','thanachart'],
  GSB:['ออมสิน','government savings'],BAAC:['ธ.ก.ส','เพื่อการเกษตร','baac'],GHB:['อาคารสงเคราะห์','government housing','ghb'],UOB:['ยูโอบี','uob'],
  CIMB:['ซีไอเอ็มบี','cimb'],KKP:['เกียรตินาคิน','kiatnakin','kkp'],LHB:['แลนด์ แอนด์ เฮ้าส์','land and houses','lh bank'],TISCO:['ทิสโก้','tisco'],ICBC:['ไอซีบีซี','icbc']};
// Thai fonts in some PDFs give shifted marks as private-use letters (U+F700–U+F71A): back to the real ones
const BKR_PUA='ฐิีึื่้๊๋์่้๊๋์ญัํ็่้๊๋์ฺุู';
const bkrNorm=s=>String(s||'').replace(/[\uF700-\uF71A]/g,c=>BKR_PUA[c.charCodeAt(0)-0xF700]).normalize('NFC').replace(/ํา/g,'ำ').replace(/[ \t]+/g,' ');
// the account number: 3-1-5-1 (most banks), else 10-12 digits in a row that are not a phone number
function bkrNo(txt){const t=bkrNorm(txt).replace(/[—–_~=]/g,'-');
  let m=t.match(/(?<!\d)(\d{3})\s*-\s*(\d)\s*-\s*(\d{5})\s*-\s*(\d)(?!\d)/);if(m)return m.slice(1).join('-');
  m=t.match(/(?<!\d)(\d{3})\s?-?\s?(\d)\s?-?\s?(\d{5})\s?-?\s?(\d)(?![\d-])/);if(m&&!/^0[2-9]/.test(m[1]))return m.slice(1).join('-');
  const L=(t.match(/\d[\d -]{8,16}\d/g)||[]).map(x=>x.replace(/\D/g,'')).filter(x=>x.length>=10&&x.length<=12&&!/^0[2-9]\d{7,8}$/.test(x)&&!/^(\d)\1+$/.test(x));
  return L.length?bkaNo(L[0]):''}
function bkrParse(txt,dig){const t=bkrNorm(txt),low=t.toLowerCase(),L=t.split(/\n/).map(x=>x.trim()).filter(Boolean),C=CO(),o={};
  const mk=x=>x.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g,''),lw=mk(low);let best=null,bl=0;for(const [k,ws] of Object.entries(BKR_KEYS))for(const w of ws){const i=lw.indexOf(mk(w));if(i>=0&&w.length>bl){best=k;bl=w.length}}
  o.bank=best||'';
  o.no=bkrNo(dig||'')||bkrNo(t);
  o.type=/กระแสรายวัน|current account|\bcurrent\b/i.test(t)?'cur':/ออมทรัพย์|savings?/i.test(t)?'sav':'';
  // branch: the words after สาขา on its line, without the bank's own name or a stray office word
  const bl2=L.find(x=>/สาขา(?!ผู้)/.test(x)&&!/ทุกสาขา|สาขาเจ้าของ|สาขาอื่น/.test(x)&&x.length<90);
  if(bl2){let b=bl2.slice(bl2.search(/สาขา/)+4).replace(/ธนาคาร.*$/,'').replace(/(?:Branch|BRANCH)\s*:?/,'').replace(/[|“”"]/g,'').trim();
    b=b.replace(/\s{2,}.*$/,'').replace(/^[:\-\s]+/,'').trim();if(b&&b.length<=50)o.branch=b}
  // the account name: a company or a person, on a short line (the terms printed on a passbook are long lines)
  const nm=L.filter(x=>x.length<=70&&/(บริษัท|บจก|หจก|ห้างหุ้นส่วน|จำกัด|co\.,?\s*ltd|company limited|นาย|นาง|น\.ส\.)/i.test(x)&&!/ธนาคาร.*จำกัด\s*\(มหาชน\)|มหาชน/.test(x))
    .map(x=>x.replace(/^.*?(ชื่อบัญชี|ชื่อ|NAME|Account name)\s*:?\s*/i,'').replace(/[|“”"]/g,'').trim()).filter(x=>x.length>=4)[0];
  if(nm){let n=nm.replace(/^บ\s?จ\s?ก\s?\.?\s*/,'บริษัท ').replace(/^ห\s?จ\s?ก\s?\.?\s*/,'ห้างหุ้นส่วนจำกัด ');
    if(/^บริษัท /.test(n)&&!/จำกัด/.test(n))n+=' จำกัด';
    // the passbook shortens the name: the company's own name wins when the core of it is the same
    const core=s=>String(s||'').replace(/บริษัท|ห้างหุ้นส่วนจำกัด|จำกัด|\(มหาชน\)|[\s.]/g,'').toLowerCase();
    o.name=C.name&&core(C.name)&&core(n)&&(core(C.name).includes(core(n))||core(n).includes(core(C.name)))?C.name:n}
  return o}

// ---- reading
const BKR={st:'',msg:''};
function bkrLoad(){return window.Tesseract?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src=BKR_OCR;s.onload=ok;s.onerror=()=>no(new Error('โหลดตัวอ่านตัวอักษรไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'));document.head.appendChild(s)})}
const bkrSay=s=>{BKR.msg=s;const e=$('#bkrMsg');if(e)e.textContent=s};
// an image file or a canvas, turned by a quarter turns and at most mx pixels on its long side
async function bkrCanvas(src,a,mx){const im=src instanceof HTMLCanvasElement?src:await new Promise((ok,no)=>{const u=URL.createObjectURL(src),i=new Image();i.onload=()=>{ok(i)};i.onerror=()=>no(new Error('เปิดรูปนี้ไม่ได้ ใช้ไฟล์ JPG, PNG หรือ PDF'));i.src=u});
  const w0=im.naturalWidth||im.width,h0=im.naturalHeight||im.height,k=Math.min(1,mx/Math.max(w0,h0)),w=Math.round(w0*k),h=Math.round(h0*k),q=a%180!==0;
  const c=document.createElement('canvas');c.width=q?h:w;c.height=q?w:h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  g.translate(c.width/2,c.height/2);g.rotate(a*Math.PI/180);g.drawImage(im,-w/2,-h/2,w,h);return c}
const bkrHasBank=t=>/ธนาคาร|บัญชี|account|bank|สาขา/i.test(t);
async function bkrOcr(src){bkrSay('กำลังโหลดตัวอ่านตัวอักษร (ครั้งแรกใช้เวลาสักครู่)…');await bkrLoad();
  const w=await Tesseract.createWorker(['tha','eng'],1);let best=null;
  try{for(const a of [0,270,90,180]){bkrSay(`กำลังอ่านรูป${a?` (หมุน ${a===270?'ซ้าย':a===90?'ขวา':'กลับหัว'})`:''}…`);
      const c=await bkrCanvas(src,a,1800),r=await w.recognize(c),t=r.data.text||'',cf=r.data.confidence||0;
      if(!best||cf>best.cf)best={a,t,cf};if(cf>=70&&bkrHasBank(t))break}
    bkrSay('กำลังอ่านเลขที่บัญชี…');
    await w.reinitialize('eng');await w.setParameters({tessedit_char_whitelist:'0123456789-—',tessedit_pageseg_mode:'11'});
    const d=await w.recognize(await bkrCanvas(src,best.a,2400));return {t:best.t,dig:d.data.text||''}}
  finally{w.terminate().catch(()=>{})}}
async function bkrPdf(file){bkrSay('กำลังเปิด PDF…');await libLoad('pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='files/lib/pdf.worker.min.js';
  const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;let t='';
  for(let i=1;i<=Math.min(2,pdf.numPages);i++){const pg=await pdf.getPage(i),tc=await pg.getTextContent();let y=null,xe=0;
    tc.items.forEach(it=>{const yy=Math.round(it.transform[5]),x=it.transform[4],h=Math.abs(it.transform[3])||10;t+=(y===null?'':Math.abs(yy-y)>3?'\n':x-xe>h*0.25?' ':'')+it.str;y=yy;xe=x+(it.width||0)});t+='\n'}
  if(bkrNo(t))return {t,dig:''};
  // a scanned PDF: read a picture of its first page
  const pg=await pdf.getPage(1),v=pg.getViewport({scale:Math.min(3,2400/Math.max(pg.view[2],pg.view[3]))}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:g,viewport:v}).promise;return bkrOcr(c)}

ACT.bkrPick=()=>{if(BKR.st==='run')return;const f=document.createElement('input');f.type='file';f.accept='image/*,application/pdf,.pdf';
  f.onchange=()=>{const x=f.files[0];if(x)bkrRun(x)};f.click()};
async function bkrRun(file){BKR.st='run';BKR.file=file;BKR.res=null;bkrDlg();
  try{const pdf=/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name),r=pdf?await bkrPdf(file):await bkrOcr(file);
    BKR.res=Object.assign({bank:'',branch:'',type:'sav',no:'',name:''},Object.fromEntries(Object.entries(bkrParse(r.t,r.dig)).filter(([k,v])=>v)));BKR.raw=r.t;BKR.st='ok'}
  catch(e){console.error(e);BKR.st='err';BKR.msg=e&&e.message||'อ่านไฟล์นี้ไม่ได้'}
  bkrDlg()}
// the row the reading goes into: one whose number is empty or the start of the number read; else a new account
function bkrTarget(no){const A=CO().banks||[],d=String(no||'').replace(/\D/g,'');return (A.find(a=>{const x=String(a.no||'').replace(/\D/g,'');return !x||(d&&d.startsWith(x))})||{}).id||''}
function bkrDlg(){const R=BKR.res,pv=BKR.file&&/^image\//.test(BKR.file.type)?URL.createObjectURL(BKR.file):'';
  if(BKR.st==='run'){dialog('อ่านบัญชีจากรูป / PDF',`<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${pv?`<img src="${pv}" alt="" style="max-width:220px;max-height:160px;border-radius:8px;border:1px solid var(--line)">`:''}<div><div class="spin" style="display:inline-block;margin-right:8px">⏳</div><b id="bkrMsg">${esc(BKR.msg||'กำลังอ่าน…')}</b><p class="hint" style="margin:6px 0 0">อ่านในเครื่องนี้ ไม่ได้ส่งรูปไปที่ใด ใช้เวลาราว 10–40 วินาที</p></div></div>`);return}
  if(BKR.st==='err'){dialog('อ่านบัญชีจากรูป / PDF',`<p style="color:var(--danger)">${esc(BKR.msg)}</p><p class="hint">ลองรูปที่ชัดขึ้น ถ่ายตรง ไม่เอียง เห็นหน้าสมุดที่มีชื่อบัญชีและเลขที่บัญชี หรือพิมพ์เองในตาราง</p>`,`<button type="button" class="btn pri" data-a="bkrPick">เลือกไฟล์อื่น</button>`);return}
  const tg=bkrTarget(R.no),A=CO().banks||[],miss=['bank','no','name'].filter(k=>!R[k]);
  const fld=(k,l,h)=>`<label${k==='name'||k==='branch'?' class="w2"':''}>${l}${h}</label>`;
  dialog('ตรวจข้อมูลบัญชีที่อ่านได้',`<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-start">${pv?`<img src="${pv}" alt="" style="max-width:260px;max-height:220px;border-radius:8px;border:1px solid var(--line);object-fit:contain">`:''}
    <div style="flex:1;min-width:260px"><p class="hint" style="margin-top:0">${miss.length?`<b style="color:var(--warn-c,#b26a00)">อ่านไม่ได้: ${miss.map(k=>({bank:'ธนาคาร',no:'เลขที่บัญชี',name:'ชื่อบัญชี'})[k]).join(', ')}</b> พิมพ์เพิ่มได้เลย · `:''}ตรวจทุกช่องให้ตรงกับสมุดบัญชีก่อนบันทึก โดยเฉพาะเลขที่บัญชี</p>
    <div class="form" id="bkrForm">${fld('bank','ธนาคาร',`<select data-bk="bank">${[['','–'],...BKA_BANKS.map(b=>[b[0],b[1]])].map(([k,l])=>`<option value="${k}"${k===R.bank?' selected':''}>${esc(l)}</option>`).join('')}</select>`)}
    ${fld('type','ประเภท',`<select data-bk="type"><option value="sav"${R.type!=='cur'?' selected':''}>ออมทรัพย์</option><option value="cur"${R.type==='cur'?' selected':''}>กระแสรายวัน</option></select>`)}
    ${fld('no','เลขที่บัญชี',`<input data-bk="no" value="${esc(R.no)}" inputmode="numeric" style="font-size:17px;font-weight:600;letter-spacing:.5px">`)}
    ${fld('branch','สาขา',`<input data-bk="branch" value="${esc(R.branch)}">`)}
    ${fld('name','ชื่อบัญชี',`<input data-bk="name" value="${esc(R.name)}">`)}
    ${A.length?fld('to','บันทึกเป็น',`<select data-bk="to"><option value="">บัญชีใหม่</option>${A.map((a,i)=>`<option value="${a.id}"${a.id===tg?' selected':''}>แทนแถวที่ ${i+1}: ${esc(bkaLabel(a)||'(ยังว่าง)')}</option>`).join('')}</select>`):''}</div>
    <details style="margin-top:8px"><summary class="hint" style="cursor:pointer">ข้อความที่อ่านได้ทั้งหมด</summary><pre style="white-space:pre-wrap;font-size:11px;max-height:180px;overflow:auto">${esc(BKR.raw||'')}</pre></details></div></div>`,
    `<button type="button" class="btn" data-a="bkrPick">อ่านไฟล์อื่น</button><button type="button" class="btn pri" data-a="bkrSave">ตรวจแล้ว บันทึก</button>`);dlgWide(true)}
ACT.bkrSave=()=>{const v={};document.querySelectorAll('#bkrForm [data-bk]').forEach(e=>v[e.dataset.bk]=e.value.trim());
  if(!v.no){toast('ใส่เลขที่บัญชีก่อน');const e=document.querySelector('#bkrForm [data-bk="no"]');if(e)e.focus();return}
  const C=CO();if(!Array.isArray(C.banks))C.banks=[];let a=v.to&&C.banks.find(x=>x.id===v.to);
  if(!a){a={id:uid(),def:!C.banks.some(x=>x.def)};C.banks.push(a)}
  Object.assign(a,{bank:v.bank||'OTHER',bname:v.bank?'':(a.bname||''),branch:v.branch,type:v.type||'sav',no:v.no,name:v.name||C.name||''});
  BKR.st='';$('#dlg').close();save();render();toast('บันทึกบัญชีแล้ว');setTimeout(()=>{const e=$('#bkaCard');if(e)e.scrollIntoView({block:'start',behavior:'smooth'})},120)};
// the button on the card
{const f=bkaCard;bkaCard=function(){return f.apply(this,arguments).replace('<button type="button" class="btn sm pri" data-a="bkaAdd">','<button type="button" class="btn sm" data-a="bkrPick" title="อ่านธนาคาร สาขา เลขที่บัญชี และชื่อบัญชีจากรูปสมุดบัญชีหรือไฟล์ PDF แล้วให้ตรวจก่อนบันทึก">📷 อ่านจากรูป / PDF</button><button type="button" class="btn sm pri" data-a="bkaAdd">')}}

if(typeof I18N==='object'&&I18N.en&&I18N.en.x){const X=I18N.en.x;Object.entries({
  '📷 อ่านจากรูป / PDF':'📷 Read from photo / PDF','อ่านบัญชีจากรูป / PDF':'Read account from photo / PDF','ตรวจข้อมูลบัญชีที่อ่านได้':'Check the account details read',
  'อ่านในเครื่องนี้ ไม่ได้ส่งรูปไปที่ใด ใช้เวลาราว 10–40 วินาที':'Read on this device, the picture is not sent anywhere. Takes about 10–40 seconds.',
  'ตรวจแล้ว บันทึก':'Checked, save','อ่านไฟล์อื่น':'Read another file','เลือกไฟล์อื่น':'Choose another file','บันทึกเป็น':'Save as','บัญชีใหม่':'New account',
  'ข้อความที่อ่านได้ทั้งหมด':'All text read','ตรวจทุกช่องให้ตรงกับสมุดบัญชีก่อนบันทึก โดยเฉพาะเลขที่บัญชี':'Check every box against the passbook before saving, above all the account number.',
  'กำลังอ่านเลขที่บัญชี…':'Reading the account number…','กำลังอ่านรูป…':'Reading the picture…','กำลังเปิด PDF…':'Opening the PDF…','กำลังโหลดตัวอ่านตัวอักษร (ครั้งแรกใช้เวลาสักครู่)…':'Loading the text reader (the first time takes a moment)…',
  'ลองรูปที่ชัดขึ้น ถ่ายตรง ไม่เอียง เห็นหน้าสมุดที่มีชื่อบัญชีและเลขที่บัญชี หรือพิมพ์เองในตาราง':'Try a sharper photo taken straight on, showing the passbook page with the account name and number, or type it in the table.'
}).forEach(([k,v])=>{if(!(k in X))X[k]=v})}
