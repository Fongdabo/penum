/* 4.99.127 (user: "อ่านชื่อผิด ขอให้ตรวจความถูกต้องกว่านี้ได้ไหม": a vowel and a tone mark of the given name were misread
   on the ID card, and differently again on the bankbook). After the whole-card read of 989-sub-read.js:
   - the name line (and the ID-number line) is cut out of the picture, enlarged and read again several ways;
     the readings are weighed against the English name printed on the card by how they sound;
   - the check dialog shows the cut-out picture beside the box, the English name, and a warning when they disagree;
   - the name on the ID card and the account name are compared, and either can be copied to the other. */
const SBRN_FIX=[[/ศึกดิ์?$/,'ศักดิ์'],[/ศักดิ$/,'ศักดิ์'],[/ฤทธิ$/,'ฤทธิ์'],[/สิทธิ$/,'สิทธิ์'],[/ฤทธ$/,'ฤทธิ์']];
const sbrnFix=w=>SBRN_FIX.reduce((s,[a,b])=>s.replace(a,b),w);
// sound skeleton: the consonants as they are said, so a Thai reading can be held against the English spelling
const SBRN_C={k:'กขฃคฅฆ',g:'ง',c:'จฉชฌ',s:'ซศษส',y:'ญย',t:'ฎฏฐฑฒดตถทธ',n:'ณน',p:'บปผพภ',f:'ฝฟ',m:'ม',r:'รฤ',l:'ลฬ',w:'ว',h:'หฮ'};
const SBRN_M={};Object.entries(SBRN_C).forEach(([k,v])=>[...v].forEach(c=>SBRN_M[c]=k));
function sbrnSkTh(w){const a=[...String(w).replace(/รร(?=[ก-ฮ]|$)/g,'ัน').replace(/รร/g,'ั').replace(/ทร์/g,'')],C=x=>!!SBRN_M[x],V=x=>/[ะ-ูเ-ๅ็]/.test(x||'');let o='';
  for(let i=0;i<a.length;i++){const c=a[i];if(!C(c))continue;const nx=a[i+1]||'';
    // silent: a consonant under ์ (also with a vowel mark between), ห before a low consonant
    if(nx==='์'||(/[ิ-ุ]/.test(nx)&&a[i+2]==='์'))continue;
    if(c==='ห'&&/[งญนมยรลว]/.test(nx))continue;
    // ว between two consonants is the vowel "ua"; อ is a vowel carrier
    if(c==='อ'||(c==='ว'&&i>0&&C(a[i-1])&&C(nx)&&!V(nx)))continue;
    // the last consonant closes the word: said k / t / p / n (ญ before another consonant too)
    const fin=i>0&&a.slice(i+1).every(x=>/[่-๋]/.test(x)),k=SBRN_M[c];
    o+=c==='ญ'&&(fin||C(nx)||/[เ-ไ]/.test(nx))?'n':fin?({s:'t',c:'t',r:'n',l:'n',y:'',p:'p'}[k]??k):k}return o.replace(/(.)\1+/g,'$1')}
function sbrnSkEn(w){let x=String(w||'').toLowerCase().replace(/[^a-z]/g,'');
  x=x.replace(/ng/g,'G').replace(/ch|sh|j/g,'C').replace(/th|dh/g,'t').replace(/ph|bh|f(?=f)/g,'p').replace(/kh|gh/g,'k').replace(/x/g,'ks').replace(/q/g,'k')
    .replace(/c/g,'k').replace(/g/g,'k').replace(/z/g,'s').replace(/d/g,'t').replace(/b/g,'p').replace(/v/g,'w').replace(/h(?![aeiouy])/g,'').replace(/rn$/,'n').replace(/[aeiou]/g,'').replace(/y$/,'')
    .replace(/G/g,'g').replace(/C/g,'c');return x.replace(/(.)\1+/g,'$1')}
