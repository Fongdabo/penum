/* ---------- 4.99.143 one quotation look with a colour choice (user, 2026-12-05: "ต่างกันตรงไหน ... ทำไมไม่รวมกันเลย", "ก็ทำให้เลือกสีได้ก็จบแล้ว")
   ORIEN Modern, ขาวดำเรียบ, สีตามโลโก้บริษัท and ย่อ 1 หน้า (983) were one layout in four cards. The gallery now shows one card, ORIEN Modern,
   with a colour row (ORIEN / ขาวดำ / สีจากโลโก้ / เลือกสีเอง) and a ย่อ 1 หน้า tick, so any colour can also be one page.
   Q.fcol: '' ORIEN, 'mono', 'logo' (C.formLogoCol, read from the company logo), 'own' (C.formColor, the old "brand" colour, company-wide).
   A quotation saved before keeps Q.form 'mono' / 'brand' / 'short' and no Q.fcol, and prints exactly as before through 983;
   it moves to Q.fcol (form 'modern', or 'short' when one page) only when the colour or the tick is changed here. */
const LK_BASE=new Set(['modern','mono','brand','short']);
const LK_COLS=[['','ORIEN','#1C8F9B'],['mono','ขาวดำ','#222222'],['logo','สีจากโลโก้',''],['own','เลือกสีเอง','']];
const lkIs=id=>LK_BASE.has(id)||/^lk-/.test(id||'');
// the colour a quotation prints in, old picks read as they printed
const lkCol=Q=>{if(Q.fcol!=null)return Q.fcol;const c=fsCur(Q);return c==='mono'?'mono':c==='brand'?'own':''};
const lkLogoKey=C=>{const s=C.logo||'';return s.length+':'+s.slice(-24)};
const lkHex=(C,c)=>c==='own'?(fsRgb(C.formColor)?C.formColor:'#1c8f9b'):c==='logo'?(fsRgb(C.formLogoCol)?C.formLogoCol:fsRgb(C.formColor)?C.formColor:'#1c8f9b'):'';
async function lkLogoRead(C){if(!C.logo)return '';if(C.formLogoKey===lkLogoKey(C)&&fsRgb(C.formLogoCol))return C.formLogoCol;
  const c=await fsLogoColor(C.logo);if(c){C.formLogoCol=c;C.formLogoKey=lkLogoKey(C)}return c}
// move an older pick onto the new fields (prints the same)
function lkMove(Q){if(Q.fcol==null)Q.fcol=lkCol(Q);Q.look='';Q.form=Q.one?'short':'modern'}

