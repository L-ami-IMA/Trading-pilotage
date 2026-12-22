/* traits de démo sur DAX H1 : une horizontale, un canal, une oblique (posés sur de vraies bougies) */
window.demoLines=async()=>{const B=CV.bars,n=B.length,at=new Date().toISOString();
 const seg=B.slice(n-60,n-8);const hi=seg.reduce((a,b)=>b.h>a.h?b:a),lo=seg.reduce((a,b)=>b.l<a.l?b:a);
 const o1=B.slice(n-60,n-34).reduce((a,b)=>b.l<a.l?b:a),o2=B.slice(n-26,n-4).reduce((a,b)=>b.l<a.l?b:a);
 cvDrSet([{id:'dh',type:'h',ut:'H3',a:{t:hi.t,p:hi.h},at},{id:'ds',type:'seg',ut:'H1',a:{t:o1.t,p:o1.l},b:{t:o2.t,p:o2.l},ext:1,at}]);cvDirty();cvDrChrome();};
;0