const SBRN_NEAR=new Set(['rn','nr','ln','nl','rl','lr']);
const sbrnLev=(a,b)=>{const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:SBRN_NEAR.has(a[i-1]+b[j-1])?0.4:1));return d[a.length][b.length]};
// 0 (no likeness) … 1 (sounds the same)
const sbrnSim=(th,en)=>{const a=sbrnSkTh(th),b=sbrnSkEn(en);if(!a||!b)return 0;return 1-sbrnLev(a,b)/Math.max(a.length,b.length)};
// a finer check with the vowel that follows each consonant (i / u / other): tells "-ra-" from "-ri-" spellings
function sbrnTokTh(w){const a=[...String(w).replace(/รร(?=[ก-ฮ]|$)/g,'ัน').replace(/รร/g,'ั').replace(/ทร์/g,'')],C=x=>!!SBRN_M[x],T=[];
  for(let i=0;i<a.length;i++){const c=a[i];if(!C(c))continue;const nx=a[i+1]||'';
    if(nx==='์'||(/[ิ-ุ]/.test(nx)&&a[i+2]==='์'))continue;if(c==='ห'&&/[งญนมยรลว]/.test(nx))continue;
    if(c==='อ'){if(T.length===0||/[ิ-ู]/.test(nx))T.push('_'+(/[ิี]/.test(nx)?'i':/[ึื]/.test(nx)?'v':/[ุู]/.test(nx)?'u':''));continue}
    T.push(SBRN_M[c]+(/[ิี]/.test(nx)?'i':/[ึื]/.test(nx)?'v':/[ุู]/.test(nx)?'u':''))}return T}
function sbrnTokEn(w){const x=String(w||'').toLowerCase().replace(/[^a-z]/g,'').replace(/ng/g,'G').replace(/ch|sh|j/g,'C').replace(/th|dh/g,'t').replace(/ph|bh/g,'p').replace(/kh|gh/g,'k')
    .replace(/x/g,'ks').replace(/[cq]/g,'k').replace(/g/g,'k').replace(/z/g,'s').replace(/d/g,'t').replace(/b/g,'p').replace(/v/g,'w').replace(/G/g,'g').replace(/C/g,'c'),T=[];
  const re=/([^aeiouy]?)([aeiouy]*)/g;let m;while((m=re.exec(x))&&m[0]){const v=m[2],k=/^(ee|i|ie|ea|y|ui|ei)$/.test(v)?'i':/^(ue|eu|uea)$/.test(v)?'v':/^(u|oo|ou|uu)$/.test(v)?'u':'';
    if(m[1]==='h'&&!v)continue;T.push((m[1]||'_')+k)}return T}
const sbrnLevA=(a,b)=>{const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:a[i-1][0]===b[j-1][0]?0.5:1));return d[a.length][b.length]};
const sbrnSimV=(th,en)=>{const a=sbrnTokTh(th),b=sbrnTokEn(en);if(!a.length||!b.length)return 0;return 1-sbrnLevA(a,b)/Math.max(a.length,b.length)};
// a stray i/u mark (the reader often adds one): drop it when the English name says there is none
const SBRN_LOOK={'ิ':'ีื','ี':'ิื','ึ':'ืิ','ื':'ีึ','ุ':'ู','ู':'ุ'};
function sbrnTrim(th,en){if(!en)return th;let best=th,bs=sbrnSimV(th,en);const A=[...th];
  A.forEach((c,i)=>{if(!SBRN_LOOK[c])return;const vs=[A.filter((_,j)=>j!==i).join(''),...[...SBRN_LOOK[c]].map(r=>A.map((x,j)=>j===i?r:x).join(''))];
    vs.forEach(v=>{const s=sbrnSimV(v,en);if(s>bs+0.01){best=v;bs=s}})});return best}
// English name from the card text: "Name Mr. Somchai" / "Last name Jaidee"
function sbrnEn(t){const ti=(t.match(/\b(Mrs|Mr|Miss|Ms)\b\.?\s*([A-Za-z][A-Za-z-]+)/)||[]),ln=(t.match(/Last\s*n?ame\s*[:.]?\s*([A-Za-z][A-Za-z-]+)/i)||[]);
  return ti[2]||ln[1]?{ttl:ti[1]||'',fn:ti[2]||'',ln:ln[1]||''}:null}