// 4.99.144 (user, 2026-12-06: "อยากได้เป็นสีฟ้าสวยๆ แต่เลือกสีแล้วสีฟ้าไม่มา"): 983's fsVars darkens a light colour by mixing in black,
// which turned a sky blue into a dull dark teal. Here the colour keeps its hue and saturation and only its lightness goes down,
// as far as white text needs, so the band reads as the colour picked. Old "brand" quotations still print through fsVars, as before.
const lkHsl=c=>{const [r,g,b]=c.map(x=>x/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0,s=0;
  if(d){s=d/(1-Math.abs(2*l-1));h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}return [h,s,l]};
const lkRgb=(h,s,l)=>{const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return [f(0),f(8),f(4)].map(x=>x*255)};
// 4.99.146 k = ความเข้ม 0 (อ่อน) .. 100 (เข้ม), 50 = as 4.99.145 (Q.fshade, per quotation)
const lkK=Q=>{const v=Number(Q&&Q.fshade);return Number.isFinite(v)?Math.max(0,Math.min(100,v)):50};
function lkVars(hex,k=50){const t=k/100,lt=t<.5?0.55-(0.55-0.33)*t*2:0.33-(0.33-0.16)*(t-.5)*2,dt=t<.5?0.15-(0.15-0.07)*t*2:0.07-(0.07-0.03)*(t-.5)*2;const raw=fsRgb(hex)||[28,143,155],W=[255,255,255],[h,s0,l0]=lkHsl(raw),s=Math.min(1,s0);
  // the colour itself stays bright (only a very light one is toned down); the dark end of the band, the table heads and the total box
  // take a deep shade of the same hue, where the white text sits
  let l=l0;for(let i=0;i<60&&fsLum(lkRgb(h,s,l))>lt;i++)l-=0.01;
  let d=l*(0.85-0.35*t);for(let i=0;i<80&&fsLum(lkRgb(h,s,d))>dt;i++)d-=0.01;
  const c=lkRgb(h,s,l),qn=lkRgb(h,s,Math.max(0.08,d));
  return {'--qn':fsHex(qn),'--qt':fsHex(c),'--q2':fsHex(fsMix(qn,c,0.5)),'--q3':fsHex(fsMix(raw,W,0.2)),'--qe':fsHex(fsMix(c,W,0.8)),
    '--qs':fsHex(fsMix(c,W,0.9)),'--qz':fsHex(fsMix(c,W,0.965)),'--ql':fsHex(fsMix(c,W,0.78)),'--qo':fsHex(raw),'--qr':fsHex(raw)}}

// the colour over the print: the same classes 983 used for its mono and brand forms
{const f=PRINT.quote;PRINT.quote=function(id){const h=f.apply(this,arguments),C=CO(),Q=(C.quotes||[]).find(q=>q.id===id);
  if(!Q||Q.fcol==null||!Q.fcol||typeof h!=='string'||h.indexOf('<div class="qm"')<0||!lkIs(fsCur(Q)))return h;
  const F=fsForm(fsCur(Q));if(F&&(F.th||F.pr))return h;
  const st=Q.fcol==='mono'?'':` style="${Object.entries(lkVars(lkHex(C,Q.fcol),lkK(Q))).map(([k,v])=>`${k}:${v}`).join(';')}"`;
  return (h.indexOf(FS_CSS)<0?FS_CSS:'')+h.replaceAll('<div class="qm"',`<div class="qm fs-${Q.fcol==='mono'?'mono':'brand lk-c'}"${st}`)}}
// 4.99.145 (user, 2026-12-06, picked a bright cyan and got dark teal): the title band and the top line end in the colour exactly as picked;
// the band's text sits on its dark left end, so it still reads
document.head.insertAdjacentHTML('beforeend',`<style>#print .qm.fs-brand.lk-c .qm-ti{background:linear-gradient(110deg,var(--qn) 0%,var(--q2) 38%,var(--qt) 68%,var(--qr) 100%)}
#print .qm.fs-brand.lk-c .qm-bar{background:linear-gradient(90deg,var(--qn) 0%,var(--qt) 50%,var(--qr) 100%)}</style>`);

// a hidden form per colour and page count, only so the card's small picture shows the quotation's own colour (983 fsMini caches by form id)
function lkMini(Q){const c=lkCol(Q),one=!!Q.one;if(!c&&!one&&!Q.fsoft)return 'modern';const C=CO(),id=`lk-${c||'orien'}-${one?1:0}-${Q.fsoft&&c!=='mono'?'s':''}-${(lkHex(C,c)||'').slice(1)}-${c==='own'||c==='logo'?lkK(Q):''}`;
  if(!fsForm(id)){FS_FORMS.push({id,g:'pvt',n:'ORIEN Modern',d:'',p:0,set:{look:'',one,fcol:c,fshade:lkK(Q),fsoft:Q.fsoft&&c!=='mono'?1:0}});FS_HIDE.add(id)}return id}
FS_HIDE.add('mono');FS_HIDE.add('brand');FS_HIDE.add('short');
{const F=fsForm('modern');if(F)F.d='แบบเริ่มต้น เลือกสีได้ (ORIEN ขาวดำ สีโลโก้ หรือสีที่เลือกเอง) และย่อให้อยู่ 1 หน้าได้'}

const LK_UI=`<style>
.lkc{display:flex;flex-direction:column;gap:8px;margin-top:10px;padding:10px 12px;border:1px solid var(--line);border-radius:10px}
.lkc-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px}.lkc-r>b{min-width:64px}
.lkc-r button{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border:1.5px solid var(--line);border-radius:18px;background:var(--surface);color:inherit;font:inherit;font-size:13px;cursor:pointer}
.lkc-r button:hover{border-color:var(--accent)}.lkc-r button.on{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 25%,transparent);font-weight:600}
.lkc-r button[disabled]{opacity:.5;cursor:not-allowed}
.lkc-r i{display:inline-block;width:16px;height:16px;border-radius:50%;border:1px solid rgba(0,0,0,.25);flex:none}
.lkc-r input[type=color]{width:40px;height:28px;padding:0 2px;border-radius:6px}
.lkc-r label{display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:13px}
</style>`;
function lkPanel(Q){const C=CO(),c=lkCol(Q),sw=v=>{const x=v==='logo'?(fsRgb(C.formLogoCol)?C.formLogoCol:''):v==='own'?(fsRgb(C.formColor)?C.formColor:''):LK_COLS.find(r=>r[0]===v)[2];
    return x?`<i style="background:${esc(x)}"></i>`:`<i style="background:conic-gradient(#e33,#ec3,#3c6,#39e,#a3e,#e33)"></i>`};
  const btn=([v,t])=>`<button type="button" class="${c===v?'on':''}" data-a="lkCol" data-id="${Q.id}" data-v="${v}" aria-pressed="${c===v}"${v==='logo'&&!C.logo?' disabled title="ใส่โลโก้บริษัทในตั้งค่าบริษัทก่อน"':''}>${v==='mono'?'<i style="background:linear-gradient(90deg,#111 50%,#fff 50%)"></i>':sw(v)}${t}</button>`;
  return LK_UI+`<div class="lkc"><div class="lkc-r"><b>สีของใบ</b>${LK_COLS.map(btn).join('')}${c==='own'?`<input type="color" data-lkc="${Q.id}" value="${esc(lkHex(C,'own'))}" aria-label="เลือกสีเอง"><small class="muted">สีนี้ใช้กับทุกใบที่เลือก "เลือกสีเอง"</small>`:''}</div>
    ${c==='own'||c==='logo'?`<div class="lkc-r"><b>ความเข้ม</b><small>อ่อน</small><input type="range" min="0" max="100" step="10" value="${lkK(Q)}" data-lks="${Q.id}" aria-label="ความเข้มของสี" style="width:200px"><small>เข้ม</small><small class="muted">ปรับแล้วดูที่ตัวอย่างใบด้านขวาได้ทันที</small></div>`:''}
${c!=='mono'?`<div class="lkc-r"><b>พื้นแถบ</b>${[[0,'สีเข้ม ตัวหนังสือขาว'],[1,'สีอ่อน ตัวหนังสือสี']].map(([v,t])=>`<button type="button" class="${!!Q.fsoft===!!v?'on':''}" data-a="lkSoft" data-id="${Q.id}" data-v="${v}" aria-pressed="${!!Q.fsoft===!!v}"><i style="background:${v?'var(--surface)':'#16324F'};border-color:#1C8F9B"></i>${t}</button>`).join('')}<small class="muted">หัวใบ หัวตาราง และยอดรวม</small></div>`:''}
    <div class="lkc-r"><b>ความยาว</b><label><input type="checkbox" data-lk1="${Q.id}"${Q.one?' checked':''}> ย่อ 1 หน้า</label><small class="muted">รายการ ยอดรวม และลายเซ็นอยู่หน้าเดียว เหมาะกับงานเล็ก งานซ่อม</small></div></div>`}

// the gallery: one ORIEN Modern card for the four, its picture in the quotation's colour, the colour row under the cards
{const f=salesQuote;salesQuote=function(){const C=CO(),Q=C.quotes.find(q=>q.id===S.sel.quote)||C.quotes.slice().reverse()[0];
  const base=Q&&lkIs(fsCur(Q)),fm=Q&&Q.form;if(base)Q.form='modern';let h;
  try{h=f.apply(this,arguments)}finally{if(base){if(fm===undefined)delete Q.form;else Q.form=fm}}
  if(!base||h.indexOf('<div class="fsg-l">')<0)return h;
  const m=lkMini(Q);if(m!=='modern')h=h.replace('data-fsmini="modern"',`data-fsmini="${m}"`).replace(/(<img class="fs-mini" alt="" data-fsmini="lk-[^"]*") src="[^"]*"/,'$1');
  if(m!=='modern'&&FS_MINI[fsMiniKey(fsForm(m))])h=h.replace(`data-fsmini="${m}"`,`data-fsmini="${m}" src="${FS_MINI[fsMiniKey(fsForm(m))]}"`);
  const k=h.indexOf('<div class="fsg-l">'),e=h.indexOf('</div>',k);return e<0?h:h.slice(0,e+6)+lkPanel(Q)+h.slice(e+6)}}

ACT.lkCol=async b=>{const C=CO(),Q=C.quotes.find(q=>q.id===b.dataset.id),v=b.dataset.v;if(!Q)return;
  if(v==='logo'){const c=await lkLogoRead(C);if(!c){toast('อ่านสีจากโลโก้ไม่ได้ ลองเลือกสีเอง');return}}
  if(v==='own'&&!fsRgb(C.formColor))C.formColor=(await lkLogoRead(C))||'#1c8f9b';
  lkMove(Q);Q.fcol=v;save();render();toast(`ใบเสนอราคานี้พิมพ์สี ${(LK_COLS.find(r=>r[0]===v)||[,''])[1]}แล้ว`)};
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset)return;const C=CO();
  if(t.dataset.lk1){const Q=C.quotes.find(q=>q.id===t.dataset.lk1);if(!Q)return;Q.one=!!t.checked;lkMove(Q);save();render();toast(Q.one?'ย่อให้อยู่ 1 หน้าแล้ว':'พิมพ์แบบเต็มแล้ว')}
  else if(t.dataset.lks){const Q=C.quotes.find(q=>q.id===t.dataset.lks);if(!Q)return;Q.fshade=Math.max(0,Math.min(100,Number(t.value)||0));save();render()}
  else if(t.dataset.lkc){const Q=C.quotes.find(q=>q.id===t.dataset.lkc);if(!Q||!fsRgb(t.value))return;C.formColor=t.value;lkMove(Q);Q.fcol='own';save();render()}});

