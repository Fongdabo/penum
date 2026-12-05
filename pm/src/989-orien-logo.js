/* ---------- 4.99.140 โลโก้บริษัทจาก ORIEN: the logo ORIEN keeps for a customer fills this company's logo when it has none ----------
   User 2026-12-05: a company registered in ORIEN with a logo showed only "P" in เลือกบริษัท. The code carries no logo (it
   would make the link far too long), so ORIEN ฝ่ายขาย sends the logo to its Supabase beside the renewals (penum_lic_put,
   sales/index.html lgSweep), encrypted with each of the customer's codes and cut into pieces of at most 8000 characters:
   row k = first 12 bytes of sha256('g' + piece + '.' + code), key sha256('lk' + code), iv in the first piece.
   A logo the company set itself is never replaced, and one it removed is not brought back (DB.co.lgO remembers the logo
   that came from ORIEN). Companies already activated get theirs the next time PM opens online. */
const LGOK=/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const lgHash=s=>{let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return s.length+'.'+(h>>>0).toString(36)};
const LGC={};
async function lgOrien(code){code=licNorm(code);const sb=typeof SBCFG==='object'&&SBCFG&&SBCFG.url&&SBCFG.key?SBCFG:null;if(!code||!sb)return null;
  if(LGC[code])return LGC[code];const o=await licCheck(code);if(!o.p)return null;
  const hex=u=>[...u.slice(0,12)].map(b=>b.toString(16).padStart(2,'0')).join(''),K=[];for(let i=0;i<30;i++)K.push(hex(await sha('g'+i+'.'+code)));
  let j=null;try{const r=await fetch(sb.url+'/rest/v1/rpc/penum_lic_get',{method:'POST',cache:'no-store',headers:{apikey:sb.key,'Content-Type':'application/json'},body:JSON.stringify({p_k:K})});j=r.ok?await r.json():null}catch(e){}
  if(!j)return null;// offline or a failed call: ask again later
  const P=[];for(const k of K){if(!j[k])break;P.push(j[k])}let lg=null;
  if(P.length){const key=await crypto.subtle.importKey('raw',await sha('lk'+code),'AES-GCM',false,['decrypt']);
    // pieces left over from an earlier, longer logo may follow: the shortest run that opens is the logo
    for(let n=1;n<=P.length&&!lg;n++){try{const x=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:licB64(P[0].iv)},key,licB64(P.slice(0,n).map(p=>p.ct).join('')))));
      if(x&&LGOK.test(x.logo||''))lg=x.logo}catch(e){}}}
  if(lg)LGC[code]=lg;return lg}
async function lgFill(){try{if(DEMOPG||!licOn()||DB.co.logo||licRO())return;const cur=DB.co.lic,lg=await lgOrien(cur);
  if(!lg||DB.co.logo||DB.co.lic!==cur||DB.co.lgO===lgHash(lg))return;
  DB.co.logo=lg;DB.co.lgO=lgHash(lg);save(true);render();toast('ใส่โลโก้บริษัทจาก ORIEN ให้แล้ว เปลี่ยนได้ที่ ตั้งค่า › ข้อมูลบริษัท')}catch(e){}}
if(!DEMOPG){setTimeout(lgFill,6000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(lgFill,3000)})}
// เลือกบริษัท: another company on this device with no logo yet shows ORIEN's (its own data gets it when it is opened).
// 4.99.141 the same company in two sets (its link opened twice) looked identical: each row now says what it holds and
// "ชุดซ้ำ" marks a company that is in more than one set, so the empty one can be removed with นำบริษัทนี้ออกจากเครื่องนี้.
const coSlotData=sl=>{if(sl===COSLOT)return DB;try{return JSON.parse(localStorage.getItem('penum.pm.v1'+(sl?'.c'+sl:''))||'null')}catch(e){return null}};
function coSlotTxt(d){const C=d&&d.co||{},L=a=>Array.isArray(a)?a.length:0,np=d&&d.projects?Object.values(d.projects).filter(p=>p&&((p.boq&&p.boq.items||[]).length||(p.tasks||[]).length||(p.info&&p.info.client))).length:0;
  const t=[`โครงการ ${np}`,`ลูกค้า ${L(C.customers)}`,`ใบเสนอราคา ${L(C.quotes)}`,`พนักงาน ${L(C.staff)}`];if(C.setupAt)t.push('ตั้งค่าเมื่อ '+String(C.setupAt).slice(0,10));return t.join(' · ')}
{const f=ACT.coPick;ACT.coPick=function(){const x=f.apply(this,arguments);const B=[...document.querySelectorAll('#dlg .co-l button[data-k]')],who={};
  B.forEach(b=>{const c=coPeek(b.dataset.k),p=c&&c.lic&&licPeek(licNorm(c.lic));b._who=p&&p.id?coBase(p.id):'';if(b._who)who[b._who]=(who[b._who]||0)+1});
  B.forEach(b=>{const sm=b.querySelector('small');if(sm){sm.insertAdjacentHTML('beforeend',`<br><span style="opacity:.8">${esc(coSlotTxt(coSlotData(b.dataset.k)))}</span>`);
      if(b._who&&who[b._who]>1)sm.insertAdjacentHTML('afterbegin','<span class="pill warn" style="margin-right:6px">ชุดซ้ำ</span>')}
    const m=b.querySelector('.mark'),c=m&&coPeek(b.dataset.k);if(!c||!c.lic)return;
    lgOrien(c.lic).then(lg=>{if(lg&&m.isConnected){const i=document.createElement('img');i.src=lg;i.alt='';m.replaceWith(i)}}).catch(()=>{})});
  if(Object.values(who).some(n=>n>1))document.querySelector('#dlg .co-l').insertAdjacentHTML('afterend','<p class="hint"><b>ชุดซ้ำ</b> = บริษัทเดียวกันถูกเปิดไว้ 2 ชุดในเครื่องนี้ (มักเกิดจากกดลิงก์เปิดใช้งานซ้ำ) ดูตัวเลขใต้ชื่อว่าชุดไหนมีข้อมูล สลับไปชุดที่ไม่ใช้ แล้วกด “นำบริษัทนี้ออกจากเครื่องนี้”</p>');
  return x}}
// 4.99.142 PENUM MEP and BIM pick a company from the codes kept on this device: PM puts there the code of every company it
// keeps here, not only the one open, so each can be picked there
if(!DEMOPG)setTimeout(()=>{try{for(const sl of coSlots()){const c=coPeek(sl);if(c&&c.lic)licDevAdd(c.lic)}}catch(e){}},2500);
