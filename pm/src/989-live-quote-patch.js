/* ---------- 4.99.133 รับงานสด: a patch to one quotation's notes, nothing else ----------
   User (2026-12-04, QT-021 Rev.6 made in this PM: "ประกันผลงาน 10% และแบ่งงวด ตามนี้", then "ส่งเข้า PM ได้เลย"): the sender only had an
   older copy of the quote, so a whole-project send would have put old lines back. A send whose project data is {qpatch:1} changes
   no project; extra.qpatch = [{id?, no, terms:{find, lines[]} or [{find, lines[]}, …], set?:{…}}] finds the quote by id or number and replaces the first note line
   that matches find (a regular expression) with lines (or adds them at the end); set copies plain fields. The quote as it stood is
   kept as a Rev. first when it changed since its last Rev., as a whole live send does. */
function liveQPatch(L){if(!Array.isArray(L)||!L.length)return false;const Q=(CO()&&CO().quotes)||[];let did=0;
  for(const x of L){if(!x)continue;const q=Q.find(v=>x.id&&v.id===x.id)||Q.find(v=>x.no&&String(v.no||'').trim()===String(x.no).trim());if(!q)continue;
    if(typeof qrvSave==='function'&&(q.revs||[]).length)try{qrvSave(q,'live')}catch(err){}
    // terms: one {find, lines} or a list of them, done in order; lines [] with a find that matches deletes that note
    for(const op of [].concat(x.terms||[])){if(!op||!Array.isArray(op.lines))continue;const T=String(q.terms||'').split('\n'),lines=op.lines.map(String);let i=-1;
      try{const re=op.find?new RegExp(op.find):null;if(re)i=T.findIndex(t=>re.test(t))}catch(err){}
      if(i>=0)T.splice(i,1,...lines);else T.push(...lines);q.terms=T.join('\n')}
    if(x.set&&typeof x.set==='object')for(const [k,v] of Object.entries(x.set))if(!['id','no','pj','revs','status'].includes(k))q[k]=JSON.parse(JSON.stringify(v));
    did++}
  if(!did)return false;save(true);render();return true}