// the line above the quotation lines (939) names the colour and the page count
if(typeof qfcBar==='function'){const f=qfcBar;qfcBar=function(Q){const h=f.apply(this,arguments);if(!Q||!lkIs(fsCur(Q)))return h;const k=qForm(Q);if(k==='G'||k==='E')return h;
  const c=lkCol(Q),t='ORIEN Modern'+(c?' · '+(LK_COLS.find(r=>r[0]===c)||[,''])[1]:'')+(Q.one?' · ย่อ 1 หน้า':'');
  return h.replace(/(พิมพ์เป็น <b>)[^<]*(<\/b>)/,`$1${esc(t)}$2`)}}

// 4.99.147 (user, 2026-12-06: "กับโลโก้บริษัท ให้เติมช่องหรือใหญ่กว่านี้"): the logo on the quotation was 46 px high and a logo file with
// white or clear margins printed even smaller. The header logo is now cut to its drawn part (empty margins trimmed once per logo,
// kept in memory) and printed larger.
let LK_LG={k:'',u:''};
function lkLogoTrim(){const C=CO();if(!C||!C.logo)return;const k=lkLogoKey(C);if(LK_LG.k===k)return;LK_LG={k,u:''};const im=new Image();
  im.onload=()=>{try{const w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)return;const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(im,0,0);
    const d=x.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
    for(let y=0;y<h;y++)for(let i=0;i<w;i++){const o=(y*w+i)*4;if(d[o+3]<24||(d[o]>238&&d[o+1]>238&&d[o+2]>238))continue;if(i<x0)x0=i;if(i>x1)x1=i;if(y<y0)y0=y;if(y>y1)y1=y}
    if(x1<0)return;const p=Math.round(Math.max(w,h)*0.01);x0=Math.max(0,x0-p);y0=Math.max(0,y0-p);x1=Math.min(w-1,x1+p);y1=Math.min(h-1,y1+p);
    const cw=x1-x0+1,ch=y1-y0+1;if(cw*ch>w*h*0.94){if(LK_LG.k===k)LK_LG.u=C.logo;return}
    const c2=document.createElement('canvas');c2.width=cw;c2.height=ch;c2.getContext('2d').drawImage(cv,x0,y0,cw,ch,0,0,cw,ch);if(LK_LG.k===k)LK_LG.u=c2.toDataURL('image/png')}catch(e){console.error(e)}};
  im.src=C.logo}
{const f=render;render=function(){const r=f.apply(this,arguments);try{lkLogoTrim()}catch(e){}return r}}
{const f=PRINT.quote;PRINT.quote=function(){let h=f.apply(this,arguments);const C=CO();if(typeof h!=='string'||!C||!C.logo||h.indexOf('<div class="qm-h">')<0)return h;
  lkLogoTrim();const u=LK_LG.k===lkLogoKey(C)&&LK_LG.u?LK_LG.u:C.logo;
  return h.replace(`<div class="qm-h"><div><img src="${C.logo}" alt="">`,`<div class="qm-h"><div class="lk-lgw"><img class="lk-lg" src="${u}" alt="">`).replaceAll(`<div class="qm-h"><div><img src="${C.logo}" alt="">`,`<div class="qm-h"><div class="lk-lgw"><img class="lk-lg" src="${u}" alt="">`)}}