const SBRN_T={mr:'นาย',mrs:'นาง',miss:'นางสาว',ms:'นางสาว'};
// the lines of the first read, with their boxes
const sbrnLines=bl=>{const L=[];(bl||[]).forEach(b=>(b.paragraphs||[]).forEach(p=>(p.lines||[]).forEach(l=>L.push({t:(l.text||'').trim(),b:l.bbox}))));return L};
// a line's box cut out of the picture, enlarged k times; mode '' / 'gray' (stretched) / 'bin' (black and white)
function sbrnCut(src,bb,k,mode,wide){const h=bb.y1-bb.y0,pad=Math.round(h*0.35),x0=Math.max(0,bb.x0-pad),y0=Math.max(0,bb.y0-pad),x1=Math.min(src.width,wide?src.width:bb.x1+pad*4),y1=Math.min(src.height,bb.y1+pad);
  const c=document.createElement('canvas');c.width=Math.max(1,(x1-x0)*k);c.height=Math.max(1,(y1-y0)*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,x0,y0,x1-x0,y1-y0,0,0,c.width,c.height);
  if(mode){const d=g.getImageData(0,0,c.width,c.height),a=d.data,n=a.length/4,G=new Float32Array(n);for(let i=0;i<n;i++)G[i]=0.3*a[i*4]+0.59*a[i*4+1]+0.11*a[i*4+2];
    const s=Float32Array.from(G).sort(),mn=s[Math.floor(n*0.02)],mx=s[Math.floor(n*0.98)];let th=128;
    if(mode==='bin'){const hi=new Array(256).fill(0);G.forEach(v=>hi[Math.max(0,Math.min(255,v|0))]++);let sum=0,sB=0,wB=0,best=0;for(let i=0;i<256;i++)sum+=i*hi[i];
      for(let i=0;i<256;i++){wB+=hi[i];if(!wB)continue;const wF=n-wB;if(!wF)break;sB+=i*hi[i];const v=wB*wF*(sB/wB-(sum-sB)/wF)**2;if(v>best){best=v;th=i}}}
    for(let i=0;i<n;i++){const v=mode==='bin'?(G[i]>th?255:0):Math.max(0,Math.min(255,(G[i]-mn)/(mx-mn||1)*255));a[i*4]=a[i*4+1]=a[i*4+2]=v}g.putImageData(d,0,0)}
  return c}
// the Thai given name and surname in one line of text (the title and the label are dropped)
function sbrnSplit(t){const W=String(t||'').replace(/(^|\s)(นางสาว|นาย|นาง)(?=[ก-ฮเ-ไ])/g,'$1$2 ').replace(/ชื่อตัวและชื่อสกุล|ชื่อตัว|ชื่อสกุล|และชื่อ\S*/g,' ').split(/\s+/).map(w=>w.replace(/[^฀-๿]/g,'')).filter(w=>w.length>=2&&/[ก-ฮ]/.test(w)&&!/[๐-๙]/.test(w));
  const ttl=/^(นางสาว|นาย|นาง|น\.ส|เด็กชาย|เด็กหญิง)$/;let i=W.findIndex(w=>ttl.test(w));const R=i>=0?W.slice(i+1):W.slice(-2);
  return R.slice(0,2).map(sbrnFix)}
