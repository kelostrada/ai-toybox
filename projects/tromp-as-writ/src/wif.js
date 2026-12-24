/* The draft as a WIF file (Weaving Information File, version 1.1), which weaving software and computer-controlled looms read.
   Overshot is woven face up on a rising-shed loom by lifting the shafts that should NOT be covered by the dyed weft. */
function makeWIF(D,dyeName,dyeHex){ // dyeName goes in the notes
  const rgb=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)).join(','), P=D.warp.length, Q=D.weft.length, N=D.ends, M=D.rows*2, list=(n,f)=>Array.from({length:n},(_,i)=>`${i+1}=${f(i)}`).join('\n');
  const clean=s=>s.replace(/[\r\n]+/g,' ');
  const lift=[[1,3],[2,4],...[0,1,2,3].map(b=>[0,1,2,3].filter(s=>!inBlock(s,b)).map(s=>s+1))];   // treadles 1-2 tabby, 3-6 pattern
  const tread=k=>{ const row=k>>1; return k&1 ? ((row&1)? 1 : 2) : D.weft[row%Q].b+3; };
  const notes=[`Pattern weft dyed with ${dyeName}.`,`Warp: ${clean(D.text)||'(no letters)'}`,D.crossed?`Weft: ${clean(D.cross)}`:'Treadled as drawn in (tromp as writ).',`One repeat is ${P} ends by ${Q} pattern picks: the sentence out and back.`,`Longest float: ${D.float} ends.`,'Overshot. Every other pick is tabby in the same yarn as the warp; the pattern weft should be two to three times as heavy.','A common choice: 10/2 cotton for warp and tabby at 24 ends per inch, 5/2 or 3/2 cotton (or a soft wool) for the pattern weft. Weave a sample first.'];
  return `[WIF]
Version=1.1
Date=April 20, 1997
Developers=wif@mhsoft.com
Source Program=Tromp as writ
Source Version=1.0

[CONTENTS]
COLOR PALETTE=true
TEXT=true
WEAVING=true
WARP=true
WEFT=true
COLOR TABLE=true
THREADING=true
TIEUP=true
TREADLING=true
WARP COLORS=true
WEFT COLORS=true
NOTES=true

[TEXT]
Title=${clean(D.text)||'Tromp as writ'}

[NOTES]
${notes.map((t,i)=>`${i+1}=${t}`).join('\n')}

[COLOR PALETTE]
Form=RGB
Range=0,255
Entries=2

[COLOR TABLE]
1=236,228,208
2=${rgb(dyeHex)}

[WEAVING]
Shafts=4
Treadles=6
Rising Shed=true

[WARP]
Threads=${N}
Color=1
Units=inches
Spacing=0.0417
Thickness=0.0417

[WEFT]
Threads=${M}
Color=1
Units=inches
Spacing=0.0208
Thickness=0.0208

[TIEUP]
${lift.map((a,i)=>`${i+1}=${a.join(',')}`).join('\n')}

[THREADING]
${list(N,i=>D.warp[i%P].s+1)}

[TREADLING]
${list(M,tread)}

[WARP COLORS]
${list(N,()=>1)}

[WEFT COLORS]
${list(M,k=>k&1?1:2)}
`.replace(/\n/g,'\r\n'); }