document.head.insertAdjacentHTML('beforeend',`<style>#print .qm .qm-h img.lk-lg{height:auto;max-height:72px;width:auto;max-width:330px;display:block}</style>`);

// 4.99.148 (user, 2026-12-06, showing the number box: "ถ้าอยากปรับให้สีประมาณนี้ละต้องทำยังไง"): พื้นแถบ สีอ่อน, Q.fsoft. The title band,
// table heads, total rows and grand total take the pale tint of the colour (--qs) with text in its deep shade (--qn), as the number box does.
// Any colour but ขาวดำ; ORIEN uses its own variables.
{const f=PRINT.quote;PRINT.quote=function(id){const h=f.apply(this,arguments),C=CO(),Q=(C.quotes||[]).find(q=>q.id===id);
  if(!Q||!Q.fsoft||Q.fcol==='mono'||typeof h!=='string'||h.indexOf('<div class="qm')<0||!lkIs(fsCur(Q)))return h;const F=fsForm(fsCur(Q));if(F&&(F.th||F.pr))return h;
  return h.replace(/<div class="qm(?=[ "])/g,'<div class="qm lk-soft')}}
ACT.lkSoft=b=>{const Q=CO().quotes.find(q=>q.id===b.dataset.id);if(!Q)return;lkMove(Q);Q.fsoft=b.dataset.v==='1'?1:0;save();render()};
{const S0='#print div.qm.lk-soft.lk-soft';document.head.insertAdjacentHTML('beforeend',`<style>
${S0} .qm-ti{background:var(--qs)!important;color:var(--qn);border:1px solid var(--ql)}
${S0} .qm-ti:before,${S0} .qm-ti:after{display:none}
${S0} .qm-ti small{color:var(--qt)!important}${S0} .qm-ti h1{color:var(--qn)!important}${S0} .qm-ti p{color:var(--qn)!important;opacity:.8}
${S0} table.qm-t thead tr.ch th{background:var(--qs)!important;color:var(--qn)!important;border-right:1px solid #fff}
${S0} table.qm-t thead tr.ch2 th{background:var(--qz)!important;color:var(--qn)!important}
${S0} table.qm-t thead th .en,${S0} table.qm-t tr.tt td .en,${S0} .qm-tot div.gt .en,${S0} .sow-h small{color:var(--qt)!important}
${S0} table.qm-t tr.tt td{background:var(--qs)!important;color:var(--qn)!important;border-top:1.5px solid var(--qt)}
${S0} .qm-tot div.gt{background:var(--qs)!important;color:var(--qn)!important;border-top:1.5px solid var(--qt)}${S0} .qm-tot div.gt b,${S0} .qm-tot div.gt span{color:var(--qn)!important}
${S0} .sow-h{background:var(--qs)!important;color:var(--qn)!important;border:1px solid var(--ql)}
</style>`)}