async function sbrRefine(r,o,idc){const L=sbrnLines(r.blocks);if(!L.length)return;
  const hi=await bkrCanvas(r.src,r.a,3200),f=hi.width/r.c.width,sc=b=>({x0:b.x0*f,y0:b.y0*f,x1:b.x1*f,y1:b.y1*f}),K=b=>{const h=(b.y1-b.y0)*f;return [2,3,4].map(m=>Math.max(1,Math.round(m*40/Math.max(20,h)*2)/2))};
  const w=await Tesseract.createWorker(idc?['tha']:['tha','eng'],1);
  try{await w.setParameters({tessedit_pageseg_mode:'7'});
    const reads=async(bb,wide)=>{const out=[];for(const k of [...new Set(K(bb))])for(const m of ['','gray','bin']){const rr=await w.recognize(sbrnCut(hi,sc(bb),k,m,wide));out.push({t:(rr.data.text||'').trim(),cf:rr.data.confidence||0})}return out};
    const pic=(bb,wide)=>sbrnCut(hi,sc(bb),Math.min(2,Math.max(1,60/((bb.y1-bb.y0)*f))),'',wide).toDataURL('image/jpeg',0.85);
    if(idc){const en=sbrnEn(r.t);if(en)o.en=en;
      if(o.addr)o.addr=o.addr.replace(/^[\u0E00-\u0E7F]{0,3}อยู่\s*:?\s*/,'').replace(/หมู่ที(?=\s|\d)/g,'หมู่ที่');
      const ei=L.findIndex(l=>/\b(Mr|Mrs|Miss|Ms)\b|Name/i.test(l.t)&&!/Last/i.test(l.t));
      let ni=L.findIndex(l=>/ชื่อตัว|ตัวและ|ชื่อสกุล|และชื่อ/.test(l.t));if(ni<0&&ei>0)ni=ei-1;
      if(ni>=0){sbrSay('กำลังอ่านชื่อซ้ำให้ละเอียด…');const bb=L[ni].b;SBR.img.name=pic(bb,true);
        const C=[{t:L[ni].t,cf:50},...await reads(bb,true)].map(x=>({...x,p:sbrnSplit(x.t)})).filter(x=>x.p.length===2);
        if(C.length){// vote for each part, then weigh by how it sounds against the English name
          const part=i=>{const V={},enw0=en?(i?en.ln:en.fn):'';C.forEach(x=>{const k=sbrnTrim(x.p[i],enw0);V[k]=V[k]||{n:0,cf:0};V[k].n++;V[k].cf+=x.cf});const enw=en?(i?en.ln:en.fn):'';
            const W=Object.entries(V).map(([k,v])=>({k,s:v.n/C.length+(enw?2*sbrnSim(k,enw)+sbrnSimV(k,enw):0)+v.cf/C.length/1000,sim:enw?sbrnSim(k,enw):null})).sort((a,b)=>b.s-a.s)[0];
            if(enw){const t=sbrnTrim(W.k,enw);if(t!==W.k){W.k=t;W.sim=sbrnSim(t,enw)}}return W};
          const a=part(0),b=part(1),tt=en&&SBRN_T[(en.ttl||'').toLowerCase()]||(o.name||'').match(/^(นางสาว|นาย|นาง)/)?.[1]||'';
          o.name=`${tt}${tt?' ':''}${a.k} ${b.k}`.trim();SBR.sim=a.sim==null?null:Math.min(a.sim,b.sim)}}
      // the 13 digits: their own line, read digits-only, the one passing the check digit wins
      // (the whole-card read can find a wrong number that passes the check digit by chance, so this runs every time)
      const lim=ni<0?L.length:ni;let ii=L.findIndex((l,i)=>i<lim&&l.t.replace(/\D/g,'').length>=5);
      if(ii<0)ii=L.findIndex((l,i)=>i<lim&&/Identification|เลขประจ/.test(l.t));
      if(ii>=0){sbrSay('กำลังอ่านเลขบัตรซ้ำ…');await w.reinitialize('eng');await w.setParameters({tessedit_char_whitelist:'0123456789 ',tessedit_pageseg_mode:'7'});
        const V={};for(const j of [ii,ii+1].filter(j=>L[j]&&j!==ni&&j<lim+1))for(const x of await reads(L[j].b,true)){const d=x.t.replace(/\D/g,'');
          if(d.length===13&&sbrIdOk(d))V[d]=(V[d]||0)+2;else for(let s=0;s+13<=d.length;s++){const y=d.slice(s,s+13);if(sbrIdOk(y))V[y]=(V[y]||0)+1}}
        if(o.idno&&V[o.idno])V[o.idno]+=1;const top=Object.entries(V).sort((a,b)=>b[1]-a[1])[0];
        if(top&&top[1]>=2){o.idno=top[0];SBR.img.idno=pic(L[ii].b,true)}else if(o.idno&&!V[o.idno]){SBR.idWarn=1;SBR.img.idno=pic(L[ii].b,true)}}}
    else{// bankbook: the account-name line, read again and voted
      const nm=o.bnm||'',core=x=>x.replace(/[^ก-ฮ]/g,'');let ni=L.findIndex(l=>/ชื่อบัญชี|ชื่อ\s*[:：]|Account\s*Name/i.test(l.t));
      if(ni<0&&nm)ni=L.findIndex(l=>core(l.t).includes(core(nm).slice(0,4)));
      if(ni>=0){sbrSay('กำลังอ่านชื่อบัญชีซ้ำให้ละเอียด…');const bb=L[ni].b;SBR.img.bnm=pic(bb,true);
        const C=[{t:L[ni].t,cf:50},...await reads(bb,true)].map(x=>({...x,p:sbrnSplit(x.t.replace(/ชื่อบัญชี|Account\s*Name/ig,' '))})).filter(x=>x.p.length===2);
        // each part voted; the payee's name already on the form (often from the ID card) counts too
        const row=SBR.ctx&&sbrRow(SBR.ctx.c,SBR.ctx.id),ref=row?sbrnSplit(String(row.name||'')):[],lv=(a,b)=>1-sbrnLev([...a],[...b])/Math.max(a.length,b.length,1);
        if(C.length){const part=i=>{const V={};C.forEach(x=>{const k=x.p[i];V[k]=(V[k]||0)+1});return Object.entries(V).map(([k,v])=>[k,v/C.length+(ref[i]?2*lv(k,ref[i])+(k===ref[i]?1:0):0)]).sort((a,b)=>b[1]-a[1])[0][0]};
          const best=part(0)+' '+part(1),tt=(nm.match(/^(นางสาว|นาย|นาง|น\.ส\.)/)||[])[1]||'';
          o.bnm=`${tt}${tt?' ':''}${best}`.trim()}}
      /* 4.99.128 (user: "เลขบัญชีด้วยนะ"): the account-number line too, read digits-only several ways and voted
         (bank numbers have no check digit, so the picture is shown and a split vote is flagged) */
      const dg=x=>x.replace(/\D/g,''),bn=dg(o.bno||'');let bi=bn.length>=6?L.findIndex(l=>dg(l.t).includes(bn.slice(0,6))||dg(l.t).includes(bn.slice(-6))):-1;
      if(bi<0)bi=L.findIndex(l=>/เลขที่บัญชี|บัญชีเลขที่|Account\s*No|A\/C/i.test(l.t)&&dg(l.t).length>=6);
      if(bi<0)bi=L.findIndex(l=>{const d=dg(l.t);return d.length>=10&&d.length<=14&&!/^0[2-9]\d{7,8}$/.test(d)});
      if(bi>=0){sbrSay('กำลังอ่านเลขบัญชีซ้ำให้ละเอียด…');await w.reinitialize('eng');await w.setParameters({tessedit_char_whitelist:'0123456789-',tessedit_pageseg_mode:'7'});
        const V={};let n=0;for(const x of await reads(L[bi].b,true)){const k=dg(bkrNo(x.t)||'');if(k.length>=10&&k.length<=12){V[k]=(V[k]||0)+1;n++}}
        if(bn&&V[bn])V[bn]+=1;const top=Object.entries(V).sort((a,b)=>b[1]-a[1])[0];SBR.img.bno=pic(L[bi].b,true);
        if(top){o.bno=top[0];if(top[1]<Math.max(2,n/2))SBR.bnoWarn=1}else if(bn)SBR.bnoWarn=1}}}
  finally{w.terminate().catch(()=>{})}}
// the check dialog: under each box the cut-out picture, then the English name, then the ID / account-name comparison
// (each note is put straight after the box, so they are added from the last to the first)
{const f=sbrDlg;sbrDlg=function(t){const R=SBR.res,C=SBR.ctx,st=SBR.st;f.apply(this,arguments);if(st==='run'||!R||!C)return;
  const form=$('#sbrForm');if(!form)return;const s=sbrRow(C.c,C.id),M=SBR_MAP[C.c==='com'?'com':'subs'],I=SBR.img||{};
  const plain=x=>String(x||'').replace(/^(นางสาว|นาย|นาง|น\.ส\.)\s*/,'').replace(/\s+/g,' ').trim();
  const add=(k,h)=>{const e=form.querySelector(`[data-sr="${k}"]`);if(e)e.insertAdjacentHTML('afterend',h)};
  const other=C.fld==='idf'?['bnm','ชื่อบัญชี']:['name','ชื่อ-สกุล'],mine=C.fld==='idf'?'name':'bnm',cur=s&&s[M[other[0]]],got=R[mine];
  if(cur&&got&&plain(cur)!==plain(got)){
    add(mine,`<small class="sbrn-warn" style="display:block">ไม่ตรงกับ${other[1]}ที่มีอยู่: <b>${esc(cur)}</b> ชื่อบัญชีต้องเป็นชื่อเดียวกับบัตร${C.fld==='idf'?'':
      ` <button type="button" class="btn sm ghost" data-a="sbrnUse" data-k="${mine}" data-v="${esc(cur)}">ใช้ "${esc(cur)}"</button>`}</small>`);
    if(C.fld==='idf'&&!form.querySelector('[data-sr="bnm"]'))form.querySelector('tbody').insertAdjacentHTML('beforeend',`<tr><td><label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" data-sk="bnm" checked>ชื่อบัญชี</label></td><td><input data-sr="bnm" value="${esc(got)}"><small class="muted" style="display:block">แก้ชื่อบัญชีให้ตรงกับบัตร (เดิม: ${esc(cur)}) เอาติ๊กออกถ้าไม่ต้องการ</small></td><td></td></tr>`)}
  if(R.en&&R.name){const ok=SBR.sim==null||SBR.sim>=0.8;
    add('name',`<small class="${ok?'muted':'sbrn-warn'}" style="display:block">ชื่อภาษาอังกฤษบนบัตร: <b>${esc([R.en.ttl&&R.en.ttl+'.',R.en.fn,R.en.ln].filter(Boolean).join(' '))}</b>${ok?'':' · ชื่อไทยที่อ่านได้ออกเสียงไม่ตรงกับชื่ออังกฤษ อาจอ่านผิด ตรวจกับรูปก่อน'}</small>`)}
  if(SBR.idWarn&&R.idno)add('idno',`<small class="sbrn-warn" style="display:block">อ่านเลขนี้ซ้ำแล้วได้ไม่ตรงกัน ตรวจกับรูปทีละหลัก</small>`);
  if(SBR.bnoWarn&&R.bno)add('bno',`<small class="sbrn-warn" style="display:block">อ่านเลขนี้ซ้ำแล้วได้ไม่ตรงกันทุกรอบ ตรวจกับรูปทีละหลัก</small>`);
  ['name','bnm','idno','bno'].forEach(k=>{if(I[k])add(k,`<div class="sbrn-pic"><img src="${I[k]}" alt="บรรทัดนี้ในรูป"><small class="muted">ในรูป: ${/no$/.test(k)?"เทียบทีละหลักกับช่องด้านบน":"เทียบตัวสะกดกับช่องด้านบน"}</small></div>`)})}}
ACT.sbrnUse=b=>{const e=document.querySelector(`#sbrForm [data-sr="${b.dataset.k}"]`);if(e){e.value=b.dataset.v;const cb=document.querySelector(`#sbrForm [data-sk="${b.dataset.k}"]`);if(cb)cb.checked=true}};
document.head.insertAdjacentHTML('beforeend',`<style>
.sbrn-pic{margin-top:4px}.sbrn-pic img{display:block;max-width:100%;max-height:70px;border:1px solid var(--line,#ccd);border-radius:6px;background:#fff}
.sbrn-warn{color:var(--warn-c,#b26a00)}.sbrn-warn .btn{margin-left:6px}
</style>`);
