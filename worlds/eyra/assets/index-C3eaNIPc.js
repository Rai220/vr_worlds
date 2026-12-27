import{M as ie,V as J,B as be,a as ho,b as To,G as Bt,c as vt,d as le,T as us,Q as Ft,C as Dt,e as oe,F as ae,I as Qn,U as ki,S as Re,D as Se,A as Ct,f as hs,g as Co,h as qo,i as Je,j as mt,k as ps,l as po,R as mo,L as qt,m as to,n as Aa,P as wn,o as xa,H as Si,p as ms,q as xn,r as Ge,s as Qt,t as Ai,u as lo,W as Xo,v as Hn,w as Pi,x as Ti,y as Ci,z as Ze,E as bn,O as vs,J as Ot,K as Gt,N as ea,X as ba,Y as Mn,Z as qr,_ as Lr,$ as qi,a0 as Rr,a1 as gs,a2 as xs,a3 as bs,a4 as Pa,a5 as jr,a6 as $r,a7 as Dr,a8 as Vr,a9 as _r,aa as ya,ab as Li,ac as Ta,ad as Ca,ae as Ri,af as Ya,ag as Za,ah as Ir,ai as Er,aj as Fr,ak as ji,al as Ur,am as $i,an as Br,ao as Di,ap as Gr,aq as Or,ar as Wr,as as $s,at as Ds,au as Nr,av as Hr,aw as Xr,ax as Yr}from"./three-CuZC2CNN.js";(function(){const n=document.createElement("link").relList;if(n&&n.supports&&n.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))o(a);new MutationObserver(a=>{for(const s of a)if(s.type==="childList")for(const i of s.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&o(i)}).observe(document,{childList:!0,subtree:!0});function t(a){const s={};return a.integrity&&(s.integrity=a.integrity),a.referrerPolicy&&(s.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?s.credentials="include":a.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function o(a){if(a.ep)return;a.ep=!0;const s=t(a);fetch(a.href,s)}})();function Zr(e,n,t){const o=document.createElement("output");o.id="drawing-stats",o.setAttribute("aria-label","Статистика рендера"),o.hidden=t.get("stats")!=="1",document.body.append(o);const a=document.getElementById("stats-toggle"),s=()=>{a.textContent=o.hidden?"Показать статистику · F3":"Скрыть статистику · F3"};function i(){o.hidden=!o.hidden,s()}s(),a.addEventListener("click",()=>{i(),n.close()}),window.addEventListener("keydown",f=>{f.code!=="F3"||f.altKey||f.metaKey||f.ctrlKey||(f.preventDefault(),f.repeat||i())},!0);const{info:r}=e;r.autoReset=!1;let c=0,l=0;return f=>{if(!o.hidden){if((!l||f-l>1600||f<l)&&(l=f,c=0),f-l>=600){const h=r.render,v=e.domElement,p=1e3*c/(f-l);o.textContent=Math.round(p)+" FPS  ·  "+(1e3/p).toFixed(1)+` мс
`+v.width+" × "+v.height+"  ·  "+h.calls+` выз.
`+(h.triangles/1e6).toFixed(2)+" млн треуг. / кадр",l=f,c=0}c++}r.reset()}}const{clamp:Ao,smoothstep:sa}=ie,ta=Math.PI,ro=ta/180,ys=Math.asin(.9*695700/(.837*1495978707e-1)),Kr=1361*.7/.837**2;function Vi(e,n,t=ys){if(e>=n+t)return 1;if(e<=Math.abs(n-t))return n>=t?0:1-(n/t)**2;const o=Math.acos(Ao((e**2+t**2-n**2)/(2*e*t),-1,1)),a=Math.acos(Ao((e**2+n**2-t**2)/(2*e*n),-1,1)),s=t*t*(o-Math.sin(2*o)/2)+n*n*(a-Math.sin(2*a)/2);return Ao(1-s/(ta*t*t),0,1)}function Jr(e){const n=Ao(e/Math.sin(ys),-1,1);return(Math.acos(-n)+n*Math.sqrt(1-n*n))/ta}function _i(e){const n=Ao(e,0,1);return 1/(n+.50572*(6.07995+Math.asin(n)/ro)**-1.6364)}const $n=1024,Qr=Array.from({length:$n},(e,n)=>{const t=n*ta*(3-Math.sqrt(5));return[Math.cos(t),Math.sin(t)]});function el(e,n,t,o,a=0,s=0){const i=new J;let r=0;const c=Math.sin(n),l=1-Math.cos(n),f=new J(1,0,0);Math.abs(e.x)>.9&&f.set(0,0,1),f.cross(e).normalize();const h=new J().crossVectors(e,f),v=e.dot(t),p=s>0&&v<-.83,y=new J(0,s,0);for(let m=0;m<$n;m++){const[u,w]=Qr[m],P=1-l*(m+.5)/$n,C=Math.sqrt(1-P*P),b=P*e.x+C*(u*f.x+w*h.x),z=P*e.y+C*(u*f.y+w*h.y),M=P*e.z+C*(u*f.z+w*h.z),k=P-Math.sqrt(Math.max(0,c*c-C*C)),g=b*t.x+z*t.y+M*t.z;let A=(k*g-v)/c;if(A<=0||(r++,z<=0||!o))continue;if(p){const T=Math.hypot(k*b,k*z+y.y,k*M),q=-(k*g+y.y*t.y)/T;q>.97&&(A*=Vi(Math.acos(Ao(q,-1,1)),Math.asin(s/T)))}const S=A*(a?Math.exp(-_i(z)*a):1);i.x+=b*S,i.y+=z*S,i.z+=M*S}i.multiplyScalar(2*l*o/$n);const d=i.length(),x=i.y;return{normal:d,horizontal:x,direction:d?i.normalize():e.clone(),lit:r/$n}}function tl(e,n,t){const{sun:o,planet:a,radius:s,rain:i,mist:r,cloud:c}=e,l=Math.asin(Ao(o.y,-1,1)),f=_i(o.y),h=Math.acos(Ao(o.dot(a),-1,1)),v=Vi(h,s),p=.105+.033*c+.48*i+.25*r,y=Math.exp(-p*f),d=n.sunlight*Kr,x=Jr(o.y)*v*y,m=t.Rp/Math.sin(s),u=el(a,s,o,n.albedo,p,t.R/m),P=sa(l,-13*ro,2*ro)*(.24+.76*sa(l,-2*ro,14*ro))*(.07+.93*v),C=sa(l,-13*ro,-1*ro)*(1-sa(l,1*ro,18*ro))*v;return{flux:d,altitude:l,airMass:f,visibleStar:v,direct:x,day:P,dusk:C,starIrradiance:d*x*Math.max(0,o.y),planetIrradiance:d*u.horizontal,planetLight:u.normal,reflectedDir:u.direction,illuminated:u.lit,phaseAngle:ta-h,moonRatio:t.R/m}}const ce=Math.PI/180,co=Math.PI*2,ol=66743e-15,Vs=4*Math.PI*ol/3,Ke=new J(Math.sin(17*ce),0,-Math.cos(17*ce)),Pt=new J(-Ke.z,0,Ke.x),Ii=new J(0,1,0),ws=22.44*ce;function Ei(e,n){const t=e+ws,o=n*ce;return Ke.clone().multiplyScalar(Math.cos(t)*Math.cos(o)).addScaledVector(Ii,Math.sin(t)*Math.cos(o)).addScaledVector(Pt,Math.sin(o))}const wo=e=>ie.euclideanModulo(e,co),fe=ie.clamp,oa={moonRadius:5400,moonDensity:4.8,planetRadius:71e3,planetDensity:4.85,roche:1,spin:0,power:1,rate:36,sunlight:1,albedo:.58,declination:-50,weather:"auto",tilt:1,seed:4172};function Fi(e){const n=e.moonRadius*1e3,t=e.planetRadius*1e3,o=Vs*e.planetDensity*1e3*t**3,a=Vs*e.moonDensity*1e3*n,s=2.44*t*Math.cbrt(e.planetDensity/e.moonDensity),i=e.roche*s,r=Math.sqrt((o+a*n*n)/i**3),c=Math.sqrt(e.spin*.01*a/n);return{R:n,Rp:t,mu:o,g:a,a:i,n:r,w:c,roche:s}}function Ui(e,n){const t=e.a*Math.cos(n),o=e.a*Math.sin(n),a=Math.hypot(t,o-e.R),s=e.mu/a**3,i=e.mu/e.a**3;return{horizontal:t*(s-i),radial:(o-e.R)*s-o*i,d:a}}function Ka(e,n,t=1){const{horizontal:o,radial:a,d:s}=Ui(e,n),i=e.g-e.w**2*e.R-t*a,r=t*o,c=Ke.clone().multiplyScalar(r);return c.y=-i,{planet:Ke.clone().multiplyScalar(e.a*Math.cos(n)).addScaledVector(Ii,e.a*Math.sin(n)-e.R).normalize(),radius:Math.asin(e.Rp/s),accel:c,down:c.clone().normalize(),weight:c.length(),angle:Math.atan2(r,i),slope:r/i}}function Bi(e,n=1){let t=1/0,o=-1/0,a=0,s=0;for(let i=0;i<=1440;i++){const r=-Math.PI/2+i*Math.PI/1440,{horizontal:c,radial:l}=Ui(e,r),f=Math.hypot(n*c,e.g-e.w**2*e.R-n*l);f>o&&(o=f,a=r),f<t&&(t=f,s=r)}return{min:t,max:o,heavy:a,light:s}}function nl(){let e=0,n=60;for(let t=0;t<25;t++){const o=(e+n)/2,{min:a,max:s}=Bi(Fi({...oa,spin:o}));s/a<1.5?e=o:n=o}return(e+n)/2}oa.spin=nl();function Ms(){return{phase:22*ce,stellar:135*ce,elapsed:0}}function zs(e,n,t){e.phase=wo(e.phase+(n.w-n.n)*t),e.stellar=wo(e.stellar+n.w*t),e.elapsed+=t}const Gi=34*ce,al=54*ce,sl=21800;function il(e,n,t){const o=t.elapsed/3600,a=fe(e.power,0,1),s=Math.cos(2*(t.phase-Math.PI/2-Gi)),i=.05*Math.sin(o*1.31),r=fe(.5+.5*a*s-.24*(1-a)+i*(1-Math.abs(s)),0,1),c=ie.euclideanModulo(t.phase-al+Math.PI/2,Math.PI)-Math.PI/2,l=c/(23*ce),f=a*Math.exp(-((c/(5.5*ce))**2)),h=a*fe(n.slope,-.3,.3)*13;return{front:r,bore:l,gust:f,breeze:h,pressure:sl*n.weight/100,scaleHeight:287*287/n.weight}}function Ja(e,n,t){const o=Ka(n,t.phase,e.power),a=Ei(t.stellar,e.declination),s=t.elapsed/3600,i=il(e,o,t),{front:r}=i,c=e.weather==="rain"?1:e.weather==="auto"?ie.smoothstep(r,.8,.99):0,l={auto:.19+.76*r,clear:.06,mist:.75,rain:1}[e.weather],f=e.weather==="mist"?1:c*.25,h=(1.7+c*7+l*2)*(.92+.15*Math.sin(s*11)),v=new J(.89*h,0,.45*h).addScaledVector(Ke,i.breeze*.55-i.gust*7),p=v.length(),d=278.3*(.7*e.sunlight*(1-.27)/.837**2)**.25-273.15+32+9*Math.sin(t.stellar-.1)-c*5,x={...o,...i,windVector:v,rising:Math.cos(t.stellar+ws)>=0,sun:a,wind:p,rain:c,mist:f,cloud:l,temp:d,axis:Pt,albedo:e.albedo,sunlight:e.sunlight};return Object.assign(x,tl(x,e,n))}function ks(e,n=!1){const t=e[0].index!==null,o=new Set(Object.keys(e[0].attributes)),a=new Set(Object.keys(e[0].morphAttributes)),s={},i={},r=e[0].morphTargetsRelative,c=new be;let l=0;for(let f=0;f<e.length;++f){const h=e[f];let v=0;if(t!==(h.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const p in h.attributes){if(!o.has(p))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+'. All geometries must have compatible attributes; make sure "'+p+'" attribute exists among all geometries, or in none of them.'),null;s[p]===void 0&&(s[p]=[]),s[p].push(h.attributes[p]),v++}if(v!==o.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+". Make sure all geometries have the same number of attributes."),null;if(r!==h.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const p in h.morphAttributes){if(!a.has(p))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+".  .morphAttributes must be consistent throughout all geometries."),null;i[p]===void 0&&(i[p]=[]),i[p].push(h.morphAttributes[p])}if(n){let p;if(t)p=h.index.count;else if(h.attributes.position!==void 0)p=h.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+". The geometry must have either an index or a position attribute"),null;c.addGroup(l,p,f),l+=p}}if(t){let f=0;const h=[];for(let v=0;v<e.length;++v){const p=e[v].index;for(let y=0;y<p.count;++y)h.push(p.getX(y)+f);f+=e[v].attributes.position.count}c.setIndex(h)}for(const f in s){const h=_s(s[f]);if(!h)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+f+" attribute."),null;c.setAttribute(f,h)}for(const f in i){const h=i[f][0].length;if(h===0)break;c.morphAttributes=c.morphAttributes||{},c.morphAttributes[f]=[];for(let v=0;v<h;++v){const p=[];for(let d=0;d<i[f].length;++d)p.push(i[f][d][v]);const y=_s(p);if(!y)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+f+" morphAttribute."),null;c.morphAttributes[f].push(y)}}return c}function _s(e){let n,t,o,a=-1,s=0;for(let l=0;l<e.length;++l){const f=e[l];if(n===void 0&&(n=f.array.constructor),n!==f.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=f.itemSize),t!==f.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(o===void 0&&(o=f.normalized),o!==f.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(a===-1&&(a=f.gpuType),a!==f.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;s+=f.count*t}const i=new n(s),r=new ho(i,t,o);let c=0;for(let l=0;l<e.length;++l){const f=e[l];if(f.isInterleavedBufferAttribute){const h=c/t;for(let v=0,p=f.count;v<p;v++)for(let y=0;y<t;y++){const d=f.getComponent(v,y);r.setComponent(v+h,y,d)}}else i.set(f.array,c);c+=f.count*t}return a!==void 0&&(r.gpuType=a),r}const Dn=(...e)=>new J(...e),Oi=Math.PI,wa=Oi*2,hn=13752537,pa=16118499,Wo=5665674,No=2371650,Qa=1055013,es=12411699,ma=14979650,rl=1846881,Un=7927807,ts=16759906,ll=new To,cl=Dn(0,1,0),Is=new Ft;function Wi(e){const n=[];function t(c,l,f,h,v=0){h&&c.applyQuaternion(h),c.translate(...l),c.index||c.setIndex(Array.from({length:c.attributes.position.count},(x,m)=>m));const p=new oe(f),y=[],d=[];for(let x=0;x<c.attributes.position.count;x++)y.push(p.r,p.g,p.b),d.push(v);c.setAttribute("color",new ae(y,3)),c.setAttribute("shine",new ae(d,1)),n.push(c)}function o(c,l,f,h,v,p,y,d=0,x=0){t(ll.clone().scale(h,v,p),[c,l,f],y,Is.setFromAxisAngle(Dn(0,0,1),d),x)}function a(c,l,f,h,v=l,p=0,y=0){t(new Dt(v,l,f,32).rotateX(Oi/2),[p,y,c],h)}function s(c,l,f,h){const v=Dn(...l).sub(Dn(...c)),p=Dn(...c).addScaledVector(v,.5);t(new Dt(f,f,v.length(),6),p.toArray(),h,Is.setFromUnitVectors(cl,v.normalize()))}function i(c,l,f,h,v=0){t(new us(l,f,7,96),[0,0,c],h,null,v)}function r(){const c=ks(n);for(const h of n)h.dispose();const l=new vt({vertexColors:!0,roughness:.38,metalness:.36});l.onBeforeCompile=h=>{h.vertexShader=`attribute float shine;varying float lamp;varying vec3 p;
`+h.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
p=position;lamp=shine;`),h.fragmentShader=`varying float lamp;varying vec3 p;
`+h.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
          vec3 line=abs(fract(p*vec3(.82,.94,.61))-.5);
          float seam=smoothstep(.465,.49,max(max(line.x,line.y),line.z));
          diffuseColor.rgb*=1.-.26*seam;
        `).replace("#include <opaque_fragment>",`
          float fres=pow(max(0.,1.-dot(normal,normalize(vViewPosition))),4.);
          outgoingLight+=diffuseColor.rgb*lamp+vec3(.11,.23,.42)*fres;
          #include <opaque_fragment>`)};const f=new le(c,l);f.castShadow=f.receiveShadow=!0,e.add(f)}return{brick:o,barrel:a,tube:s,hoop:i,finish:r}}function Es(e,n,t){const o=new Bt;o.position.z=t>0?8:-12,e.add(o);const{hoop:a,barrel:s,brick:i,tube:r,finish:c}=Wi(o);for(const l of[-1,1])a(l*1.92,n,1.13,Wo),a(l*2.92,n,.34,pa),a(l*3.18,n-.46,.12,t>0?Un:ts,2.9),a(l*2.5,n-3.27,.64,No);a(0,n-3.18,1.19,Qa),s(0,6.8,5,Wo),s(0,7.08,1,pa);for(let l=0;l<48;l++){const f=l*wa/48,h=Math.cos(f),v=Math.sin(f),p=(d,x,m,u,w,P,C=0)=>i(h*d,v*d,x,m,u,w,P,f,C),y=n*wa/48;p(n,0,4.2,y*.934,4.8,l%6?pa:es),p(n,2.46,1.53,y*.97,.12,Qa),p(n+2.11,0,.27,y*.63,3.19,l%2?Wo:hn),p(n+2.33,1,.27,y*.7,.22,No),p(n-2.28,0,.64,.39,5.1,hn);for(const d of[-1,1])p(n,d*2.62,.59,y*.69,.22,(l+3)%5?ts:Un,1.36+.75*Math.cos(f*9)),l%6===0&&(r([h*5,v*5,d*2],[h*(n-3),v*(n-3),d*1.5],.68,hn),r([h*6,v*6,d*1.8],[Math.cos(f+.19*d)*(n-4),Math.sin(f+.19*d)*(n-4),-d*1.5],.2,ma));l%6===0&&(p(n*.59,0,n*.77,.62,1.74,No),p(n*.67,0,n*.27,1.62,2.7,Wo),p(n*.68,1.46,n*.21,.22,.21,Un,1.53),p(n+2.56,0,.73,1.46,3.64,No))}return c(),o}function fl(e){const n=new Bt;e.add(n);const t=Es(n,41,1),o=Es(n,30,-1),{brick:a,barrel:s,tube:i,hoop:r,finish:c}=Wi(n);s(0,4.76,53,hn),s(24,6,7,Wo,4.42),s(30,3.81,6,No,3.15),s(-30,4.09,14,Qa);for(let l=-6;l<=6;l++){const f=l*3.9;s(f,5.05,1.16,l%4===0?ma:No),l%2===0&&r(f+.35,5,.11,Un,1.52)}for(let l=0;l<10;l++){const f=Math.cos(l*wa/10),h=Math.sin(l*wa/10);s(19,1.11,7,pa,.86,6*f,6*h),s(20,1.19,1.6,es,1.19,6*f,6*h),l%2||i([f*5,h*5,23],[f*4,h*4,38+l*.27],.107,hn)}r(32.9,2.91,.26,ts,3);for(const l of[-1,1]){for(const f of[-1.6,1.6])i([0,0,-27+f],[l*67,0,-27+f],.29,hn);for(let f=0;f<22;f++)i([l*3*f,0,-27+(f%2?1.6:-1.6)],[l*3*(f+1),0,-27-(f%2?1.6:-1.6)],.176,ma);for(let f=0;f<3;f++){const h=l*(32+f*14);for(const v of[-1,1]){a(h,v*13,-27,12.55,23.8,.52,No),a(h,v*13,-26.67,12,23.25,.23,rl);for(let p=-3;p<=3;p++)a(h+p*1.95,v*13,-26.47,.14,23.11,.14,Wo);for(let p=0;p<12;p++)a(h,v*(2+p*2),-26.43,12.5,.122,.18,p%4?Wo:es);for(const p of[-1,1])a(h+6.2*p*l,v*13,-26.37,.33,23.8,.37,ma)}}a(l*68,0,-27,1.4,.94,1.24,Un,0,3.51)}return c(),(l,f)=>{n.position.copy(f),n.rotation.set(.19+.08*Math.sin(l*.11),.18+.23*Math.cos(l*.061),-.32+l*.008,"YXZ"),t.rotation.z=l*.095,o.rotation.z=-l*.143}}const dl=`
  attribute vec4 startAge;   // radiant and current normalised flight time
  attribute vec4 travel;     // angular drift and downward acceleration
  attribute vec4 split;      // velocity divergence and time of breakup
  attribute vec4 size;       // half-angle, wake duration, brightness, hue
  varying vec4 trail;
  varying vec3 state;
  void main(){
    // Longitudinal samples concentrate at the leading edge of the bolide.
    float u=position.x,age=startAge.w;
    float ageAtPoint=age-u*size.y;
    float since=max(0.,ageAtPoint-split.w);
    vec3 accel=vec3(.044,-travel.w,-.019);
    vec3 pos=startAge.xyz+ageAtPoint*(travel.xyz+accel*ageAtPoint)+split.xyz*since;
    vec3 tang=travel.xyz+2.*ageAtPoint*accel+step(split.w,ageAtPoint)*split.xyz;
    vec3 side=normalize(cross(pos,tang));
    vec3 dir=normalize(pos);
    float width=size.x;
    float tail=clamp(1.-u,0.,1.);
    vec3 projected=dir+side*position.y*width;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*projected,1.);
    gl_Position=clip.xyww;
    float ignition=smoothstep(split.w,split.w+.062,ageAtPoint);
    float fade=ignition*(1.-smoothstep(.92,1.15,ageAtPoint))*smoothstep(.01,.18,dir.y);
    float speed=length(cross(tang,dir))/length(pos);
    trail=vec4(position.y,u*size.y*speed/width,tail,fade);
    state=vec3(size.z,size.w,ageAtPoint*379.+travel.x*46.);
  }`,ul=`
  varying vec4 trail;
  varying vec3 state;
  uniform float gain;
  void main(){
    vec2 p=trail.xy;
    float noise=sin(state.z)+.48*sin(state.z*.41+state.y)+.2*sin(state.z*1.93);
    p.x+=.032*(1.-trail.z)*noise;
    float falloff=trail.z;
    float w=max(.052,.46*fwidth(p.x));
    float core=exp(-dot(p,p)*51.);
    float corona=exp(-dot(p,p)*6.1);
    float width=mix(w,.087+w,falloff);
    float edge=p.x/width;
    float ribbon=exp(-edge*edge)*(.103/width);
    float wake=exp(-p.x*p.x*6.)*.15;
    wake*=1.+.19*noise;
    float sheath=exp(-(abs(p.x)-.18)*(abs(p.x)-.18)*162.);
    vec3 hot=mix(vec3(1.,.53,.15),vec3(.27,.90,1.),state.y);
    vec3 trailLight=mix(hot*vec3(.54,.28,.48),hot,falloff);
    vec3 glow=(vec3(1.,.96,.824)*core*4.+hot*corona*.54);
    glow+=trailLight*(ribbon+wake+.15*sheath)*falloff*falloff*smoothstep(-.18,.01,p.y);
    // Add in scene-linear HDR; direct WebGL output uses the same colour path.
    gl_FragColor=vec4(glow*state.x*gain*trail.w,1.);
    #include <colorspace_fragment>
  }`;function hl(e,n,t){const o=n?8:13,a=n?9:29,s=new Qn,i=[],r=[],c=[-.38,-.18,-.074,-.026,0,.021,.05,.1,.17,.25,.34,.44,.55,.67,.8,.91,1];for(const[S,T]of c.entries())if(i.push(T,-1,0,T,1,0),S){const q=2*S;r.push(q-2,q-1,q,q-1,q,q+1)}s.index=new ki(r,1),s.setAttribute("position",new ae(i,3));const l=S=>{const T=new Co(new Float32Array(4*o*a),4);return s.setAttribute(S,T),T.setUsage(qo)},f=l("startAge"),h=l("travel"),v=l("split"),p=l("size"),y={value:0},d=new Re({vertexShader:dl,fragmentShader:ul,uniforms:{gain:y},blending:Ct,side:Se,depthWrite:!1,transparent:!0,toneMapped:!1});d.forceSinglePass=!0;const x=new le(s,d);x.frustumCulled=!1,x.renderOrder=-8,x.visible=!1,e.add(x);let m=1783;const u=()=>(m=Math.imul(m,1664525)+1013904223>>>0)/4294967296,w=new J,P=new J,C=new J,b=new J,z=new hs,M=new J(0,1,0),k=new J,g=Array.from({length:o},(S,T)=>({id:T,period:1.29+.55*u(),offset:(.6180339*T+.38)%1,cycle:-1/0,start:new J,speed:new J,pieces:[]}));function A(S,T,q,_,I){S.cycle=T;const{id:$,start:L,speed:D}=S;m=($+133)*99317+T*3269;let F=1/0;const V=($%4===0?1.6:1)*(u()-.5),R=.59+u()*.32;for(let G=0;G<39;G++){const O=G*.1611+u()*.041,N=I*(.557+.158*u());b.copy(q).addScaledVector(P,Math.cos(O)*N).addScaledVector(C,Math.sin(O)*N);const X=b.length();b.multiplyScalar(1/X);const K=q.dot(b);if(K>Math.cos(_)&&X>K)continue;const Z=b.y,H=Math.atan2(b.x,-b.z),Q=Math.abs(Math.sin(H-.36)-V)*.58+Math.abs(Z-R)+u()*.21;Q<F&&(F=Q,L.copy(b))}if(L.y<.31||F===1/0){const G=u()*6.283;L.set(Math.sin(G),.64+u()*.7,Math.cos(G)).normalize()}const U=new J().crossVectors(M,L).normalize(),j=new J().crossVectors(U,L).normalize();D.copy(U).multiplyScalar(.35+.43*u()).addScaledVector(j,.038+.21*u()),S.fall=.29+.32*u(),S.hue=u()>.63?1:u()*.22,S.power=$%4===0?1.45:.34+u()*.48;const E=.21+u()*.36,B=.0125+.012*S.power;S.pieces.length=0,S.pieces.push([0,0,0,0,B,.49,S.power,S.hue]);for(let G=1;G<a;G++){const O=G<=3?.65:.24,N=U.clone().multiplyScalar(-u()*.27).addScaledVector(j,(u()-.44)*.29),X=G<=3?E:E+u()*.49;if(G>=7){N.addScaledVector(U,-.24*u()),S.pieces.push([N.x,N.y,N.z,X,.0048+u()*.003,.011+u()*.026,S.power*(.18+.31*u()),u()*.29]);continue}S.pieces.push([N.x,N.y,N.z,X,B*(.12+.36*O),(.05+u()*.27)*O,S.power*(.25+u()*.56)*O,S.hue*.79+u()*.21])}}return function(T,q,_,I,$,L,D,F,V){if(x.visible=!_&&q>.001,!x.visible)return;y.value=q*(1-.78*F)*(t?.34:1)*(1.58+V*1.4),z.copy(D).transpose(),w.set(.193565,.945448,.262883).applyMatrix3(z).normalize(),P.crossVectors(w,I),P.lengthSq()<1e-5&&P.crossVectors(w,M),P.normalize(),C.crossVectors(w,P);const R=k.copy(I).addScaledVector(M,L).length();let U=0;for(const j of g){const E=T*(t?.34:1)/j.period+j.offset*1.48,B=Math.floor(E/1.48),G=E-1.48*B;j.cycle!==B&&A(j,B,I,$,R);const{start:O,speed:N}=j;for(const X of j.pieces)G<X[3]||G>1.15+X[5]||(f.setXYZW(U,O.x,O.y,O.z,G),h.setXYZW(U,N.x,N.y,N.z,j.fall),v.setXYZW(U,X[0],X[1],X[2],X[3]),p.setXYZW(U,X[4],X[5],X[6],X[7]),U++)}s.instanceCount=U,f.needsUpdate=h.needsUpdate=v.needsUpdate=p.needsUpdate=!0}}function Ss(e,n,t,o=!1){const a=new po(t,e,n);return o&&(a.wrapS=a.wrapT=mo),a.generateMipmaps=!0,a.magFilter=qt,a.minFilter=to,a.needsUpdate=!0,a}function pl(e){const t=new Uint8ClampedArray(1048576),o=new Float32Array(512*512);for(let a=0;a<4;a++){o.fill(.5);let s=.3;for(let i=[8,16,8,4][a];i<=512/2;i*=2){const r=Float32Array.from({length:i*i},()=>2*e()-1),c=i-1;for(let l=0;l<512;l++){const f=l*i/512,h=Math.floor(f),v=f-h,p=v*v*(3-2*v),y=h*i,d=(h+1&c)*i;for(let x=0;x<512;x++){const m=x*i/512,u=Math.floor(m),w=m-u,P=w*w*(3-2*w),C=u+1&c,b=r[y+u]*(1-P)+r[y+C]*P,z=r[d+u]*(1-P)+r[d+C]*P,M=b*(1-p)+z*p;o[l*512+x]+=s*(a===2?Math.abs(M)*1.8-.72:M)}}s*=a===2?.59:.53}for(let i=0;i<o.length;i++)t[4*i+a]=o[i]*255}return Ss(512,512,new Uint8Array(t.buffer),!0)}function ml(e){const n=[[0,4602200],[.09,9729163],[.13,13800577],[.17,9718848],[.19,16759928],[.205,11228224],[.224,15701845],[.25,16766862],[.258,10047559],[.279,7618378],[.293,13723462],[.315,16762502],[.343,16771003],[.36,14588280],[.37,7619156],[.38,12676686],[.418,16755553],[.428,11095607],[.45,15964507],[.47,16499850],[.49,16772548],[.504,16768933],[.525,15114338],[.546,11027241],[.57,13394755],[.593,16099424],[.601,8470602],[.61,15499332],[.625,16766369],[.66,16772034],[.68,13212033],[.697,15780255],[.713,7615289],[.724,13525824],[.749,16357196],[.77,16692845],[.784,9193790],[.797,6567238],[.81,13530723],[.827,16490850],[.85,16766360],[.862,16638391],[.883,11172212],[.897,6964308],[.906,15110258],[.919,16436120],[.946,10377553],[.97,12814985],[1,6574711]],t=4096,o=new Uint8ClampedArray(4*t);let a=0;for(let s=0;s<t;s++){const i=s/(t-1);i>n[a+1][0]&&a++;const[r,c]=n[a],[l,f]=n[a+1],h=(i-r)/(l-r),v=.052*Math.sin(s*.237+Math.sin(s*.066)*2)+.04*Math.sin(s*.78)+.028*(e()-.5);for(let p=0;p<3;p++){const y=8*(2-p);o[s*4+p]=((c>>y&255)*(1-h)+(f>>y&255)*h)*(1+v)}o[s*4+3]=255}return Ss(t,1,new Uint8Array(o.buffer))}function vl(e){const t=new Uint8ClampedArray(16384),o=[[.006,.063,.1],[.069,.081,.26],[.09,.132,.22],[.151,.163,.54],[.181,.272,.38],[.277,.288,.77],[.293,.31,.42],[.321,.512,.85],[.522,.583,.72],[.589,.606,.91],[.615,.623,.65],[.677,.733,.48],[.736,.788,.59],[.798,.856,.44],[.864,.87,.61],[.895,.92,.15],[.945,.956,.53],[.96,.99,.075]];for(let a=0;a<4096;a++){const s=a/4095,i=o.find(([y,d])=>y<s&&s<d),[r,c,l]=i??[0,1,0],f=(s-r)/(c-r),h=.8+.1*Math.sin(a*.078)+.16*Math.sin(a*.027+2*Math.sin(a*.008))+.18*Math.sin(4200*(s-r)*(s-r))+.14*Math.sin(a*.4)+.42*(e()-.5),v=l*h+.31*l*Math.pow(1-f,6),p=ie.smoothstep(s,.36,.85);t[4*a]=235-p*40,t[4*a+1]=185+p*34+v*31,t[4*a+2]=143+p*107+v*43,t[4*a+3]=255*v}return Ss(4096,1,new Uint8Array(t.buffer))}const gl=`
  varying vec3 sight;
  void main() {
    sight = position;
    // Rotation only: the observer never approaches the sky. At z = w the
    // depth buffer can reject sky fragments hidden by solid ground.
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = clip.xyww;
  }
`,xl=`
  varying vec3 sight;
  uniform vec3 planet, sun, haze;
  uniform bool vacuum;
  uniform float surge, pulse;
  uniform mat3 inertial;
  uniform float rad, day, rain, mist, cloud, clock, drift;
  uniform sampler2D gas, noiseTile, ringMap;
  uniform float dusk, morning, starlight, visibleStar, planetGlow, albedo, starSize, moonRatio;
  const vec3 spin = vec3(0.193565, 0.945448, 0.262883);
  uniform vec3 meteorA, meteorB;
  uniform float meteor, flash;
  // Inside the Roche limit loose debris never gathers into a moon. The ring is
  // in the equatorial plane of the giant; distances are in orbital radii.
  const float ringIn = .505, ringOut = .765;
  const float tau = 6.28318530718;
  vec4 field(vec2 uv) { return texture2D(noiseTile, uv) - 0.5; }

  float stars(vec2 p) {
    vec2 id = floor(p);
    vec3 hash = fract(vec3(id.xyx) * vec3(.1031, .1137, .0973));
    hash += dot(hash, hash.yzx + 33.33);
    hash = fract((hash.xxy + hash.yzz) * hash.zyx);
    vec2 uv = fract(p) - 0.2 - 0.6 * hash.xy;
    float size = 0.013 + max(fwidth(p).x, fwidth(p).y) * .34;
    return exp(-dot(uv, uv)/(size*size)) * pow(hash.z, 10.);
  }

  // A few nearby suns stand out above the unresolved star clouds. A subpixel
  // star retains a small PSF instead of appearing and disappearing with motion.
  vec3 beacons(vec2 p){
    vec2 cell=floor(p);
    vec3 h=fract(cell.xyx*vec3(.16,.127,.1031));
    h+=dot(h,h.zyx+43.77);
    h=fract((h.xxy+h.yzz)*h.zyx);
    vec2 uv=fract(p)-.23-.54*h.xy;
    float r=length(uv);
    float w=.013+.29*length(fwidth(p));
    float power=pow(h.z,14.);
    vec3 colour=mix(vec3(.62,.81,1.),vec3(1.,.78,.57),smoothstep(.25,.89,h.x));
    float glare=exp(-r*29.)*.44+.115*exp(-r*11.);
    return colour*power*(1.51*exp(-r*r/(w*w))+glare*power);
  }

  vec3 galaxy(vec3 f){
    // Great circle across the inertial sky. Broad emissions surround a
    // mottled dark lane through the most densely populated fields.
    vec3 pole=normalize(vec3(.58,.57,-.59));
    float b=dot(f,pole);
    vec2 uv=vec2(dot(f,vec3(.41,.72,.59)),dot(f,vec3(-.44,.51,-.72)));
    vec4 dust=field(uv*.78);
    vec4 nebula=field(uv*2.5+dust.rg*.20);
    vec4 filaments=field(uv*8.+nebula.ar*.17);
    float belt=b+.14*dust.r+.065*nebula.a+.019*filaments.b;
    float hazeBand=exp(-9.*b*b);
    float starsBand=exp(-28.*belt*belt)*max(.0,.61+dust.a+nebula.g+filaments.b*.34);
    float lane=1.-exp(-330.*belt*belt)*(.61+.45*nebula.r);
    float light=starsBand*lane;
    vec3 colour=mix(vec3(.102,.195,.32),vec3(.35,.174,.21),smoothstep(-.41,.37,dust.g+nebula.b));
    vec3 gasLight=colour*light+vec3(.09,.065,.165)*hazeBand*(.55+.77*dust.r);
    vec3 w=f*f;w*=w;w/=dot(w,vec3(1.));
    float star=stars(f.yz*146.)*w.x+stars(f.xz*181.)*w.y+stars(f.xy*117.)*w.z;
    vec3 giants=beacons(f.yz*23.)*w.x+beacons(f.xz*27.)*w.y+beacons(f.xy*24.)*w.z;
    vec3 fine=vec3(.81,.94,1.)*(star*(1.24+1.2*light)+stars(uv*317.)*(.15+.8*light));
    return gasLight+giants+fine;
  }

  // Two sheets of atmospheric emission in the moon's frame. Angular
  // coordinates avoid a seam along the horizon and keep stereo consistent.
  vec3 aurora(vec3 d){
    if(d.y<0.04 || d.y>.95)return vec3(0.);
    vec2 az=d.xz/max(.25,length(d.xz));
    float t=clock*.018;
    vec2 p=az*.36+vec2(t*.12,-t*.06);
    vec4 arc=field(p);
    vec4 folds=field(p*2.1+arc.ra*.13+vec2(.26,-t*.15));
    float h=d.y+.055*az.x-.04*az.y;
    float base=.385+.36*arc.a+.105*folds.r+.126*az.y*az.x;
    vec2 u=az+vec2(.036,-.03)*h+.042*arc.rg+.014*folds.ga;
    vec4 rays=field(u*3.2+vec2(.21,-.34)*t);
    vec4 fine=field(u*9.3+vec2(.16,.07)*t);
    float ribbons=clamp(.61+1.5*rays.b+.96*fine.g+.41*folds.b,.14,1.2);
    vec2 y=vec2(h-base,h-base-.135-.26*folds.a);
    vec2 intensity=smoothstep(vec2(-.026),vec2(.047),y)*exp(-max(y,vec2(0.))*vec2(8.2,8.8));
    float veil=dot(intensity,vec2(1.,.53));
    vec3 aqua=vec3(.071,.83,.58),blue=vec3(.165,.39,.806),amethyst=vec3(.46,.11,.45);
    vec3 ribbon=mix(aqua,blue,smoothstep(.06,.29,y.x+.08*folds.r));
    ribbon=mix(ribbon,amethyst,smoothstep(.12,.31,y.x));
    float activity=smoothstep(-.57,.49,.24-az.y*.61-.3*az.x+.85*arc.r);
    vec3 tail=vec3(.084,.098,.24)*exp(-20.*(h-base-.18)*(h-base-.18));
    return (tail+veil*ribbon*(.33+.68*ribbons))*activity*(1.-smoothstep(.76,.94,d.y))*smoothstep(.04,.19,d.y);
  }

  // Each anticyclone advects the same belts as its surroundings. Their
  // cream eyewalls are high condensate, opening into red, sunken cores.
  vec2 vortex(vec2 p,vec2 centre,vec2 radius,float angle,inout vec2 cloudEye){
    vec2 q=p-centre;
    q.x-=floor(q.x+.5);
    q/=radius;
    float d=dot(q,q);
    float a=angle*exp(-d);
    vec2 bent=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
    cloudEye=max(cloudEye,vec2(exp(-d*13.),exp(-45.*(d-.25)*(d-.25))));
    return p+radius*(bent-q);
  }

  // Unwrap the longitude derivative at the date line. Use gradients of the
  // actual turbulent coordinates so that long, sheared filaments anti-alias.
  vec4 flow(vec2 uv,vec2 repeatAt){
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    return textureGrad(noiseTile,uv*repeatAt,dx*repeatAt,dy*repeatAt)-.5;
  }

  // Sample the visible half of a thin luminous shell along the eye ray.
  // Auroral arches follow magnetic, not geographic, latitudes. The dipole
  // axis corotates with the gas and is tilted relative to Oron's spin.
  vec3 polarEmission(vec3 d,vec3 centre,vec3 lightDir){
    float facing=dot(d,centre);
    if(facing<=0.)return vec3(0.);
    vec3 b=(facing*d-centre)/sin(rad);
    float b2=dot(b,b);
    if(b2>1.065)return vec3(0.);
    float spinAngle=clock*.00058*tau;
    vec3 x=normalize(cross(vec3(.27,.41,-.87),spin));
    vec3 z=cross(x,spin);
    vec3 pole=normalize(spin+.108*(x*cos(spinAngle)+z*sin(spinAngle)));
    vec3 base=b-d*sqrt(max(0.,1.-b2));
    if(abs(dot(base,pole))<.777||dot(base,lightDir)>.28)return vec3(0.);
    vec3 col=vec3(0.);
    // Higher filaments map to slightly lower latitudes along the dipole.
    for(int i=0;i<POLAR_STEPS;i++){
      float h=(float(i)+.5)/float(POLAR_STEPS);
      float r=1.002+h*.026;
      float t2=r*r-b2;
      if(t2<=.0)continue;
      vec3 point=(b-d*sqrt(t2))/r;
      float lat=abs(dot(point,pole));
      vec2 u=vec2(dot(point,x),dot(point,z));
      vec2 rim=normalize(u+vec2(1.e-6));
      vec4 folds=textureLod(noiseTile,rim*.51+vec2(.008,.003)*clock,1.)-.5;
      vec4 flux=textureLod(noiseTile,rim*3.08+folds.rg*.23-vec2(.023,.011)*clock,1.)-.5;
      float L=lat-.938-.014*folds.r-.009*folds.g-.0026*flux.a-.009*h;
      float core=exp(-abs(L)*324.)+.52*exp(-abs(L-.013-.018*folds.a)*399.);
      float halo=exp(-abs(L)*48.);
      float intensity=(.79+1.31*flux.g+.78*folds.a)*core+.19*halo;
      vec3 tint=mix(vec3(.095,.98,.86),vec3(.55,.154,.98),smoothstep(.11,.79,h));
      float energy=1.-smoothstep(-.24,.15,dot(point,lightDir));
      float limb=1.32-.56*sqrt(t2);
      col+=tint*energy*limb*intensity*(1.-h*h);
    }
    return col*(1.14+surge*1.45)/float(POLAR_STEPS);
  }

  // In-cloud discharges at shear fronts. The low-frequency flash is local
  // to the storm cell. Small filaments are shaped by the same turbulent flow.
  float discharge(vec2 uv,vec2 storm,vec4 whirl,vec4 fineNoise,float sunward){
    float shear=.84*storm.y+.44*storm.x;
    if(shear<.002)return 0.;
    vec2 grid=uv*vec2(41.,31.);
    vec2 id=floor(grid),q=fract(grid)-.5;
    id.x=mod(id.x,41.);
    vec3 seed=textureLod(noiseTile,id/37.,.0).rgb;
    q+=.42*(seed.xy-.5);
    float time=fract(clock*(.29+.11*seed.x)+seed.z*5.);
    float glow=exp(-16.*abs(time-.32))+.39*exp(-28.*abs(time-.46));
    float mask=exp(-19.*dot(q,q));
    float channel=abs(q.x+q.y*(seed.g-.5)+.10*whirl.r+.052*fineNoise.g);
    float arcs=exp(-112.*channel);
    float light=(.74+.48*whirl.b+arcs*2.1)*mask;
    return pulse*shear*glow*light*(1.-.79*smoothstep(-.09,.49,sunward))*(.76+2.32*surge);
  }

  vec3 gasColour(vec3 n,vec3 lightDir,out float topography,out float flashLight){
    vec3 east=normalize(cross(vec3(.27,.41,-.87),spin)),meridian=cross(east,spin);
    vec2 uv=vec2(atan(dot(n,east),dot(n,meridian)),2.*asin(clamp(dot(n,spin),-1.,1.)))/tau+.5;
    uv.x+=.401+clock*.00058;
    // Small differential rotation superimposed on the bulk spin. Bound the
    // shear rather than stretching an eddy across the date line over time.
    uv.x+=.0021*(sin(uv.y*109.+clock*.039)-sin(uv.y*109.));
    vec4 jet=flow(uv,vec2(4.,6.));
    vec4 band=flow(uv+jet.ar*.006,vec2(12.,17.));
    uv+=jet.ar*vec2(.016,.011)+.006*band.rg;
    vec2 storm=vec2(0.),geographic=uv;
    uv=vortex(uv,vec2(.492,.748),vec2(.039,.037),-7.05,storm);
    uv=vortex(uv,vec2(.548,.707),vec2(.012,.016),3.2,storm);
    uv=vortex(uv,vec2(.342,.824),vec2(.019,.019),4.0,storm);
    uv=vortex(uv,vec2(.565,.672),vec2(.017,.029),3.7,storm);
    uv=vortex(uv,vec2(.44,.506),vec2(.038,.052),-5.4,storm);
    uv=vortex(uv,vec2(.491,.37),vec2(.026,.036),4.8,storm);
    uv=vortex(uv,vec2(.36,.245),vec2(.042,.048),-6.4,storm);
    uv=vortex(uv,vec2(.25,.304),vec2(.020,.026),4.7,storm);
    uv=vortex(uv,vec2(.87,.36),vec2(.053,.048),-6.,storm);
    // The underlying band flows are coarse. Higher clouds have finer eddies
    // and differential east-west shear, down to the limit of the pixel.
    vec4 large=flow(uv,vec2(2.,4.));
    vec2 p=uv+large.ar*vec2(.022,.013);
    vec4 whorl=flow(p,vec2(8.,11.));
    p+=vec2(.009*whorl.r+.004*large.b,.014*whorl.a+.004*whorl.r);
    vec4 turbulent=flow(p,vec2(18.,26.));
    float lat=p.y+.024*large.r+.007*large.b+.009*whorl.r+.004*turbulent.b+.004*band.b;
    lat+=.003*jet.a;
    vec4 streak=flow(vec2(p.x,lat)+.003*turbulent.ra,vec2(24.,79.));
    flashLight=discharge(geographic,storm,whorl,streak,dot(n,lightDir));
    float fine=flow(p+.002*streak.gr,vec2(47.,56.)).g;
    vec4 cumulus=field(n.xy*4.62+n.yz*3.8+jet.ga*.22);
    vec3 base=texture2D(gas,vec2(lat,.5)).rgb;
    float ice=whorl.b+.65*turbulent.b+.48*streak.r+.22*fine+.70*cumulus.b+.24*band.g;
    float billow=smoothstep(.06,.49,ice+.14*jet.g);
    float frill=smoothstep(.10,.41,turbulent.r+streak.g+.52*whorl.g);
    // Condensate piled up by the shear along the boundary of each vortex.
    float crest=smoothstep(-.06,.16,whorl.g+streak.r*.54+streak.b*.28);
    vec3 cream=vec3(1.,.89,.73);
    base=mix(base,vec3(.65,.194,.098)+.38*whorl.r,.92*storm.x);
    base=mix(base,cream,clamp(.59*billow+.17*frill+(.25+.38*crest)*storm.y,0.,.83));
    base*=1.+.21*turbulent.r+.17*streak.b+.13*large.g+.085*fine+.19*cumulus.a+.105*streak.r;
    // Differentiate a cloud-top height in the local tangent plane. The
    // height is a fraction of the radius, independent of camera distance.
    float altitude=.0022*(.58*billow+.29*frill+.44*ice+.16*streak.r+
                         .54*base.g+.34*storm.y-.8*storm.x);
    vec3 nx=dFdx(n),ny=dFdy(n);
    vec3 sx=cross(ny,n),sy=cross(n,nx);
    float den=dot(nx,sx);
    vec3 slope=(sx*dFdx(altitude)+sy*dFdy(altitude))*sign(den)/max(1e-10,abs(den));
    topography=-dot(slope,lightDir)*inversesqrt(1.+dot(slope,slope)*4.);
    // At the poles, converge to a cap in Cartesian coordinates. This avoids
    // a pinwheel of discontinuous longitudes on the projected disk.
    float cap=smoothstep(.986,.9999,abs(dot(spin,n)));
    topography*=1.-cap;
    return mix(base,vec3(.53,.38,.41)+.22*cumulus.r,cap);
  }

  // Fade subpixel structure using the angular extent of the light source for
  // shadows and the local footprint of a pixel when viewing the rings.
  vec4 ringSample(vec3 p,float radius,float blur){
    float x=(length(p)/radius-ringIn)/(ringOut-ringIn);
    float footprint=max(fwidth(x),blur/(radius*(ringOut-ringIn)));
    vec4 density=textureGrad(ringMap,vec2(x,.5),vec2(min(.28,footprint),0.),vec2(0.));
    density.a*=1.-smoothstep(.49,.5,abs(x-.5));
    return density;
  }
  vec3 ringSystem(vec3 sky,vec3 d,vec3 centre,vec3 lightDir,float orbit){
    float dn=dot(d,spin),cn=dot(centre,spin);
    if(abs(dn)<1e-5)return sky;
    float t=cn/dn;
    if(t<0.||t>2.)return sky;
    vec3 p=t*d-centre;
    float rho=length(p)/orbit;
    if(rho>ringOut+.015||rho<ringIn-.015)return sky;
    float r=sin(rad),facing=dot(d,centre),inside=r*r-1.+facing*facing;
    float edgeAA=max(1.e-6,.61*fwidth(inside));
    float behind=t>facing&&facing>0.?smoothstep(-edgeAA,edgeAA,inside):0.;
    if(behind>=1.)return sky;
    vec4 ring=ringSample(p,orbit,0.);
    // Finite stellar disk casting a penumbra on the ring particles.
    float along=dot(p,lightDir);
    float penumbra=abs(along)*starSize+.006;
    float lit=along>0.?1.:smoothstep(r-penumbra,r+penumbra,length(p-along*lightDir));
    float cosine=abs(dn);
    float tauRing=ring.a/max(.16,cosine);
    float opacity=1.-exp(-1.7*tauRing);
    float transmission=dot(lightDir,spin)*cn>0.?exp(-.35*ring.a):1.;
    float phase=1.04+.46*pow(max(0.,dot(d,lightDir)),9.);
    float backscatter=.65+.35*smoothstep(.08,.7,ring.a);
    float scatter=lit*phase*transmission*sqrt(starlight)*mix(.81*backscatter,1.,day);
    vec3 colour=ring.rgb*(scatter+.07)+vec3(.031,.054,.098);
    // Aerial perspective mutes the ice in daylight without losing the gaps.
    vec3 veil=mix(colour,sky*.38+colour*.85,day);
    return mix(sky,veil,opacity*(.97-day*.25)*(1.-behind));
  }

  vec3 gasSystem(vec3 sky,vec3 d,vec3 centre,vec3 lightDir,float orbit){
    float facing=dot(d,centre),r=sin(rad),disc=facing-cos(rad);
    float aa=max(fwidth(disc)*.65,1e-6),limb=abs(disc)/r;
    float solar=dot(lightDir,centre);
    float tangentSun=(dot(d,lightDir)-facing*solar)/r;
    float rimPower=smoothstep(-.07,.95,tangentSun)*sqrt(starlight);
    // Two atmospheric scales, an ionised blue limb and a warm sunlit haze.
    vec3 rim=vec3(.085,.253,.448)*(.53+.47*day)+vec3(1.13,.71,.39)*rimPower;
    sky+=rim*(.13*exp(-limb*33.)+.33*exp(-limb*145.)+.38*exp(-limb*630.));
    if(disc < -aa)return sky;
    float t=facing-sqrt(max(0.,r*r-1.+facing*facing));
    vec3 n=normalize(t*d-centre);
    float mu=dot(n,lightDir),edge=clamp(1.+dot(d,n),0.,1.),relief;
    float lightning;
    vec3 deck=gasColour(n,lightDir,relief,lightning);
    vec3 toMoon=-t*d-inertial*vec3(0.,moonRatio,0.);
    float along=dot(toMoon,lightDir),shadow=length(toMoon-lightDir*along);
    float penumbra=max(.0001,along*starSize);
    float eclipsed=step(0.,along)*(1.-smoothstep(moonRatio-penumbra,moonRatio+penumbra,shadow));
    vec3 gasPatch=n*r;
    float tilt=dot(lightDir,spin);
    float toPlane=-dot(gasPatch,spin)/(abs(tilt)<.0001?.0001:tilt);
    vec4 rings=ringSample(gasPatch+toPlane*lightDir,orbit,abs(toPlane)*starSize/max(.1,abs(tilt)));
    float attenuation=toPlane>0.?exp(-rings.a/max(.20,abs(tilt))):1.;
    float flux=starlight*(albedo/.58)*(1.-eclipsed)*(.12+.88*attenuation);
    float daylight=smoothstep(-.15,.15,mu);
    float direct=(max(0.,mu+.8*relief)+.035)*daylight*flux;
    vec3 dark=vec3(.032,.053,.115)+deck*vec3(.15,.151,.18);
    vec3 diffuse=deck*vec3(.972,.883,.775)*pow(direct,.47);
    float scattering=smoothstep(-.20,.26,mu)*sqrt(max(0.,flux));
    vec3 bounced=vec3(.191,.137,.082)*scattering*deck;
    vec3 twilight=mix(vec3(.045,.145,.25),vec3(.22,.099,.22),dusk);
    vec3 surface=dark+diffuse+bounced+(.16+day*.36)*deck*twilight;
    surface*=1.-.13*edge*daylight;
    surface+=rim*(pow(edge,4.)*.41+pow(edge,15.)*.68);
    surface+=vec3(.64,.80,1.22)*lightning;
    surface=mix(surface,sky,day*.085);
    return mix(sky,surface,smoothstep(-aa,aa,disc));
  }

  // Beyond the traversable basin, low stratus disappears into the air column
  // at the true horizon. This layer is only visible above the valley.
  vec3 cloudSea(vec3 d,float height,float light){
    float distanceToCloud=max(1.,cameraPosition.y-83.)/max(.03,-d.y);
    vec2 uv=(cameraPosition.xz+d.xz*distanceToCloud)*.00027+vec2(drift,.17*drift);
    vec4 soft=field(uv);
    vec2 wave=uv*vec2(3.41,4.8)+.14*soft.ar;
    vec4 cell=field(wave);
    vec4 fray=field(wave*2.54+.09*cell.bg);
    float coverage=.73+soft.a+.32*soft.b+.52*cell.r-.46*cell.b+.19*fray.r;
    float band=smoothstep(.06,.95,coverage);
    float shadow=field(wave+sun.xz*.057).r+.46*cell.b+.18*fray.b;
    float direct=clamp(.53+1.06*(cell.r-shadow)+.52*cell.a,.0,1.);
    vec3 shade=mix(vec3(.059,.094,.182),vec3(.364,.558,.72),day);
    vec3 glow=mix(vec3(.207,.261,.41),vec3(1.05,.985,.924),day);
    shade=mix(shade,vec3(.39,.192,.31),.69*dusk);
    glow=mix(glow,vec3(1.01,.48,.25)+vec3(.52,.38,.19)*light,dusk);
    vec3 tinted=mix(shade,glow,direct);
    vec3 clouds=mix(shade*.93,tinted,band);
    vec3 air=mix(haze,mix(shade,glow,.44),.8*height);
    return mix(air,clouds,smoothstep(.024,.205,-d.y)*height*.74);
  }

  vec3 weather(vec3 sky,vec3 d,float glare){
    // Project two decks through the atmosphere. The high cirrus follow a
    // faster, more strongly sheared flow than the flat cumulus bases.
    vec2 plane=d.xz/(max(0.,d.y)+.105);
    vec2 shift=vec2(drift,drift*.34);
    vec2 high=plane*vec2(.088,.24)+shift*.21;
    vec4 curl=field(high);
    vec4 strokes=field(high*vec2(1.,3.4)+curl.ag*.25);
    float veil=smoothstep(.03,.33,strokes.r+curl.r*.65-.28*strokes.b);
    vec2 p=plane*.158+shift;
    vec4 base=field(p);
    vec2 warped=p*2.73+.18*base.ag+vec2(0.,clock*.00055);
    vec4 wisps=field(warped);
    vec4 tips=field(warped*2.56+wisps.ra*.23);
    float density=base.a+.65*base.r-.26*base.b+.38*wisps.r-.30*wisps.b+.19*tips.g;
    // Overall coverage follows the tide. A thin horizontal bank also makes
    // the cloud deck visible edge-on at the horizon in clear weather.
    float bank=exp(-90.*(d.y-.19)*(d.y-.19));
    float coverage=.32-.37*cloud-.21*rain-.058*dusk-.071*bank;
    float mass=smoothstep(coverage-.084,coverage+.144,density);
    vec2 offset=sun.xz*.013;
    vec4 neighbour=field(p+offset),nearby=field(warped+offset*2.73);
    float towards=neighbour.a+.65*neighbour.r-.26*neighbour.b+.38*nearby.r-.30*nearby.b;
    // Shadow the core, leaving illuminated, frayed edges facing the star.
    float light=clamp((density-towards)*3.6+.42-.96*(density-coverage),0.,1.);
    float rim=(1.-mass)*smoothstep(.56,.95,light);
    vec3 ink=mix(vec3(.039,.071,.139),vec3(.398,.546,.704),day);
    vec3 pearl=mix(vec3(.115,.165,.285),vec3(1.07,.998,.906),day);
    ink=mix(ink,vec3(.84,.54,.42),glare*day*.65);
    pearl+=vec3(.48,.24,.10)*glare*day;
    vec3 peach=mix(vec3(1.,.34,.12),vec3(1.,.56,.29),morning);
    vec3 litCloud=mix(vec3(.855,.328,.534),peach,smoothstep(.04,.42,glare));
    ink=mix(ink,mix(vec3(.21,.116,.311),vec3(.73,.208,.155),glare),dusk*.84);
    pearl=mix(pearl,litCloud+vec3(.48,.39,.21)*glare,dusk);
    float strength=clamp(.15+.51*cloud+.23*dusk+.11*bank,0.,.58);
    vec3 streaks=mix(sky,pearl,veil*strength);
    vec3 puff=mix(ink,pearl,light);
    puff+=vec3(.60,.38,.17)*glare*day*(1.-mass);
    puff=mix(puff,puff*vec3(.42,.50,.58),rain);
    puff+=litCloud*(1.-rain)*dusk*(.135+.91*glare)*smoothstep(.32,.66,light);
    puff+=planetGlow*vec3(.26,.135,.046)*max(0.,dot(planet,d))*(1.-day);
    puff+=pearl*rim*mix(.05,.31,day);
    return mix(streaks,puff,mass*min(.98,.55+.76*cloud+.23*dusk+.18*bank));
  }
  void main() {
    vec3 d = normalize(sight);
    vec3 fixedDir = inertial * d;
    float orbit=length(planet+vec3(0.,moonRatio,0.));
    if(vacuum){
      // No air mass, ground horizon or day-side extinction in orbit. Render
      // the star before the giant and its rings for natural occultation.
      float sep=length(sun-d);
      float aa=max(.00001,.55*fwidth(sep));
      float core=1.-smoothstep(starSize-aa,starSize+aa,sep);
      vec3 vacuumSky=galaxy(fixedDir);
      vec3 beam=vec3(1.,.86,.68)*sqrt(starlight);
      vacuumSky+=beam*(.14*exp(-14.*sep)+.89*exp(-148.*sep));
      vacuumSky=mix(vacuumSky,vec3(3.8,3.43,3.01),core);
      vacuumSky=gasSystem(vacuumSky,fixedDir,inertial*planet,inertial*sun,orbit);
      vacuumSky+=polarEmission(fixedDir,inertial*planet,inertial*sun);
      vacuumSky=ringSystem(vacuumSky,fixedDir,inertial*planet,inertial*sun,orbit);
      gl_FragColor=sRGBTransferEOTF(vec4(max(vacuumSky,vec3(0.)),1.));
      #include <colorspace_fragment>
      return;
    }
    float h = max(0.,d.y);
    float sep = length(sun-d);
    float glare = exp(-2.75*sep);
    float low = 1. - smoothstep(0.,.51,sun.y);
    vec3 horizonColour = mix(vec3(.66,.91,.94),vec3(1.,.70,.54),low*.43);
    vec3 blue = mix(horizonColour,vec3(.015,.595,.755),1.-exp(-6.6*h));
    blue = mix(blue,vec3(.035,.165,.34),pow(h,1.05));
    vec3 night = mix(vec3(.072,.137,.28),vec3(.012,.033,.098),1.-exp(-3.65*h));
    // Angle-dependent Rayleigh scattering. The horizontal path remains
    // diffuse; at altitude a deeper blue returns away from the solar plane.
    float elevation=smoothstep(52.,288.,cameraPosition.y);
    float sunAngle=dot(d,sun);
    float phase=.75*(1.+sunAngle*sunAngle);
    blue*=mix(1.,.62+.38*phase,smoothstep(.08,.84,h));
    blue*=1.-.15*elevation*h;
    vec3 sky = mix(night,blue,day);
    // Successive scattering layers. Facing the star is warmest; the
    // anti-solar horizon retains the rose band above the shadow of the moon.
    float forward = pow(max(0.,dot(d,sun)),3.);
    float back = pow(max(0.,-dot(d,sun)),4.);
    vec3 apricot = mix(vec3(1.,.34,.085),vec3(1.,.59,.235),morning);
    vec3 saffron = mix(vec3(.94,.385,.45),apricot,clamp(.33+forward,0.,1.));
    vec3 rose = mix(vec3(.838,.239,.406),vec3(.985,.435,.504),morning);
    vec3 purple = mix(vec3(.245,.157,.409),vec3(.28,.243,.514),morning);
    vec3 glow = mix(saffron,rose,smoothstep(.025,.24+.27*forward,h));
    glow = mix(glow,purple,smoothstep(.112,.385+.39*forward,h));
    glow = mix(glow,mix(vec3(.031,.067,.204),vec3(.053,.205,.38),morning),smoothstep(.29,.84+.07*forward,h));
    glow += vec3(1.,.58,.20)*forward*exp(-h*4.)*.81;
    // The anti-solar shadow rises as the star disappears. A rose boundary
    // stays above it, distinct from the forward glow in the aerosol layer.
    float shadowHeight=clamp(.069-.72*sun.y,.025,.23);
    glow=mix(glow,night,back*.72*(1.-smoothstep(.0,shadowHeight,h)));
    float belt=(h-shadowHeight-.026)*18.;
    glow+=back*vec3(.22,.087,.098)*exp(-belt*belt);
    sky = mix(sky,glow,dusk);
    sky += planetGlow*vec3(.21,.118,.07)*(1.-day)*pow(max(0.,dot(d,planet)),5.);
    float deepNight=1.-smoothstep(.005,.46,day);
    if(deepNight>0.)sky+=galaxy(fixedDir)*deepNight*(1.-.37*planetGlow);
    float visible=smoothstep(-.045,.01,sun.y)*visibleStar;
    float sunGlow=visible*sqrt(starlight);
    vec3 beam=mix(vec3(1.,.61,.20),vec3(1.,.28,.075),dusk);
    sky += sunGlow*beam*(.143*glare+.49*exp(-11.*sep)+.78*exp(-47.*sep));
    // Forward scattering in the high ice veil, with weak spectral separation
    // at the 22 degree halo. Keep the angular size of the stellar disk.
    vec3 halo=(vec3(.378,.385,.395)-sep)*63.;
    float ice=.36+.64*smoothstep(-.25,.25,field(d.xz*.69+drift*.12).g);
    sky+=vec3(.144,.154,.205)*exp(-halo*halo)*sunGlow*(1.-rain)*ice*(1.-dusk*.73);
    sky = gasSystem(sky,fixedDir,inertial*planet,inertial*sun,orbit);
    sky+=polarEmission(fixedDir,inertial*planet,inertial*sun);
    sky = ringSystem(sky,fixedDir,inertial*planet,inertial*sun,orbit);
    if(deepNight>0.){
      float strength=deepNight*(1.-.54*planetGlow)*(1.-.85*rain)*(1.+surge*.43);
      sky+=aurora(d)*strength*exp(-2.4*max(max(sky.r,sky.g),sky.b));
    }
    if (meteor > .001) {
      vec3 path = meteorB-meteorA;
      float k = clamp(dot(d-meteorA,path)/dot(path,path),0.,1.);
      float off = length(d-meteorA-path*k);
      sky += meteor*mix(vec3(1.,.55,.25),vec3(.75,1.,.95),k)*k*k*(exp(-off*off*2.2e5)*1.6+exp(-off*160.)*.22)*(1.-day*.8);
    }
    float shade=1.-smoothstep(.0,.97,rain);
    float edge=max(starSize*.15,.58*fwidth(sep));
    float disc=1.-smoothstep(starSize-edge,starSize+edge,sep);
    float solarMask=(1.-smoothstep(cos(rad)-.0004,cos(rad)+.0004,dot(planet,d)));
    vec3 upper=weather(sky,d,glare*visibleStar);
    sky=mix(sky,upper,smoothstep(-.004,.056,d.y));
    sky += flash*vec3(.36,.42,.6)*(.3+.7*exp(-h*2.));
    sky += vec3(1.,.57,.21)*sunGlow*shade*(.39*exp(-7.*sep)+.52*exp(-79.*sep));
    // The fog on the mountain faces also veils the sky immediately above
    // them. Let a hint of the planet through overhead during a downpour.
    float valley=1.-smoothstep(.22,.83,h);
    float fog=.064*cloud+rain*(.25+.44*valley)+mist*(.35+.55*valley);
    sky=mix(sky,haze,min(fog,.978));
    float height=elevation;
    vec3 horizon=haze;
    if(height>.001&&d.y<.39)horizon=cloudSea(d,height,forward);
    float apparent=d.y+.009*height;
    // Finite thickness softens the horizon seen from above the clouds.
    float column=.5*(apparent+sqrt(apparent*apparent+.00091*height));
    sky=mix(horizon,sky,1.-exp(-mix(17.,37.,dusk)*column));
    sky += vec3(1.,.74,.39)*solarMask*visible*shade*.59*exp(-128.*sep);
    sky = mix(sky,vec3(1.82,1.67,1.44),disc*shade*solarMask*step(0.,d.y));
    gl_FragColor = sRGBTransferEOTF(vec4(max(vec3(0.),sky),1.));
    #include <colorspace_fragment>
  }
`;function Ni(e,n=!1){const t=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;let o=721;const a=new Je,s=()=>(o=Math.imul(o,1664525)+1013904223>>>0)/4294967296,i={vacuum:{value:!1},surge:{value:0},pulse:{value:t?.12:1},inertial:{value:new hs},planet:{value:new J},sun:{value:new J},haze:{value:new oe},rad:{value:0},day:{value:0},cloud:{value:0},rain:{value:0},mist:{value:0},clock:{value:0},drift:{value:0},noiseTile:{value:pl(s)},gas:{value:ml(s)},ringMap:{value:vl(s)},dusk:{value:0},morning:{value:1},starlight:{value:1},visibleStar:{value:1},starSize:{value:ys},moonRatio:{value:0},albedo:{value:.58},planetGlow:{value:0},meteor:{value:0},meteorA:{value:new J(1,0,0)},meteorB:{value:new J(0,1,0)},flash:{value:0}},r=new le(new mt(1,32,16),new Re({uniforms:i,vertexShader:gl,fragmentShader:xl,defines:{POLAR_STEPS:n?3:6},side:ps,depthWrite:!1,toneMapped:!1}));r.frustumCulled=!1,r.renderOrder=9999,e.add(r);const c=hl(e,n,t);let l=9,f=-9,h=1;const v=new J,p=new J;return function({time:d,planet:x,radius:m,sun:u,day:w=0,cloud:P=0,rain:C=0,mist:b=0,fogColor:z,wind:M=0,axis:k,stellar:g=0,dusk:A=0,rising:S=!1,sunlight:T=1,visibleStar:q=1,planetGlow:_=0,albedo:I=.58,moonRatio:$=0,flash:L=0,surge:D=0,vacuum:F=!1}){if(i.vacuum.value=F,i.surge.value=D,i.flash.value=L,!F&&d>l){f=d,h=.7+Math.random()*.9,l=d+(w>.6?26:7)*(.5+Math.random());const R=Math.random()*6.28,U=.35+Math.random()*.5;v.set(Math.cos(R),U,Math.sin(R)).normalize(),p.set(Math.random()-.5,-.35-Math.random()*.3,Math.random()-.5).normalize()}const V=(d-f)/h;i.meteor.value=V<1?Math.sin(Math.PI*Math.min(1,V))*1.1:0,V<1&&(i.meteorB.value.copy(v).addScaledVector(p,V*.55).normalize(),i.meteorA.value.copy(v).addScaledVector(p,Math.max(0,V*.55-.17)).normalize()),i.dusk.value=F?0:A,i.morning.value=Number(S),i.starlight.value=T,i.visibleStar.value=q,i.planetGlow.value=_,i.albedo.value=I,i.moonRatio.value=$,k&&i.inertial.value.setFromMatrix4(a.makeRotationAxis(k,-g)),i.planet.value.copy(x),i.sun.value.copy(u),z&&i.haze.value.copy(z).convertLinearToSRGB(),i.rad.value=m,i.day.value=F?0:w,i.rain.value=C,i.mist.value=b,i.cloud.value=P,i.drift.value+=(d-i.clock.value)*(22e-5+17e-5*M),i.clock.value=d,c(d,D,F,x,m,$,i.inertial.value,C,w)}}function bl(e){const n=new Uint8Array(1048576);for(let o=0;o<n.length;o++)e=1664525*e+1013904223>>>0,n[o]=e>>>24;const t=new ms(n,64,64,64);return t.wrapS=t.wrapT=t.wrapR=mo,t.magFilter=qt,t.minFilter=to,t.generateMipmaps=!0,t.needsUpdate=!0,t}const yl=`
varying vec3 ray;
void main(){
  ray=position;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
  gl_Position=clip.xyww;
}`,wl=`
precision highp sampler3D;
uniform sampler3D lattice;
uniform vec3 solar,oron;
uniform mat3 body;
uniform float heightRatio,clock,rainbow,cloudRatio;
varying vec3 ray;
vec4 noise3(vec3 x){return texture(lattice,x/64.)-.5;}
const mat3 rot=mat3(.80,.60,0.,-.36,.48,.80,.48,-.64,.60);
float fbm(vec3 p){
  float f=0.,w=.62;
  for(int i=0;i<OCTAVES;i++){
    f+=noise3(p).x*w;
    p=rot*p*2.07;
    w*=.51;
  }
  return f;
}
float relief(vec3 p){
  vec3 q=p*4.9;
  q+=noise3(q*1.4).yzw*.58+noise3(q*3.3).zwy*.16;
  float f=.0,w=.34;
  for(int i=0;i<OCTAVES;i++){
    float l=abs(noise3(q).g);
    f+=(.229-l)*w;
    q=rot*q*2.19;w*=.57;
  }
  return f;
}
float weather(vec3 p){
  vec3 belt=p*6.7+vec3(.006*clock,0.,0.);
  vec3 current=noise3(belt*1.41).wyz;
  vec3 q=belt*2.21+current*1.61+noise3(belt*4.83).wyz*.27;
  // The bands shear in opposite directions around the eye of a vortex.
  vec2 vort=p.xz-vec2(-.145,-.305);
  float r=length(vort);
  float spin=2.8*exp(-r*12.);
  vec2 eddy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*vort;
  q.xz+=16.*(eddy-vort);
  float arm=cos(atan(eddy.y,eddy.x)*4.+r*59.-.019*clock);
  float whirl=(.24+.094*arm)*exp(-r*7.5)-.41*exp(-r*156.);
  float n=fbm(q)*.62+.24*fbm(q*5.8)+.18*current.y;
  n+=.14*sin(17.*p.x+2.*sin(13.*p.z))+whirl;
  return smoothstep(.015,.34,n)+.31*smoothstep(-.12,.39,fbm(q*1.16+7.));
}
float spark(vec3 p){
  vec3 cells=p*2010.;
  vec3 key=floor(cells);
  vec3 rng=textureLod(lattice,(key+.5)/64.,0.).xyz;
  vec3 delta=fract(cells)-(.18+.64*rng);
  float dd=dot(delta,delta);
  return exp(-dd*31.)*step(.38,rng.g);
}
vec3 landscape(vec3 n,vec3 view,vec3 sun,vec3 bounce){
  vec3 p=body*n;
  float base=fbm(p*4.2+.055*noise3(p*39.).xyz);
  float rock=relief(p*1.58);
  float h=.33*base+.32*fbm(p*8.8)+.20*fbm(p*22.)+.10*fbm(p*109.)+rock-.025;
  float coast=smoothstep(-.002,.004,h);
  float delta=max(.00015,min(.0015,length(fwidth(p))*.8));
  vec3 east=normalize(cross(vec3(.08,.21,1.),p)),north=cross(p,east);
  float dh1=relief((p+east*delta)*1.58)-rock;
  float dh2=relief((p+north*delta)*1.58)-rock;
  vec3 slope=normalize(p-(dh1*east+dh2*north)*.028/delta);
  float ice=smoothstep(.092,.17,rock+.29*h+.026*fbm(p*145.)+.24*pow(abs(p.x),6.));
  float scatter=fbm(p*89.)*.5+.5;
  vec3 land=mix(vec3(.025,.071,.067),vec3(.225,.169,.093),smoothstep(-.22,.23,base+.52*rock));
  land=mix(land,vec3(.42,.301,.166),.58*exp(-abs(h)*138.));
  land=mix(land,vec3(.71,.88,.99),ice);
  land*=clamp(.76+rock*2.18+.43*scatter,.45,1.42);
  vec3 sea=mix(vec3(.004,.031,.091),vec3(.0,.118,.21),scatter*scatter);
  sea=mix(sea,vec3(.033,.415,.39),.84*exp(-abs(h)*82.));
  float sunlit=dot(n,sun),skyLight=smoothstep(-.16,.16,sunlit);
  float ndl=max(0.,mix(sunlit,dot(body*sun,slope),coast));
  float reflected=max(0.,dot(n,bounce));
  vec3 warm=mix(vec3(1.,.34,.092),vec3(1.1,1.05,1.0),smoothstep(-.015,.45,sunlit));
  vec3 ambient=vec3(.053,.086,.175)*(.19+.84*skyLight)+vec3(.059,.054,.091)*reflected;
  vec3 diffuse=mix(sea,land,coast);
  float spec=max(0.,dot(sun,reflect(view,n)));
  float glint=(pow(spec,180.)*.94+pow(spec,30.)*.14)*(.52+scatter);
  vec3 ocean=warm*glint*(1.-coast)*skyLight;
  vec3 lit=diffuse*(ambient+warm*ndl*1.83)+ocean;
  // Sparse settlements follow the length of the coast and river valleys.
  float towns=smoothstep(.065,.27,fbm(p*64.)+.077*scatter)*exp(-max(0.,h)*24.);
  float roads=pow(1.-abs(noise3(p*286.).b)*2.,24.);
  vec3 townsRGB=mix(vec3(1.,.39,.052),vec3(.32,.93,1.),step(.11,noise3(p*87.).b));
  lit+=townsRGB*(.054+roads*.35+spark(p)*2.7)*towns*coast*(1.-skyLight)*(1.-ice);
  // The elevated cloud deck has its own ray intersection and casts into the ocean.
  vec3 q=body*normalize(n-view*cloudRatio/max(.11,-dot(n,view)));
  float cloudy=weather(q);
  float shade=weather(q+body*sun*.006);
  float rim=max(.0,cloudy-shade);
  vec3 silver=vec3(.63,.76,.97)*(.064+.11*reflected+.15*skyLight)+warm*(max(.0,sunlit)*1.28+rim*1.04)*skyLight;
  silver*=.62+.39*cloudy+.12*fbm(q*610.);
  lit*=1.-.62*shade*skyLight;
  lit=mix(lit,silver,clamp(.97*cloudy,.0,1.));
  float grazing=pow(1.-max(0.,-dot(n,view)),3.);
  vec3 scatterLight=mix(vec3(.042,.115,.34),vec3(.067,.43,.92),skyLight);
  scatterLight+=vec3(.73,.24,.059)*exp(-abs(sunlit)*19.);
  return mix(lit,scatterLight*(.09+.91*skyLight),.045+.68*grazing);
}
void main(){
  vec3 d=normalize(ray),eye=vec3(0.,1.+heightRatio,0.);
  float b=-dot(eye,d);
  float closest2=dot(eye,eye)-b*b;
  float altitude=sqrt(max(closest2,0.))-1.;
  if(b<=0.||altitude>.073)discard;
  vec3 tangent=normalize(eye+b*d);
  float nl=dot(solar,tangent);
  float day=smoothstep(-.20,.30,nl);
  float dawn=exp(-abs(nl)*13.);
  float phase=pow(max(0.,dot(solar,d)),9.);
  vec3 tint=mix(vec3(.052,.21,.88),vec3(.12,.69,1.44),day)+vec3(1.,.18,.04)*dawn;
  vec3 halo=tint*(.2+.8*day+.6*dawn)*(.51*exp(-abs(altitude)*155.)+.136*exp(-abs(altitude)*49.));
  halo+=vec3(.76,.95,1.)*exp(-abs(altitude-.001)*840.)*(.28+day+.38*phase);
  float beam=pow(max(0.,dot(d,solar)),164.);
  halo+=vec3(1.42,.37,.064)*beam*exp(-abs(altitude)*39.);
  vec3 col=vec3(0.);
  if(altitude<0.){
    vec3 n=normalize(eye+d*(b-sqrt(max(.0,1.-closest2))));
    col=landscape(n,d,solar,oron);
  }
  // Polar curtains sit several scale heights above the twilight limb.
  vec3 wake=body*tangent;
  float x=atan(wake.x,wake.z);
  float wind=sin(x*18.+clock*.125)+.38*sin(x*54.-clock*.32);
  float curtain=exp(-abs(altitude-.014-.0031*wind)*243.);
  float teeth=noise3(vec3(x*177.,2.,clock*.24)).r+.66;
  halo+=mix(vec3(.014,1.,.64),vec3(.63,.15,1.),smoothstep(.01,.025,altitude))*
    rainbow*curtain*teeth*(1.-day)*.72;
  halo*=smoothstep(.0,.25,b)*(1.-smoothstep(.032,.072,altitude));
  float alpha=altitude<0.?1.:max(max(halo.x,halo.y),halo.z);
  gl_FragColor=vec4((col+halo)/max(.001,min(alpha,1.)),min(alpha,1.));
  #include <colorspace_fragment>
}`;function Fs(e,n){const t=new Aa,o=new wn(59,1,.3,3e3),a=Ni(t,e),s=new J,i=new J,r={lattice:{value:bl(n)},solar:{value:s},oron:{value:i},body:{value:new hs},heightRatio:{value:.1},clock:{value:0},rainbow:{value:1},cloudRatio:{value:.002}},c=new Re({vertexShader:yl,fragmentShader:wl,defines:{OCTAVES:e?4:7},uniforms:r,side:ps,depthWrite:!1,transparent:!0}),l=new le(new mt(1,36,18),c);l.frustumCulled=!1,l.renderOrder=10001,t.add(l);const f=fl(t),h=new xa(16771018,4.57),v=new xa(7457535,2.34);t.add(h,h.target,v,v.target,new Si(11851519,5606898,.84)),h.castShadow=!0,Object.assign(h.shadow.camera,{left:-87,right:87,bottom:-87,top:87,near:1,far:460}),h.shadow.camera.updateProjectionMatrix(),h.shadow.mapSize.setScalar(e?512:2048),h.shadow.normalBias=.17,h.shadow.bias=-26e-5;const p=new J,y=new Je,d=new oe(16767660);function x(m,u,w,P,C,b,z,M=null){const{yaw:k,pitch:g,range:A,altitude:S,longitude:T,roll:q}=z;o.aspect=C,o.zoom=z.zoom||1,o.fov=C<1?74:61,o.updateProjectionMatrix(),o.position.set(0,0,0),o.rotation.set(g,-k,q,"YXZ"),o.updateMatrixWorld();const _=P.R*.001,I=P.Rp/Math.sin(w.radius);i.copy(w.planet).multiplyScalar(I),i.y+=P.R,i.applyAxisAngle(Pt,-T),i.y-=P.R+S*1e3;const $=Math.asin(Math.min(.995,P.Rp/i.length())),L=P.R/i.length();i.normalize(),s.copy(w.sun).applyAxisAngle(Pt,-T),r.body.value.setFromMatrix4(y.makeRotationAxis(Pt,T)),r.clock.value=b,r.heightRatio.value=S/_,r.cloudRatio.value=10/_,r.rainbow.value=.52+.48*w.surge,a({...w,vacuum:!0,planet:i,sun:s,radius:$,moonRatio:L,stellar:w.stellar-T}),p.set(-66+Math.sin(.083*b)*22,-33+Math.sin(.059*b)*8,-A),M||(p.x*=ie.smoothstep(C,.35,1.25)*.8+.2),f(b,p),h.position.copy(p).addScaledVector(s,199),h.target.position.copy(p),v.position.copy(p).addScaledVector(i,200),v.target.position.copy(p);const D=s.y>=-Math.sqrt(1-1/(1+r.heightRatio.value)**2);h.intensity=D?5.24:0;const F={...w,sun:s,starTint:d,visibleStar:+D,day:.38,rain:0,space:!0};M?M.draw(t,F):u?u.draw(t,o,F):m.render(t,o)}return{scene:t,camera:o,draw:x}}const Ml={surge:'<path d="M7 13c0-3 5-10 5-10s5 7 5 10a5 5 0 0 1-10 0Zm-4 8c3-3 6 1 9 0s6-2 9 0"/>',orbiting:'<circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="12" ry="3.2" transform="rotate(-37 12 12)"/>',stars:'<path d="m10 3 2.4 6.6L19 12l-6.6 2.4L10 21l-2.4-6.6L1 12l6.6-2.4Z"/><path d="M19 2v6m-3-3h6M19 17v5m-2.5-2.5h5"/>',flight:'<path d="M2 5c4 1 7 1 10 5 3-4 6-4 10-5-2 3-5 8-8 8l-2 6-2-6c-3 0-6-5-8-8Z"/><path d="M12 16q0 5-3 6"/>',train:'<path d="M7 3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3ZM4 10h16M12 3v7M8 17l-3 4m11-4 3 4"/><path stroke-width="2.6" d="M8 13.5h0m8 0h0"/>',sunset:'<path d="M3 15h18M7 19h10M5 15a7 7 0 0 1 14 0M12 3v2m-9 3 2 1m16-1-2 1"/>',expand:'<path d="M14 4h6v6M10 20H4v-6M4 20l6-6M20 4l-6 6"/>',journal:'<path d="M4 5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1-2-2Zm0 13a2 2 0 0 1 2-2h14M13 10l-4 4M11 12c-2-4 2-5 5-6 0 4-1 7-5 6Z"/>',camera:'<path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>',locate:'<circle cx="12" cy="12" r="7"/><path d="M1 12h5m12 0h5M12 1v5m0 12v5"/><circle cx="12" cy="12" r="1.2"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4"/>',map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zm6-2v16m6-14v16"/>',settings:'<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h6m4 0h8"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="11" cy="18" r="2"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-.8.3-1 1-1 1.9M12 17h.01"/>',mute:'<path d="M11 4 5.8 8.5H2.5v7h3.3L11 20ZM16 10l5 5m0-5-5 5"/>',sound:'<path d="M11 4 5.8 8.5H2.5v7h3.3L11 20Zm4-12q4 4 0 8m3-11q6.5 7 0 14"/>',wind:'<path d="M3 8h10a2.6 2.6 0 1 0-2.5-3M1 12h18a2.5 2.5 0 1 0-2.4-3M4 16h9a2.5 2.5 0 1 1-2.5 2.8"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',moon:'<path d="M20.7 15.2A9.1 9.1 0 0 1 8.8 3.3 9.1 9.1 0 1 0 20.7 15.2Z"/>',mist:'<path d="M3 5h13M8 10h13M3 15h14M7 20h14"/>',rain:'<path d="M6 14A4 4 0 0 1 5 6.2a6 6 0 0 1 11.6.3A4 4 0 1 1 18 14M8 13l-2 5m7-5-3 8m7-5-2 5"/>',pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',close:'<path d="M6 6l12 12m0-12L6 18"/>',next:'<path d="m9 6 6 6-6 6"/>',start:'<path fill="currentColor" d="M6 4l13 8-13 8Z"/>',pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',jump:'<path d="M12 18V3m-6 6 6-6 6 6M4 21h16"/>',throw:'<circle cx="18" cy="7" r="3.5"/><path d="M3 18c1-7 5-10 8-11M7 20q1-6 5-8"/>',mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 5v4"/>',reset:'<path d="M3 11a9 9 0 1 1 2.8 7.6M3 4v7h7"/>',dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M8 8h0m4 4h0m4 4h0M8 16h0m8-8h0"/>',hide:'<path d="M2 12q10-16 20 0-10 16-20 0Z"/><circle cx="12" cy="12" r="3"/>',full:'<path d="M3 9V3h6M15 3h6v6M3 15v6h6m6 0h6v-6"/>'},se=(e,n=20)=>`<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${Ml[e]}</svg>`,Qe=[[0,"Пробуждение","Озеро Рассвета"],[15,"Обратный водопад","Парящие сады"],[31,"Каменные врата","Архипелаг"],[43,"Обсерватория","Орбита Сферы"],[67,"Ночь прилива","Озеро Рассвета"]],Vn=83,os=(...e)=>new J(...e),{lerp:vo,smoothstep:zl}=ie,Us=e=>e*e*(3-2*e),Da=(e,n,t)=>zl(e,n,t),ia=(...e)=>new xn(e.map(n=>os(...n))),Bs=[ia([.4,5.3,8],[-.8,4.25,5.9],[-2.9,3.53,3.2],[-5.36,3.56,.93],[-6.94,4.27,.64]),ia([-32,-27,-55],[-34,-21,-69],[-42,-15,-82],[-53,-7,-92],[-62,4,-97],[-66,12,-100]),ia([-56,2,-121],[-64,2.82,-127.3],[-71.35,4.5,-132.68],[-82,7.7,-140],[-93,13,-151],[-104,28,-172],[-111,47,-189]),null,ia([-5.86,4.16,-.94],[-4.4,3.72,.84],[-3.58,3.21,1.98],[-2.16,4.13,4.14],[.31,5.36,7.42])];function kl(e,n=16/9){let t=0;for(;t+1<Qe.length&&Qe[t+1][0]<=e;)t++;const o=Qe[t][0],a=Qe[t+1]?.[0]??Vn,s=fe((e-o)/(a-o),0,1),i=vo(s,Us(s),.52),r=[[135,153,22,31],[152,157,28,37],[344,362,31,39],[143,220,32,37],[241,222,25,30]][t],c=vo(r[0],r[1],i),l=vo(r[2],r[3],i),f=t===0?Da(e,1,8):t===4?1-Da(s,.64,1):1,h=t===3,v=fe((1.32-n)/.86,0,1),p={yaw:(vo(5,-3,i)+v*1.2)*ce,pitch:(-9.3-6*Math.sin(i*Math.PI)+v*5)*ce,roll:(11-22*i)*ce,altitude:390+480*Us(i),range:vo(260,156,Math.sin(i*Math.PI))+v*107,longitude:(26+11*i)*ce},y=h?null:Bs[t].getPointAt(i),d=os();let x=0;if(t===0&&d.set(-2.21-.64*i,vo(6.58,4.97,i),-4.5),t===1&&(d.set(-61,vo(-10.5,-1,i),-107-i*10),x=-.057*Math.sin(i*Math.PI)),t===2){const m=Bs[2].getTangentAt(Math.min(1,i+.06));d.copy(y).addScaledVector(m,19),d.lerp(os(-155,48,-240),Da(i,.38,.91)),x=.076*Math.sin(i*Math.PI*2)}return t===4&&d.set(-3+3.89*i,vo(5.04,8.46,i),-4.6),{t:e,u:s,segment:t,space:h,stellar:c,phase:l,surge:f,orbit:p,pos:y,center:d,bank:x}}const Gs=e=>Math.floor(e/60)+":"+String(Math.floor(e%60)).padStart(2,"0"),xt=e=>document.querySelector(e);function Sl(e){let n="",t=0,o=!1,a=null,s=null,i=null,r=0,c=0,l=1,f=null,h=!1,v=0;const{camera:p,canvas:y,walker:d}=e,x=document.createElement("div");x.id="cinema",x.hidden=!0,x.innerHTML=`
    <div class="cin-top">
      <div class="cin-brand"><span>СФЕРА</span> <i></i> <span id="cinPlace"></span></div>
      <div class="cin-tools">
        <button id="cinSound" title="Звук" aria-label="Звук">${se("mute")}</button>
        <button id="cinPhoto" title="Сохранить кадр" aria-label="Сохранить кадр">${se("camera")}</button>
        <button id="cinFull" title="Во весь экран" aria-label="Во весь экран">${se("expand")}</button>
        <button id="cinClose" title="Вернуться к прогулке (Esc)" aria-label="Вернуться к прогулке">${se("close")}</button>
      </div>
    </div>
    <div class="cin-bottom">
      <div class="cin-title"><div><small id="cinLabel"></small><strong id="cinTitle"></strong></div><button id="cinStay"></button></div>
      <div class="cin-playback">
        <button id="cinPlay" aria-label="Приостановить">${se("pause")}</button>
        <div class="cin-rail">${Qe.map(([R,U],j)=>`<button class="cin-chapter" title="${U}" aria-label="${U}" data-chapter="${j}" style="flex:${(Qe[j+1]?.[0]??Vn)-R}"><i></i></button>`).join("")}</div>
        <output id="cinTime"></output>
      </div>
    </div>`,document.body.append(x);const m=[...x.querySelectorAll(".cin-chapter")],u=xt("#cinPlay"),w=xt("#cinStay"),P=xt("#cinSound"),C=["К озеру","В сады","В сады","На орбиту","К озеру"];let b=-1,z=0;function M(){n&&(z=performance.now(),x.classList.remove("quiet"))}for(const R of["pointerdown","pointermove","keydown","wheel"])window.addEventListener(R,M,{passive:!0,capture:!0});function k(){const{segment:R,u:U}=s;b!==R&&(M(),b=R,xt("#cinTitle").textContent=n==="orbit"?"Сфера":Qe[R][1],xt("#cinPlace").textContent=Qe[R][2],xt("#cinLabel").textContent=n==="orbit"?"ОБЗОР · ПОВОРОТ МЫШЬЮ ИЛИ ПАЛЬЦЕМ":"ВЕЛИКИЙ ПРИЛИВ  /  0"+(R+1),w.textContent=n==="orbit"?"К прогулке":C[R]),!o&&performance.now()-z>3300&&x.classList.add("quiet");for(let B=0;B<m.length;B++)m[B].style.setProperty("--part",(B<R?100:B===R?U*100:0)+"%");const j=xt("#cinTime"),E=n==="orbit"?Math.round(s.orbit.altitude)+" км":Gs(t)+" / "+Gs(Vn);j.value!==E&&(j.value=E)}function g(){r=c=0,l=1,f=null}function A(R){o=R,u.innerHTML=se(o?"start":"pause"),u.setAttribute("aria-label",o?"Продолжить":"Приостановить"),x.classList.toggle("held",o)}function S(R="demo",U=0,j=!1){e.vr?.session&&!j||e.flight.active||(n||(a={clock:{...e.clock},weather:e.params.weather,zoom:p.zoom,surge:e.surge},e.params.weather="clear"),n=R,t=U,b=-1,v=0,x.hidden=!1,document.body.classList.add("voyaging"),x.classList.toggle("space-view",n==="orbit"),x.classList.remove("clean"),P.innerHTML=xt('[data-action="audio"]').innerHTML,g(),A(!1),q(0))}function T(){n&&(n="",s=null,x.hidden=!0,document.body.classList.remove("voyaging"),Object.assign(e.clock,a.clock),e.params.weather=a.weather,e.surge=a.surge,p.zoom=a.zoom,p.updateProjectionMatrix(),g(),a=null,A(!1),V&&document.fullscreenElement&&document.exitFullscreen().catch(()=>{}),V=!1)}function q(R){if(!n)return;if(o||(n==="orbit"?v+=R:t+=R),t>=Vn){T();return}const U=n==="orbit"?55.8+7.6*Math.sin(v*.063):t;s=kl(U,p.aspect),n==="orbit"&&(s.orbit.pitch=-9*ce,s.orbit.roll=(-9+4*Math.sin(v*.062))*ce,s.orbit.yaw=3*ce,s.orbit.range=(192+34*Math.cos(v*.15))*Math.max(1,1.14/p.aspect),s.orbit.altitude=560+60*Math.sin(v*.19),s.orbit.longitude=(31+3*Math.sin(v*.112))*ce),s.orbit.yaw+=r,s.orbit.pitch=fe(s.orbit.pitch+c,-1.54,1.54),s.orbit.zoom=l,e.clock.stellar=s.stellar*ce,e.clock.phase=s.phase*ce,e.surge=s.surge,k()}function _(R){if(!n||s.space)return;const{pos:U,center:j,segment:E,bank:B}=s;(E===1||E===2)&&(U.y+=R.islandY,j.y+=R.islandY),p.position.copy(U),p.lookAt(j),p.rotateY(-r),p.rotateX(c),p.rotateZ(B),p.zoom=(p.aspect<.9?.81:1.06)*l,p.updateProjectionMatrix(),p.updateMatrixWorld()}function I(R,U,j,E=null){return s?.space?(i??=Fs(e.low,e.params.seed),i.draw(R,U,j,e.o,p.aspect,n==="orbit"?v:t-43,s.orbit,E),!0):!1}function $(){h&&(h=!1,y.toBlob(R=>{if(!R)return;const U=document.createElement("a");U.href=URL.createObjectURL(R),U.download="sfera-"+new Date().toISOString().replace(/[:.]/g,"-")+".jpg",U.click(),setTimeout(()=>URL.revokeObjectURL(U.href),4e3)},"image/jpeg",.96))}function L(R){!n||n==="orbit"||(t=fe(R,0,Vn-.01),g(),q(0))}function D(){const{space:R,segment:U,phase:j,stellar:E}=s;if(n==="orbit"){T();return}if(R){S("orbit");return}T(),Object.assign(e.clock,{phase:j*ce,stellar:E*ce}),e.params.weather="clear",e.started=e.paused=!0,e.setTide(!0,!0),U===1||U===2?e.onIsland():(d.teleport(0),d.yaw=-.162,d.pitch=.007)}xt("#cinClose").onclick=T,w.onclick=D,u.onclick=()=>A(!o),P.onclick=()=>{const R=xt('[data-action="audio"]');R.click(),P.innerHTML=R.innerHTML},xt("#cinPhoto").onclick=()=>{h=!0};const F=xt("#cinFull");let V=!1;return document.fullscreenEnabled||(F.hidden=!0),F.onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():(await document.documentElement.requestFullscreen(),V=!0)}catch{F.hidden=!0}},m.forEach((R,U)=>R.onclick=()=>L(Qe[U][0])),window.addEventListener("keydown",R=>{e.vr?.session||!n||R.metaKey||R.ctrlKey||R.altKey||R.key!=="Tab"&&(R.target.matches("button")&&R.code==="Enter"||(R.stopImmediatePropagation(),R.preventDefault(),!R.repeat&&(R.code==="Escape"||R.code==="KeyX"?T():R.code==="Space"?A(!o):R.code==="KeyH"?x.classList.toggle("clean"):R.code==="KeyB"?h=!0:R.code==="KeyR"?g():R.code==="ArrowRight"?L(Qe[(s.segment+1)%Qe.length][0]):R.code==="ArrowLeft"?L(Qe[(s.segment+Qe.length-1)%Qe.length][0]):/^Digit[1-5]$/.test(R.code)&&L(Qe[Number(R.code.at(-1))-1][0]))))},!0),y.addEventListener("pointerdown",R=>{e.vr?.session||!n||f||(f={id:R.pointerId,x:R.clientX,y:R.clientY},y.setPointerCapture(f.id))}),y.addEventListener("pointermove",R=>{!n||R.pointerId!==f?.id||(r-=(R.clientX-f.x)*1.55/(innerHeight*l),c=fe(c+(R.clientY-f.y)*1.55/(innerHeight*l),-1.32,1.32),f.x=R.clientX,f.y=R.clientY)}),y.addEventListener("lostpointercapture",()=>{f=null}),y.addEventListener("dblclick",()=>{n&&g()}),y.addEventListener("wheel",R=>{n&&(R.preventDefault(),l=fe(l*Math.exp(-.00155*R.deltaY),.69,3.4))},{passive:!1}),{start:S,stop:T,seek:L,tick:q,aim:_,space:I,capture:$,orbitScene(){return i??=Fs(e.low,e.params.seed),i.scene},hold(){A(!o)},get active(){return!!n},get paused(){return!!n&&o},get inSpace(){return!!s?.space},get pose(){return s}}}const Hi=`
uniform float time,span,fall,surge,flow,wind;
uniform vec2 slope;
vec3 path(float t,float k,float id){
  float w=sin(id*23.+time*.53+t*16.)*.24+sin(id*3.-t*11.+time*.6)*.21;
  float z=t*fall*(1.87+.15*wind+w*.4+.14*id)+slope.y*span*t*t;
  float x=k*(2.+t*.74+.18*sin(t*13.2+time*1.3)*t)+slope.x*span*t*t+(w+.17*id)*t*2.6;
  x+=sign(k)*abs(k)*t*(.44*sin(k*35.+time*1.51+t*7.)+.42*sin(k*11.+3.*t-time*.44));
  z+=.44*t*sin(23.6*k+time*.83+12.*t);
  float down=span*t*t;
  float twist=surge*t*t*(3.-2.*t);
  x+=sin(8.4*t-time*.37+id*.46)*2.3*twist;
  z+=cos(8.4*t-time*.37+id*.46)*1.6*twist;
  return vec3(x,-down,z);
}`,Al=Hi+`
attribute float branch;
varying vec2 st;
varying vec3 world;
varying float vein;
void main(){
  float k=position.x,t=position.y;
  vec3 p=path(t,k,branch);
  p.z+=position.z*(.36+2.29*t);
  p.y+=sin(t*30.+time+branch)*.13*t;
  st=vec2(k*1.4,t*fall+.081*sin(k*39.)*t);
  vein=branch;
  world=(modelMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`,Pl=`
uniform float time,flow,fall,surge,sunlit,density;
uniform vec3 skyTint,ray;
uniform sampler2D spray;
varying vec2 st;
varying vec3 world;
varying float vein;
void main(){
  float t=st.y/fall;
  vec2 p=st*vec2(.27,.14)-vec2(vein,flow*.14);
  vec4 v=texture2D(spray,p*.42+vec2(.07*time,vein));
  p.x+=(v.r-.5)*(.02+.08*t);
  vec4 n=texture2D(spray,p*vec2(1.,.64));
  vec4 q=texture2D(spray,p*vec2(3.,1.63)+.21*n.ba);
  float a=n.r*.63+q.g*.37;
  float strand=texture2D(spray,p*vec2(.065,.039)+vec2(.003*time,.0)).r;
  float split=smoothstep(.29,.84,strand+.13*q.r+.1*cos(st.x*31.));
  float foam=smoothstep(.32,.89,a+.21*t-.28*v.b+.093*strand);
  float fade=1.-smoothstep(.18,1.18,t);
  float opacity=clamp(.24+fade*.65+foam*.25-.76*t*t-.32*abs(vein),.0,.95);
  opacity*=smoothstep(.12,.48,a+.26*fade);
  opacity*=mix(1.,.25+.69*split,smoothstep(.015,.3,t))*(.89-.34*abs(vein));
  vec3 eye=normalize(cameraPosition-world);
  vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
  normal=normalize(normal+.37*(q.rbg-.5));
  float shine=pow(abs(dot(reflect(-eye,normal),ray)),36.);
  vec3 clear=vec3(.007,.11,.17)+vec3(.013,.18,.28)*(1.-sunlit+surge);
  vec3 colour=mix(clear,vec3(.8,.955,1.)*(.32+.86*sunlit),foam);
  colour+=shine*sunlit*2.34+surge*vec3(.014,.63,.89)*smoothstep(.62,.94,q.r);
  colour*=.73+.43*strand;
  float wave=pow(.5+.5*sin(6.3*(st.y-flow)+sin(19.*st.x)+vein),9.);
  colour+=vec3(.43,.74,.91)*wave*(.28+.49*split);
  vec3 d=world-cameraPosition;
  colour=mix(skyTint,colour,exp(-density*density*dot(d,d)));
  gl_FragColor=vec4(colour,opacity);
  #include <colorspace_fragment>
}`,Tl=Hi+`
attribute vec4 seed;
varying vec2 v;
varying float glow;
varying float opacity;
uniform float sunlit;
void main(){
  v=uv*2.-1.;
  float age=fract(seed.x+flow/fall*(.68+.51*seed.w));
  float t=age;
  float fog=step(.69,seed.z);
  vec3 p=path(t,seed.y*2.-1.,(seed.z-.4)*3.);
  vec3 cone=vec3(cos(79.*seed.x),.6*seed.z,sin(79.*seed.x));
  p+=cone*t*t*(1.+seed.w*6.);
  p.x+=t*sin(age*9.+seed.w*23.+time)*(.18+1.71*fog);
  vec4 mv=modelViewMatrix*vec4(p,1.);
  float scale=mix(.022+.041*seed.z,(.52+1.27*age)*(.4+seed.w),fog);
  mv.xy+=v*scale*vec2(1.,mix(2.4,1.,fog));
  opacity=smoothstep(.03,.36,t)*(1.-smoothstep(.74,1.,t))*mix(.81,.072,fog);
  glow=(.15+sunlit+.45*surge)*mix(2.64,.53,fog);
  gl_Position=projectionMatrix*mv;
}`,Cl=`
varying vec2 v;
varying float glow,opacity;
void main(){
  float a=max(0.,1.-dot(v,v));
  gl_FragColor=vec4(vec3(.43,.91,1.)*glow,opacity*a*a);
  #include <colorspace_fragment>
}`;function ql(e,n,t){let o=137;const a=()=>(o=Math.imul(o,1664525)+1013904223>>>0)/4294967296,s=new Uint8Array(256*256*4);for(let P=0;P<s.length;P++)s[P]=a()*255;const i=new po(s,256,256);i.wrapS=i.wrapT=mo,i.generateMipmaps=i.needsUpdate=!0,i.minFilter=to,i.magFilter=qt;const r={spray:{value:i},slope:{value:new Ge},skyTint:{value:new oe},ray:{value:new J}};for(const P of["time","span","flow","surge","fall","wind","density","sunlit"])r[P]={value:0};const c=new Bt;e.add(c);const l=t?5:10,f=t?32:58,h=t?6:11,v=[],p=[],y=[];for(let P=0;P<l;P++){const C=P===0?0:a()*2-1,b=P===0?0:.84*C,z=P===0?1:.093+a()*.15,M=P===0?0:a()*.96-.48;for(let k=0;k<=f;k++)for(let g=0;g<=h;g++){const A=v.length/3;v.push(b+z*(2*g/h-1),k/f,M),p.push(C),k*g&&y.push(A-h-2,A-h-1,A,A,A-1,A-h-2)}}const d=new be;d.setAttribute("position",new ae(v,3)),d.setAttribute("branch",new ae(p,1)),d.setIndex(y);const x=new le(d,new Re({uniforms:r,vertexShader:Al,fragmentShader:Pl,transparent:!0,depthWrite:!1,side:Se,forceSinglePass:!0}));x.frustumCulled=!1;const m=new Qn().copy(new Qt(1,1));m.instanceCount=t?510:1840,m.setAttribute("seed",new Co(Float32Array.from({length:m.instanceCount*4},a),4));const u=new le(m,new Re({uniforms:r,vertexShader:Tl,fragmentShader:Cl,transparent:!0,depthWrite:!1,blending:Ct}));u.frustumCulled=!1,u.renderOrder=2,c.add(x,u);const w=n.height(-61,-95);return function(C,b){c.position.set(-61,C.islandY+.1,-105.12);const z=r;z.span.value=Math.max(4,c.position.y-w),z.time.value=C.time,z.flow.value+=b*(1-2.19*C.surge),z.surge.value=C.surge,z.wind.value=C.wind,z.slope.value.set(C.accel.x,C.accel.z).multiplyScalar(.46/Math.max(.64,-C.accel.y)),z.fall.value=Math.sqrt(2*z.span.value/Math.max(.85,-C.accel.y)),z.density.value=e.fog.density,z.skyTint.value.copy(C.fogColor),z.ray.value.copy(C.sun),z.sunlit.value=.14+.65*C.day+.25*C.planetGlow}}const{sin:_e,cos:ht,abs:an,PI:ns,hypot:sn,max:Xi,min:Yi}=Math,{lerp:Os,smoothstep:Vt}=ie,Zi=2*ns,he=(e=0,n=0,t=0)=>new J(e,n,t),je=e=>new oe(e),xe=(e,n,t=0)=>he(_e(e)*n,t,ht(e)*n),Ma=(e,n)=>{const t=sn((e+2)*.87,n)-7.1+.35*_e(1.15*e+.3*n)+.19*_e(n*1.9),o=an(e+.38*_e(n*.59)*(1-Vt(n,9,16)))-2.21-.48*(1-Vt(n,4,10));return Yi(t,Xi(2-n,o))};function Ll(e,n){function t(a){const s=e*(1+.054*_e(5*a+.1)+.038*_e(9*a-1)+.025*ht(17*a));return n&&ht(a)>.88?Os(19/ht(a),s,Vt(an(_e(a)),.17,.41)):s}function o(a,s){const i=.48*_e(a*.41+s*.07)+.25*ht(s*.82)+.14*_e(a+s*.92)+.09*ht(a*1.79-s*1.95),r=1.9*Xi(0,_e(a*.32-s*.15))**2;if(!n)return e*.063*(.72+i+r*.73);const c=Ma(a,s);return(Os(-.85,.4,Vt(c,-1.3,.43))+(.75+i+r)*Vt(c,.52,5.8))*Vt(sn(a-11,s-7),6.18,7.09)}return{height:o,rim:t}}const Ro=[3420230,4471371,5390677,7032658,8674643,9462611],ra=[1267779,2197344,4827243,12242279];class Rl{pos=[];col=[];signal=[];index=[];vertex(n,t,o=0){return this.pos.push(n.x,n.y,n.z),this.col.push(t.r,t.g,t.b),this.signal.push(o)-1}ring(n,t,o){const a=this.signal.length;for(let s=0;s<n;s++){if(o(Zi*s/n,s),t===null)continue;const i=(s+1)%n;this.index.push(t+s,a+s,a+i,t+s,a+i,t+i)}return a}geometry(){const n=new be;return n.setAttribute("position",new ae(this.pos,3)),n.setAttribute("color",new ae(this.col,3)),n.setAttribute("rock",new ae(this.signal,1)),n.setIndex(this.index),n.computeVertexNormals(),n}}function jl({main:e,large:n,radius:t,depth:o,random:a,low:s,height:i,rim:r,arch:c},l,f){const h=new Rl,v=e?s?112:180:n?s?44:68:28,p=e?s?29:46:n?10:5;let y=null;const d=je(12159832),x=je(2639433);for(let b=0;b<=p;b++)y=h.ring(v,y,z=>{const M=b/p*r(z),k=xe(z,M),{x:g,z:A}=k;k.y=i(g,A);const S=.54+.21*ht(g*1.7+A*.61)+.25*_e(A*.9-g),T=je(ra[0]).lerp(je(ra[3]),S**2);if(e){const q=Ma(g,A);T.lerp(d,1-Vt(q,.1,.93)),T.lerp(x,1-Vt(q,-1.2,.09)),T.lerp(je(5741410),.66*(1-Vt(sn(g-11,A-7),3,5)))}h.vertex(k,T.multiplyScalar(.7+a()*.35),e&&sn(g-11,A-7)<6.4?2:1)});const m=Array.from({length:v},()=>a());for(const[b,z,M]of[[.018,1.014,.78],[.095,.995,.61],[.122,.913,.44],[.158,.947,.85],[.27,.898,.87],[.312,.77,.47],[.346,.831,.81],[.5,.677,.71],[.546,.54,.42],[.65,.497,.83],[.74,.29,.61],[.85,.17,.46],[.98,0,.54]])y=h.ring(v,y,(k,g)=>{const A=(_e(k*14+.37)+.61*ht(k*23+2*b))*.5+.33*m[g],S=r(k),T=.089*ht(3*k+.8)+.046*_e(7*k)-.072*m[g],q=i(_e(k)*S,ht(k)*S),_=b*o*(.96+T),I=xe(k,S*z*(1+A*.16*Vt(b,0,.36)),q*(1-b)-_);I.x-=t*.18*b*b,e&&I.z>14&&an(I.x)<2.4&&(I.z=Yi(I.z,18.96)),z||I.set(-t*.18,-o,0);const $=je(Ro[1+Math.floor(3.7*m[g])]).multiplyScalar(M*(.69+.64*a()));$.lerp(je(ra[1]),.79*(1-Vt(b,0,.07))),h.vertex(I,$)});function u(b,z,M,k,g,A=!1,S=!1){const T=z.clone().normalize(),q=he(T.y,-T.x,0);q.lengthSq()<.001&&q.set(1,0,0),q.normalize();const _=T.clone().cross(q),I=S?5:6,$=a()*.86,L=(a()-.5)*M*.44,D=Array.from({length:I},()=>.81+.31*a());let F=null;const V=S?[[0,0,.2],[.04,.84,.46],[.67,1,1],[1,0,1.46]]:[[0,0,.45],[.08,.81,.59],[.28,1,.78],[.81,.93,.88],[.94,.78,1],[1,0,1.12]];for(const[R,U,j]of V)F=h.ring(I,F,(E,B)=>{const G=b.clone().addScaledVector(z,R);G.addScaledVector(q,U*M*ht($-E)*D[B]+L*R),G.addScaledVector(_,U*k*_e($-E)*D[B]),S||G.addScaledVector(z,U*.049*_e(E*5+$*19));const O=(A&&R>.9?je(ra[1+B%3]):g.clone()).multiplyScalar(j*(.8+a()*.38));h.vertex(G,O,S?-(.18+R):A&&R>.9?1:0)})}const w=e?62:n?39:14;for(let b=0;b<w;b++){const z=(b+a()*.7)*Zi/w,M=r(z)*(.82+.145*a()),k=xe(z,M);if(e&&(an(k.x)<4.85&&k.z>0||sn(k.x-11,k.z-7)<8.1))continue;const g=t*(.055+.085*a()),A=o*(.19+.45*a()),S=i(k.x,k.z);k.y=S+o*(.15*a()-.11);const T=k.clone().multiplyScalar(.73+a()*.22);if(T.y=k.y-A,u(T,k.clone().sub(T),g,g*.78,je(Ro[b%6]),!0),n)for(let q=0;q<(s?1:3);q++){const _=xe(z+(a()-.5)*.126,M*.94,k.y-A*(.3+a()*.59));u(_,xe(z,g*.42,A*.36),g*.51,g*.46,je(Ro[(b+q)%6]))}}if(c){const b=e?7.35:t*.305,z=e?he(.56,0,-.828):he(.94,0,-.341),M=e?he(-10.35,-1.4,-8.68):he(0,-1,-t*.18),k=he(-z.z,0,z.x),g=S=>M.clone().addScaledVector(z,b*ht(S)).add(he(0,b*1.48*_e(S),0)),A=s?19:29;for(let S=0;S<A;S++){const T=ns*S/A,q=ns*(S+1)/A,_=b*(.205+.29*an(ht(T))**4+.061*_e(S*3.2)**2),I=g(T-.085),$=g(q+.085);u(I,$.sub(I),_,_*1.3,je(Ro[1+S%4]),S>9&&S<18);const L=g(T).addScaledVector(k,_*(.65+.31*a())),D=he(.34,_*(.57+.8*a()),.24);if(u(L,D,_*.59,_*.53,je(Ro[S%5]),!0),e&&S%3){const F=L.clone().addScaledVector(k,_*.35).addScaledVector(z,_*(a()-.5)),V=he(.11,-_*(.22+.98*a()),.18);u(F,V,_*.24,_*.34,je(Ro[2+S%4]))}}}const P=e?26:n?18:6;for(let b=0;b<P;b++){const z=b*2.4,M=.11+a()*.61,k=xe(z,M*t,-o*(.84-.72*M)),g=je(b%4?1748399:6709456);for(let A=0;A<(b%3?1:3);A++){const S=o*(.14+a()*.16)/(A+1);u(k,xe(z+A*.81,S*(.31+a()*.66),-S),S*.155,S*.178,g,!1,!0)}}if(e)for(let b=0;b<540;b++){const z=19*Math.sqrt(a()),M=xe(b*2.4,z);if(an(Ma(M.x,M.z)-.29)>.85||sn(M.x-11,M.z-7)<5.8||M.z>17)continue;const k=.11+a()**2*.52;M.y=i(M.x,M.z)-k*.49,u(M,he(.1,k,.03),k*.89,k*.69,je(Ro[b%6]))}const C=new le(h.geometry(),f);C.castShadow=C.receiveShadow=n,l.add(C)}class qa extends le{constructor(n,t={}){super(n),this.isReflector=!0,this.type="Reflector",this.forceUpdate=!1,this.camera=new wn;const o=this,a=t.color!==void 0?new oe(t.color):new oe(8355711),s=t.textureWidth||512,i=t.textureHeight||512,r=t.clipBias||0,c=t.shader||qa.ReflectorShader,l=t.multisample!==void 0?t.multisample:4,f=new Ai,h=new J,v=new J,p=new J,y=new Je,d=new J(0,0,-1),x=new lo,m=new J,u=new J,w=new lo,P=new Je,C=this.camera,b=new Xo(s,i,{samples:l,type:Hn}),z=new Re({name:c.name!==void 0?c.name:"unspecified",uniforms:Pi.clone(c.uniforms),fragmentShader:c.fragmentShader,vertexShader:c.vertexShader});z.uniforms.tDiffuse.value=b.texture,z.uniforms.color.value=a,z.uniforms.textureMatrix.value=P,this.material=z,this.onBeforeRender=function(M,k,g){if(v.setFromMatrixPosition(o.matrixWorld),p.setFromMatrixPosition(g.matrixWorld),y.extractRotation(o.matrixWorld),h.set(0,0,1),h.applyMatrix4(y),m.subVectors(v,p),m.dot(h)>0===!0&&this.forceUpdate===!1)return;m.reflect(h).negate(),m.add(v),y.extractRotation(g.matrixWorld),d.set(0,0,-1),d.applyMatrix4(y),d.add(p),u.subVectors(v,d),u.reflect(h).negate(),u.add(v),C.position.copy(m),C.up.set(0,1,0),C.up.applyMatrix4(y),C.up.reflect(h),C.lookAt(u),C.far=g.far,C.updateMatrixWorld(),C.projectionMatrix.copy(g.projectionMatrix),P.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),P.multiply(C.projectionMatrix),P.multiply(C.matrixWorldInverse),P.multiply(o.matrixWorld),f.setFromNormalAndCoplanarPoint(h,v),f.applyMatrix4(C.matrixWorldInverse),x.set(f.normal.x,f.normal.y,f.normal.z,f.constant);const S=C.projectionMatrix;w.x=(Math.sign(x.x)+S.elements[8])/S.elements[0],w.y=(Math.sign(x.y)+S.elements[9])/S.elements[5],w.z=-1,w.w=(1+S.elements[10])/S.elements[14],x.multiplyScalar(2/x.dot(w)),S.elements[2]=x.x,S.elements[6]=x.y,S.elements[10]=x.z+1-r,S.elements[14]=x.w,o.visible=!1;const T=M.getRenderTarget(),q=M.xr.enabled,_=M.shadowMap.autoUpdate;M.xr.enabled=!1,M.shadowMap.autoUpdate=!1,M.setRenderTarget(b),M.state.buffers.depth.setMask(!0),M.autoClear===!1&&M.clear(),M.render(k,C),M.xr.enabled=q,M.shadowMap.autoUpdate=_,M.setRenderTarget(T);const I=g.viewport;I!==void 0&&M.state.viewport(I),o.visible=!0,this.forceUpdate=!1},this.getRenderTarget=function(){return b},this.dispose=function(){b.dispose(),o.material.dispose()}}}qa.ReflectorShader={name:"ReflectorShader",uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},vertexShader:`
		uniform mat4 textureMatrix;
		varying vec4 vUv;

		#include <common>
		#include <logdepthbuf_pars_vertex>

		void main() {

			vUv = textureMatrix * vec4( position, 1.0 );

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

			#include <logdepthbuf_vertex>

		}`,fragmentShader:`
		uniform vec3 color;
		uniform sampler2D tDiffuse;
		varying vec4 vUv;

		#include <logdepthbuf_pars_fragment>

		float blendOverlay( float base, float blend ) {

			return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );

		}

		vec3 blendOverlay( vec3 base, vec3 blend ) {

			return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );

		}

		void main() {

			#include <logdepthbuf_fragment>

			vec4 base = texture2DProj( tDiffuse, vUv );
			gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};function $l(e,n,t){const o=new Qt(25,29);o.translate(-2,-4.5,0);const a=new qa(o,{textureWidth:t?288:512,textureHeight:t?192:352,multisample:0,clipBias:25e-5,shader:{uniforms:{tDiffuse:{value:null},color:{value:null},textureMatrix:{value:null},mirror:{value:0},current:{value:0},sun:{value:new J},giant:{value:new J},tint:{value:new oe},air:{value:new oe},density:{value:0}},vertexShader:`
        varying vec3 p,world;
        varying vec4 reflected;
        uniform mat4 textureMatrix;
        void main(){
          p=vec3(position.x,0.,-position.y);
          reflected=textureMatrix*vec4(position,1.);
          world=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        }`,fragmentShader:`
        uniform vec3 sun,giant,tint,air;
        uniform float density,clock,surge,day,mirror,current;
        varying vec3 p,world;
        varying vec4 reflected;
        uniform sampler2D tDiffuse,grain;
        void main(){
          float shore=length((p.xz+vec2(2.,0.))*vec2(.87,1.))-7.1+
            .35*sin(1.15*p.x+.3*p.z)+.19*sin(p.y+1.9*p.z);
          float arm=abs(p.x+.38*sin(p.z*.59)*(1.-smoothstep(9.,16.,p.z)))-2.21-.48*(1.-smoothstep(4.,10.,p.z));
          float edge=min(shore,max(2.-p.z,arm));
          if(edge>.35||p.z>18.5&&abs(p.x)>2.)discard;
          float stream=smoothstep(2.,14.,p.z);
          vec2 flow=p.xz*vec2(.14,.141-.12*stream)-vec2(.013*clock,.042*clock+stream*.079*current);
          vec4 a=texture2D(grain,flow);
          vec4 b=texture2D(grain,p.xz*.33+vec2(clock*.034,-clock*.058));
          vec2 slope=(a.rg-.5)*.14+(b.rg-.5)*.077;
          vec3 n=normalize(vec3(slope.x,1.,slope.y));
          vec3 eye=normalize(cameraPosition-world);
          vec3 ray=reflect(-eye,n);
          float fresnel=pow(max(0.,1.-dot(n,eye)),4.);
          float wisp=pow(max(0.,dot(giant,ray)),17.);
          vec3 sky=air*vec3(.28,.61,.72)*(.96-.36*ray.y)+wisp*vec3(.44,.224,.06);
          if(mirror>.5){
            vec2 uv=reflected.xy/reflected.w+slope*.16;
            sky=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
          }
          float shallows=smoothstep(-2.9,.13,edge+.37*(a.a-.5));
          vec3 lagoon=mix(vec3(.009,.164,.183),vec3(.06,.57,.45),shallows)*(.1+day*.9);
          float cell=smoothstep(.0,.18,abs(a.a-b.a));
          lagoon+=(1.-cell)*vec3(.038,.092,.059)*(.26+day*.7)*(.27+shallows);
          float glitter=max(0.,dot(ray,sun));
          vec3 col=mix(lagoon,sky,.26+.71*fresnel);
          col+=tint*(pow(glitter,760.)*6.1+pow(glitter,62.)*.46);
          float froth=smoothstep(-.32,.21,edge+.34*(b.b-.5));
          froth+=smoothstep(14.,19.,p.z)*smoothstep(.37,.77,a.a);
          col+=vec3(.07,.73,.82)*(.14+.47*surge+.18*(1.-day))*(1.-cell)*(.137+froth);
          col=mix(col,vec3(.74,.94,.92)*(.1+.91*day),clamp(froth*b.a,0.,1.));
          vec3 d=cameraPosition-world;
          col=mix(air,col,exp(-density*density*dot(d,d)));
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`}}),s=a.material.uniforms;Object.assign(s,n),a.name="Озеро над облаками",a.rotation.x=-Math.PI/2,a.position.y=.1,e.add(a);const i=a.onBeforeRender,r=new wn;let c=0;return t&&(a.getRenderTarget().texture.type=Ti),a.onBeforeRender=function(l,f,h){if(s.mirror.value=0,h.position.distanceTo(e.position)>34||h.position.y<=e.position.y+.13){c=0;return}!t&&!l.extensions.has("EXT_color_buffer_float")||(h.viewport?(r.copy(h),r.projectionMatrix.elements[8]*=-1,i.call(this,l,f,r),c=0):c?c--:(i.call(this,l,f,h),c=t?2:0),s.mirror.value=1)},(l,f)=>{s.current.value+=f*(1-2.19*n.surge.value),l.sun&&s.sun.value.copy(l.sun),l.planet&&s.giant.value.copy(l.planet),l.starTint&&s.tint.value.copy(l.starTint).multiplyScalar(l.direct*l.sunlight),l.fogColor&&s.air.value.copy(l.fogColor),s.density.value=e.parent.fog?.density??0}}const ot=[["Озеро Рассвета",0,8,4,6.7],["Станция «Маяк»",8.7,-10.9,25,-1],["Базальтовая арка",-24,-14,-62,5],["Западный пост",-59,-49,-48,-6],["Красная роща",38,-40,16,6],["Восточный отвес",59,49,-5,-23],["Южные заводи",22,75,175,-5],["Каменные иглы",-74,26,-115,7],["Фонарный лес",-44,49,0,1],["Лунная поляна",52,-78,0,-9],["Приливный сад",-14.6,-17.6,-3,2],["Перрон «Долина»",-1.6,-37,66,3],["Гейзерное поле",-25.6,11.6,-56,6]],Ws=new J(0,1,0),Ns=new Ft,Dl=new bn;function Vl(e,n,t,o,a,s,i,r=null){const c=new Set,l={pos:new J,vel:new J,yaw:0,pitch:0,grounded:!0,stick:{x:0,y:0},keys:c,moving:!1,wet:!1,lean:0,jump:!1,immersion:0,steps:0},f=[],h=t.height,v=(V,R,U)=>Math.max(h(V,R),r?r(V,R,U):-1/0);let p=0,y=0,d=!1,x=1.67;function m(){l.ride=null,l.onLeave?.(),l.onLeave=null,x=1.67,y=0,l.grounded=!0,l.flight=null,l.jump=!1,l.vel.set(0,0,0)}function u(V){const[,R,U,j,E]=ot[V];w(R,v(R,U,h(R,U)+.6),U),l.yaw=(j+(!V&&n.aspect<.9?5:0))*ce,l.pitch=E*ce}function w(V,R,U){l.ride&&m(),l.pos.set(V,R,U),l.vel.set(0,0,0),l.grounded=!0,l.jump=!1,l.flight=null,x=1.67,y=0}function P(V,R,U){if(l.ride||Math.hypot(V,U)>429.65||o.levelAt(V,U)>R+.18)return!1;for(const j of a)if((j.top===void 0||j.top>R)&&Math.hypot(j.x-V,j.z-U)<j.r+.32)return!1;return Math.max(Math.abs(v(V-.3,U,R)-R),Math.abs(v(V+.3,U,R)-R),Math.abs(v(V,U-.3,R)-R),Math.abs(v(V,U+.3,R)-R))<.26}u(0);function C(V,R){l.pitch=fe(l.pitch-R,-1.47,1.47),l.yaw+=V}const b=(...V)=>+V.some(R=>c.has(R));function z(){return{x:b("KeyD")-b("KeyA")+l.stick.x,z:b("KeyW")-b("KeyS")-l.stick.y}}function M(V,R=l.lean){const U=V.clone().normalize().applyAxisAngle(Pt,-R);l.yaw=Math.atan2(U.x,-U.z),l.pitch=fe(Math.asin(fe(U.y,-1,1)),-1.47,1.47)}function k(){if(f.length===10){const j=f.shift();e.remove(j.mesh)}const V=new Bt,R=new le(g,A);R.castShadow=!0,V.add(R);for(let j=0;j<2;j++){const E=new le(S,T);E.rotation.x=j*Math.PI/2,V.add(E)}const U=n.getWorldDirection(new J);V.position.copy(n.position).addScaledVector(U,.65),V.position.y-=.15,U.multiplyScalar(10).add(l.vel).addScaledVector(Ws,2.8),e.add(V),f.push({mesh:V,velocity:U,wet:!1}),i("throw")}const g=new Ci(.126,2),A=new vt({color:16474898}),S=new us(.123,.009,5,22),T=new Ze({color:16775335}),q=new J,_=new J;function I(V,R,U,j,E,B){let G=-1/0;for(const O of a){const N=V.x-O.x,X=V.z-O.z,K=O.r+U;if(Math.abs(N)>K||Math.abs(X)>K)continue;const Z=Math.hypot(N,X);Z>=K||O.top!==void 0&&B>=O.top-.001&&(Z<O.r+.3*U&&(G=Math.max(G,O.top)),E>=O.top||Z<O.r+.3*U)||Z!==0&&(q.set(N/Z,0,X/Z),V.addScaledVector(q,K-Z),R.addScaledVector(q,-(1+j)*Math.min(R.dot(q),0)))}return G}function $(V,R,U){const{mesh:j,velocity:E}=V,B=j.position,G=B.y-.126;E.addScaledVector(R.accel,U),E.addScaledVector(_.crossVectors(Pt,E),2*R.spinRate*U),B.addScaledVector(E,U);const O=I(B,E,.126,.44,B.y-.126,G),N=r?r(B.x,B.z,G-.3):-1/0,X=Math.max(h(B.x,B.z),N),K=Math.max(O,X)+.126,Z=o.levelAt(B.x,B.z),H=Z>B.y;if(H&&!V.wet&&o.splash(B.x,B.z,R.time,9),V.wet=H,H&&(E.multiplyScalar(Math.exp(-3.1*U)),E.addScaledVector(R.accel,-fe((Z-B.y)*16,0,2)*U)),B.y<K){B.y=K,O>=X||N>=X?q.copy(Ws):q.set(h(B.x-.06,B.z)-h(B.x+.06,B.z),.12,h(B.x,B.z-.06)-h(B.x,B.z+.06)).normalize();const Q=E.dot(q);Q<0&&E.addScaledVector(q,-(Q<-.38?1.54:1)*Q);const Y=E.length();E.multiplyScalar(Math.max(0,1-U*(.47+.038*R.weight/Math.max(.001,Y))))}j.rotation.z-=E.x*U*6,j.rotation.x+=E.z*U*6}function L(V,R){const{pos:U,vel:j,yaw:E}=l,{stick:B}=l;C((b("ArrowRight")-b("ArrowLeft"))*R*1.55,(b("ArrowDown")-b("ArrowUp"))*R);const{x:G,z:O}=z(),N=Math.max(1,Math.hypot(G,O)),X=o.levelAt(U.x,U.z),K=X-U.y,Z=K>.045;Z&&!l.wet&&(o.splash(U.x,U.z,V.time,10),i("splash")),l.wet=Z;const H=b("ShiftLeft","ShiftRight")||Math.hypot(B.x,B.y)>.84,Q=fe(Math.sqrt(V.weight/4.2),.67,1.32),ee=(Z?2.4:(H?7.2:3.55)*Q)/N,te=(Math.sin(E)*O+Math.cos(E)*G)*ee,re=(Math.sin(E)*G-Math.cos(E)*O)*ee;l.moving=Math.hypot(te,re)>.12,l.jump&&l.grounded&&(j.y=Z?2.7:4.15,l.grounded=!1,l.flight={y:U.y,peak:0,elapsed:0},i("jump")),l.jump=!1;const ve=U.y;if(l.grounded?(j.x=ie.damp(j.x,te,13,R),j.z=ie.damp(j.z,re,13,R)):(U.addScaledVector(V.accel,-.5*R*R),j.addScaledVector(V.accel,R),j.addScaledVector(_.crossVectors(Pt,j),2*V.spinRate*R),l.moving&&(j.x=ie.damp(j.x,te,.55,R),j.z=ie.damp(j.z,re,.55,R))),U.addScaledVector(j,R),V.islandY&&ve>V.islandY-.8){const we=U.x+50,lt=U.z+117,gt=Math.hypot(we,lt);if(gt>4.28&&gt<6){U.x=-50+we*4.28/gt,U.z=-117+lt*4.28/gt;const oo=Math.max(0,we*j.x+lt*j.z)/(gt*gt);j.x-=we*oo,j.z-=lt*oo}}const Ae=I(U,j,.31,0,U.y,ve);l.flight&&(l.flight.peak=Math.max(l.flight.peak,U.y-l.flight.y),l.flight.elapsed+=R);let Pe=Math.hypot(U.x,U.z);Pe>430?(U.x*=430/Pe,U.z*=430/Pe,d||s("Граница долины · M — карта"),d=!0):Pe<425&&(d=!1);const ye=Math.max(Ae,v(U.x,U.z,Math.max(U.y,ve)),o.levelAt(U.x,U.z)-1.09);if(l.grounded&&U.y-ye>.2&&(l.grounded=!1),U.y<=ye||l.grounded){if(!l.grounded&&j.y<-.65&&(y=Math.min(.23,-j.y*.034),i(Z?"splash":"step")),l.flight){const we=lt=>lt.toFixed(2).replace(".",",");s("Прыжок ↑ "+we(l.flight.peak)+" м · "+we(l.flight.elapsed)+" с"),l.flight=null}l.grounded&&ye-U.y>.16&&(x-=ye-U.y),U.y=ye,j.y=0,l.grounded=!0}l.grounded&&l.moving&&(p+=R*Q*(H?3.05:1.86),Math.floor(p)>l.steps&&(i(Z?"splash":"step"),Z&&o.splash(U.x,U.z,V.time),l.steps=Math.floor(p))),y*=Math.exp(-10*R),l.immersion=fe(K,0,1);for(const we of f)$(we,V,R)}function D(V,R){const U=Math.max(1,Math.ceil(R*100));if(l.ride){C((b("ArrowRight")-b("ArrowLeft"))*R*1.55,(b("ArrowDown")-b("ArrowUp"))*R),l.ride(R),l.moving=l.wet=l.jump=!1,l.immersion=0;for(let B=0;B<U;B++)for(const G of f)$(G,V,R/U)}else for(let B=0;B<U;B++)L(V,R/U);const j=V.angle*V.tilt;l.lean=R===0?j:ie.damp(l.lean,j,4,R);const E=l.grounded&&l.moving?Math.sin(p*2*Math.PI)*.034:0;x=ie.damp(x,1.67+E-y,23,R),n.position.copy(l.pos),n.position.y+=x,F()}function F(){Ns.setFromAxisAngle(Pt,l.lean),n.quaternion.setFromEuler(Dl.set(l.pitch,-l.yaw,0,"YXZ")).premultiply(Ns),n.updateMatrixWorld()}return Object.assign(l,{look:C,aim:M,orient:F,update:D,teleport:u,toss:k,probes:f,intent:z,dismount:m,under:v,canLand:P,landAt:w})}const Ce=J,It=oe,dt=Math.PI*2,Tt=2.39996323,Xe=(e,n,t)=>new Ce(Math.sin(e)*n,t,Math.cos(e)*n),as=(e,n,t,o)=>(e-t)**2+(n-o)**2,zn=new vs;function Ki(e,n,t,o,a,s,i=a,r=0){return zn.position.set(e,n,t),zn.scale.set(a,s,i),zn.rotation.set(0,o,r,"YXZ"),zn.updateMatrix(),zn.matrix}const Ji=new WeakMap;function _l(e,n){const t=n.filter(o=>o.id==="bell"||o.id==="lantern");Ji.set(e,t)}function As(e){e.vertexShader=`attribute vec2 vein; varying vec2 leaf;
`+e.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
leaf=vein;`),e.fragmentShader=`varying vec2 leaf;
`+e.fragmentShader.replace("#include <lights_lambert_fragment>",`
    float u=abs(leaf.x);
    float t=leaf.y;
    float phase=14.*t-2.25*u+u*u+.14*sin(t*24.+u);
    float aa=1.-smoothstep(.14,.57,fwidth(phase));
    float softness=max(fwidth(u),.003);
    if(u<1.1) {
      float rim=smoothstep(.92-softness,.99+softness,u);
      float rib=1.-smoothstep(0.,.042+softness,u);
      float fibres=(1.-smoothstep(.025,.14,abs(fract(phase)-.5)))*aa;
      float sideVein=sin(phase*6.283)*aa;
      float detail=1.+.22*fibres+.058*sideVein+.33*rib+.48*rim;
      vec3 eye=normalize(vViewPosition);
      vec3 N=faceforward(normal,-eye,normal);
      float edge=pow(max(0.,1.-dot(N,eye)),3.);
      diffuseColor.rgb*=detail;
      #if NUM_DIR_LIGHTS > 0
        vec3 beam=directionalLights[0].direction;
        float back=max(0.,dot(-N,beam));
        float forward=pow(max(0.,dot(-eye,beam)),4.);
        float wax=pow(max(0.,dot(reflect(-beam,N),eye)),28.);
        float transmission=(.064+.16*forward)*back+.043*edge;
        vec3 light=directionalLights[0].color;
        totalEmissiveRadiance+=light*(vec3(1.35,1.,.58)*diffuseColor.rgb*transmission+
          vec3(.024,.032,.028)*(wax+.35*edge));
      #endif
      totalEmissiveRadiance+=diffuseColor.rgb*(rim*.19+rib*.06+.05*fibres)*(.12+t);
    }else if(u<5.5){
      // Bark fibres run along the stem from root to fork as it sways.
      float bark=6.283*(leaf.x*4.+.21*sin(12.*t+leaf.x*6.283)+.13*sin(28.*t));
      diffuseColor.rgb*=.89+.14*sin(bark)+.08*sin(2.*bark+7.*t);
    }
    #include <lights_lambert_fragment>`)}function Hs(e,n=!1){const t=new Ot({vertexColors:!0,side:Se});return n&&(t.defines={GLOWING_GRASS:1}),t.onBeforeCompile=o=>{Object.assign(o.uniforms,e),n||As(o),o.vertexShader=`uniform float gustTime,windSpeed,load,grassRange; uniform vec3 fall; uniform vec2 breeze;
      #ifdef GLOWING_GRASS
        attribute vec2 soilLight;
        varying vec2 glow;
      #endif
      attribute vec2 growth; varying float lightPod;
`+o.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vec3 p = (instanceMatrix * vec4(position,1.)).xyz;
      float wave = dot(p.xz,vec2(.77,.34)) - gustTime;
      float sway = sin(wave) + .35*sin(wave*2.1 + p.z);
      vec3 flex = vec3(breeze.x,.0,breeze.y)*.035*(.62+.53*sway);
      flex -= vec3(fall.x,0.,fall.z)*1.82;
      float f = growth.x;
      flex.y -= .19*dot(flex,flex) + load;
      // Invert rotation only. The instance scale also scales the deflection.
      mat3 R = mat3(normalize(instanceMatrix[0].xyz),
                    normalize(instanceMatrix[1].xyz),
                    normalize(instanceMatrix[2].xyz));
      transformed += transpose(R)*flex*f;
      if(growth.y < 0.){
        float dist = length(p.xz - cameraPosition.xz);
        transformed.y = mix(transformed.y,-.36,smoothstep(grassRange-7.,grassRange,dist));
      }
      #ifdef GLOWING_GRASS
        glow = soilLight * clamp(.18+1.62*position.y,0.,1.);
      #endif
      lightPod = max(0.,growth.y);`),o.fragmentShader=`
      #ifdef GLOWING_GRASS
        varying vec2 glow;
      #endif
      varying float lightPod; uniform float daylight;
      `+o.fragmentShader.replace("#include <normal_fragment_maps>",`
        #include <normal_fragment_maps>
        // Thin leaves admit light from both sides.
        normal *= faceDirection;
        #ifdef GLOWING_GRASS
          vec3 ambient = vec3(.078,.022,.004)*glow.x + vec3(.002,.043,.096)*glow.y;
          totalEmissiveRadiance += ambient*(.24+diffuseColor.g)*(1.-smoothstep(.07,.7,daylight));
        #endif
        totalEmissiveRadiance += diffuseColor.rgb*(daylight*.083 + lightPod*(1.73-daylight*1.54));`)},t}class Ko{pos=[];colors=[];shape=[];vein=[];indices=[];ns=[];vertex(n,t,o=0,a=0,s=null){return this.pos.push(n.x,n.y,n.z),this.colors.push(t.r,t.g,t.b),this.shape.push(o,a),this.vein.push(8,0),this.ns.push(s),this.ns.length-1}pigment(n,t,o){this.vein[n*2]=t,this.vein[n*2+1]=o}quad(n,t,o,a){this.indices.push(n,t,o,o,a,n)}stem(n,t,o,a,s,i,r=4,c=5,l=0,f=0){const h=new ea(n,t,o),v=new Ce(1,.3,.05),p=new Ce;for(let y=0;y<=r;y++){const d=y/r,x=h.getPoint(d),m=h.getTangent(d);p.crossVectors(m,v).normalize(),v.crossVectors(p,m).normalize();const u=a*(1-d)+s*d,w=new It(i).multiplyScalar(.65+.54*d),P=this.ns.length;for(let C=0;C<c;C++){const b=dt*C/c,z=x.clone().addScaledVector(v,u*Math.cos(b)).addScaledVector(p,u*Math.sin(b)),M=this.vertex(z,w,l*d*d,f);a>.078&&!f&&this.pigment(M,2+2*C/c,d);const k=P+(C+1)%c;y>0&&this.quad(M-c,k-c,k,M),C>=2&&y===r&&s>.057&&this.indices.push(P,M-1,M)}}}leaf(n,t,o,a,s,i,r,c,l,f=4,h=.2,v=0){const p=Xe(t+Math.PI/2,1,0);for(let y=0;y<=f;y++){const d=y/f,x=i*(.006+Math.pow(Math.sin(Math.PI*d),.79))*(1.1-.23*d),m=Xe(t,2*s*d-a,o).normalize(),u=.38*Math.sin(3*t+1.1)*d*d,w=p.clone().addScaledVector(m,u).normalize();m.addScaledVector(p,-u).normalize();const P=n.clone().add(Xe(t,o*d,a*d-s*d*d));P.addScaledVector(p,i*.32*d*d*Math.cos(4*t));const C=new It(r).lerp(new It(c),.6*d*d+.4*d),b=this.vertex(P.clone().addScaledVector(w,-x),C,l*d*d,v*d,m.clone().addScaledVector(w,-.86*h).normalize());this.vertex(P.clone().addScaledVector(m,x*h*.77),C.clone().multiplyScalar(1.31),l*d*d,v*d,m),this.vertex(P.clone().addScaledVector(w,x),C.clone().multiplyScalar(.87),l*d*d,v*d,m.clone().addScaledVector(w,.86*h).normalize());for(let z=-1;z<=1;z++)this.pigment(b+1+z,z,d);y>0&&(this.quad(b-3,b-2,b+1,b),this.quad(b-2,b-1,b+2,b+1))}}make(){const n=new be;n.setAttribute("position",new ae(this.pos,3)),n.setAttribute("color",new ae(this.colors,3)),n.setAttribute("growth",new ae(this.shape,2)),n.setAttribute("vein",new ae(this.vein,2)),n.setIndex(this.indices),n.computeVertexNormals();const t=n.attributes.normal;return this.ns.forEach((o,a)=>{o&&t.setXYZ(a,o.x,o.y,o.z)}),n}}function Il(e,n,t,o){const a=new Ko,s=n?5650231:5456192,i=new Ce(0,-.38,0),r=new Ce(-.56,1.35,.13),c=new Ce(.04,2.75,.1);if(a.stem(i,r,c,.4,.18,s,t?3:8,t?5:8),!t)for(let f=0;f<8;f++){const h=f*Tt;a.stem(new Ce(-.18,.82,.03),Xe(h,.51,.07),Xe(h,.76+e()*.61,-.18),.19,.05,s,3)}const l=t?5:7;for(let f=0;f<l;f++){const h=Tt*f,v=f===0?.18:1.34+e()*.88,p=(f===0?5.8:4.65)+e()*.61-.21*v,y=Xe(h,v*.65,p-1.04).add(new Ce(.46,0,.13)),d=c.clone().add(new Ce(-.03,-e()*.47,0)),x=Xe(h,v*.51,2.73).add(new Ce(.44,0,.13));a.stem(d,x,y,.174,.084,s,t?1:4,t?3:5);for(let m=0;m<(t?1:2);m++){const u=y.clone().add(Xe(h+m*2.04,.45+e()*.76,1.04-m*.46));a.stem(y,y.clone().lerp(u,.76).add(new Ce(0,-.37,0)),u,.112,.029,s,t?1:3,t?3:4);const w=n?7476274:737860,P=n?[16756296,16139294,16765781]:[9164429,8702072,3529916],C=t?7:14;for(let b=0;b<C;b++){const z=b/C,M=(t?2.14:1.53)*(.68+.41*e())*(1-.32*z),k=.48+.39*e()+.91*z;a.leaf(u,h+b*Tt,M,k,k*(1.26-z*.56),M*(t?.37:.225),w,P[(f+b)%3],.46*M,t?2:o?4:5,.52)}if(!t)for(let b=0;b<4;b++){const z=u.clone().add(Xe(b*Tt,.32+e()*.36,-e()*.86-.16));a.stem(u,u.clone().lerp(z,.75).add(new Ce(.12,0,0)),z,.02,.01,s,2,3);const M=z.clone().add(new Ce(0,-.066,0));a.stem(z,z,M,.01,.061,12802873,1,o?3:5,0,.35),a.stem(M,M.clone().add(new Ce(0,-.077,0)),z.clone().add(new Ce(0,-.21,0)),.061,.004,n?16759616:16741973,1,o?3:5,0,.74)}}}return a.make()}function El(e,n,t){const o=new Ko,a=new Ce(0,-.08,0),s=t?6:13;for(let i=0;i<s;i++){const r=i/s,c=n?[16491091,16741197,16764254]:[6021821,9035443,12837749];o.leaf(a,Tt*i,.69-.38*r,1.06+.27*r+.17*e(),.89-.68*r,.114+.03*e(),n?7284537:472643,c[i%3],.57,t?2:6,.56,.21)}return o.make()}function Xs(e,n){const t=new Ko,o=new Ce(0,-.07,0);for(let a=0;a<(n?2:3);a++){const s=Xe(a*Tt,.11+a*.06,1-a*.18),i=s.clone().multiplyScalar(.5).add(new Ce(.14,0,.04));t.stem(o,i,s,.014,.008,7178559,3,3,.72);const r=n?5:8;for(let c=0;c<r;c++){const l=c*dt/r+a,f=c%2;t.leaf(s,l,.172-.056*f,.19+.062*f,.145-.044*f,.059,e?12198204:4272773,e?f?16768355:16742197:f?16759797:8444927,0,n?2:3,.53,.37)}for(let c=0;c<(n?1:3);c++){const l=s.clone().add(Xe(c*Tt,.033,.134+.035*c));t.stem(s,s,l,.01,.004,16752195,1,3,0,.42),t.stem(l,l,l.clone().add(new Ce(0,.042,0)),.021,.004,16773017,1,4,0,1.34)}t.leaf(o,a*Tt,.21,.97,.56,.052,1462331,11722611,.21,3)}for(let a=0;a<t.ns.length;a++)t.shape[a*2]=.71*Math.max(0,t.pos[3*a+1])**2;return t.make()}function Fl(e,n){const t=new Ko,o=new Ce(0,1,0);for(let a=0;a<(n?6:10);a++){const s=a*Tt,i=.37+e()*.43,r=.018+e()*.012,c=.13+e()*.19,l=Xe(e()*dt,e()*.31,-.105),f=Xe(s+1.57,r,0),h=Xe(s,.24,1).normalize(),v=new It().setScalar(.22),p=new It().setScalar(.77),y=t.vertex(l.clone().sub(f),v,0,0,o);if(t.vertex(l.clone().add(f),v,0,0,o),!n){const x=l.clone().add(Xe(s,.26*c,.67*i));t.vertex(x.clone().addScaledVector(f,.71),p,.14*i,0,h),t.vertex(x.clone().addScaledVector(f,-.71),p,.14*i,0,h),t.quad(y,y+1,y+2,y+3)}const d=t.vertex(l.clone().add(Xe(s,c,i)),new It(1.49,1.27,1.14),.7*i,0,h);t.indices.push(d-2,d-1,d)}for(let a=1;a<t.shape.length;a+=2)t.shape[a]=-1;return t.make()}function Ul(e,n){const t=new ba(1,n),o=t.attributes.position,a=[],s=e()*4;for(let i=0;i<o.count;i++){let r=o.getX(i),c=o.getY(i),l=o.getZ(i);const f=.89+.138*Math.sin(r*13+s)*Math.cos(l*7-2.5*c),h=.9+.16*Math.sin(c*6.97+s);r=r*f+.23*c,l=l*f+.12*c,c=Math.min(c*h,.73)+.21*r+.08*l,o.setXYZ(i,r,c,l);const v=Math.min(1.4,.72+c*.72);a.push(v,v*.98,v*.96)}return t.setAttribute("color",new ae(a,3)),t.computeVertexNormals(),t}function nn(e,n,t,o,a,s=0){if(!o.length)return;if(s){const r=new Map;for(const c of o){const l=100*Math.round(c[0]/s)+Math.round(c[2]/s);r.has(l)||r.set(l,[]),r.get(l).push(c)}for(const c of r.values())nn(e,n,t,c,a);return}const i=new Gt(n,t,o.length);for(let r=0;r<o.length;r++){const[c,l,f,h,v,p,y,d,x]=o[r];i.setMatrixAt(r,Ki(c,l,f,y,h,v,p,d)),x&&i.setColorAt(r,x)}i.castShadow=a,i.receiveShadow=!0,e.add(i)}function Bl(e,n,t,o){const{height:a,noise:s}=n,i=[],r=[],c=[],l=24,f=12,h=a(-31,-22)-.97,v=a(-31,-14)-.97,p=Math.max(a(-31,-18)+6.25,h+5,v+5);for(let x=0;x<=l;x++){const m=x/l*Math.PI,u=-31+.35*Math.sin(m*3),w=-18-4.2*Math.cos(m),P=(m<Math.PI/2?h-p:v-p)*(1-Math.sin(m))+p;for(let C=0;C<f;C++){const b=C/f*dt,z=s(x*.54,C*.62),M=1.3+.69*z+.18*Math.sin(x*.72+C*.4);i.push(u+M*Math.cos(b),P+M*.86*Math.sin(b)*Math.sin(m),w-M*Math.sin(b)*Math.cos(m));const k=.61+.44*z+.35*Math.sin(b);if(r.push(k*.136,k*.108,k*.124),x>0){const g=x*f+C,A=x*f+(C+1)%f;c.push(g-f,A-f,A,A,g,g-f)}}}const y=new be;y.setAttribute("position",new ae(i,3)),y.setAttribute("color",new ae(r,3)),y.setIndex(c),y.computeVertexNormals();const d=new le(y,t);d.castShadow=d.receiveShadow=!0,e.add(d);for(const x of[-1,1])o.push({x:-31,z:-18+x*4.2,r:1.53,top:n.height(-31,-18+x*4.2)+9})}function Gl(e,n,t,o,a,s,i){const{height:r,path:c,clearance:l,noise:f,pools:h}=n,v=[[],[],[],[]],p=[[],[],[],[]],y=[[],[]],d=[[],[],[]],x=[7432036,3883852,6444123,9793627,7693677].map(b=>new It(b)),m=(b,z,M)=>ot.some(([,k,g])=>as(b,z,k,g)<M*M);function u(b,z,M,k=!1,g=0){if(l(b,z)<1.8*M||c(b,z)<1.75)return;const A=b*b+z*z>(i?30:46)**2&&!m(b,z,i?10:16),S=r(b,z);if(S>30||Math.abs(r(b+.8,z+.6)-S)>.88)return;const T=M*(1+t()*.22);m(b,z,2.1)||(v[+k+2*A].push([b,S,z,M,T,M,g,0]),n.shade(b,z,M*2.15,.71),M>.49&&o.push({x:b,z,r:M*.38,top:S+5*T}))}function w(b,z,M,k,g,A,S=0,T=0,q=0){const _=r(b,z),I=Math.max(M,g);I>.35&&m(b,z,I+Math.min(6,k+1.7))||(I>.57&&k>.46&&o.push({x:b,z,r:I*.75,top:_+k}),d[q].push([b,_,z,M,k,g,S,T,A]),n.shade(b,z,1.7*I,.79))}function P(b,z,M,k=!1){z>-.7&&z<4.1&&b>-5.9&&b<.75&&(M*=.32);const g=b*b+z*z>(i?15:33)**2||M<.42,A=t()*dt;M>.7&&m(b,z,1.26)||(p[+k+2*g].push([b,r(b,z),z,M,M,M,A,0]),n.shade(b,z,.82*M,.6))}function C(b,z,M,k){l(b,z)<.2||c(b,z)<1||(z>-.7&&z<4.1&&b>-5.9&&b<.75&&(M*=.28),y[+k].push([b,r(b,z),z,M,M,M,t()*dt,0]),n.shade(b,z,.54*M,.54))}u(-11.4,-1.8,1.54,!0,-.38),u(-14.7,-8,.84,!1,.7),u(-12.4,-20.7,.62,!1,.4),u(12.8,-2.5,1.09,!1,-1.47),u(8.3,3.6,1.04,!0,1.28),u(24,-16,1.33,!0,-1.25),u(-6,16,1.52,!1),u(6.8,21,.75,!0),u(-42,-39,.95,!1),u(-54,-52,.94,!0);for(let b=0;b<13;b++){const z=b*Tt;u(42+Math.sin(z)*(3+b*.88),-52+Math.cos(z)*(4+b*.84),.71+t()*.81,!0,z)}for(let b=0;b<245;b++){const z=t()*dt,M=28+t()**1.4*211,k=Math.cos(z)*M,g=Math.sin(z)*M;Math.abs(k)<19&&g<5&&g>-48||f(k*.032,g*.032)<.35||u(k,g,.53+1.19*t(),f(k*.046,g*.046+17)>.55,z)}Bl(e,n,a,o);for(const b of[-1,1]){const M=-18+b*4;w(-31,M,2.34,3.27,1.97,x[1],0,-.11*b,1),w(-31-.65,M+b*1.5,2.29,4.3,1.94,x[0],1,.12*b,1)}for(let b=0;b<21;b++)w(-89+t()*18-9,31+t()*19-9,1+t()*2,3+t()**2*19,1+t()*2,x[1],t()-.45,t()*.34-.22,1);for(let b=0;b<147;b++){const z=t()*dt,M=42+t()*230,k=2+t()*6,g=Math.cos(z)*M,A=Math.sin(z)*M;l(g,A)<k+3||c(g,A)<2.95||w(g,A,k,k*(.57+t()*1.51)*Math.min(1,M*.009),k*.9,x[b%5],z,.24*(t()-.5))}for(let b=0;b<1e3;b++){const z=t()*dt,M=6+t()**1.11*124,k=Math.cos(z)*M,g=Math.sin(z)*M;if(l(k,g)<1.5||c(k,g)<2||k>-6&&k<10&&g>-17&&g<11)continue;const A=.11+t()**3*1.12;w(k,g,A,A*(.52+t()*.52),A*.86,x[b%5],z,0,A>.7&&M<36?1:0)}for(const b of h)for(let z=0;z<72;z++){const M=t()*dt,k=b.r+.17+t()**2*2,g=b.x+k*Math.sin(M),A=b.z+k*Math.cos(M);if(c(g,A)<1.12||as(g,A,2.6,1)<2.4)continue;const S=.09+t()**3*(Math.cos(M)>.37?.25:.72);w(g,A,S,S*(.61+t()*.34),S*.73,x[z%5],M,0,+(S>.46)),z%3===0&&P(g,A,.31+.55*t(),z%9===0)}for(let b=0;b<(i?1100:2600);b++){const z=t()**2*36+1.15,M=t()*dt,k=Math.sin(M)*z,g=1+Math.cos(M)*z;if(c(k,g)>1.68&&t()>.19||l(k,g)<.13)continue;const A=.023+t()**3*.126;w(k,g,A,A*.52,A*.76,x[b%5],M)}for(const[b,z,M,k]of[[-3.61,5.1,1.13,!1],[-2.55,4.6,.77,!0],[-4.36,3.6,.95,!1],[3.63,4.03,.79,!1],[5.1,1.51,.86,!0],[-8.46,-6.9,1.4,!1],[.57,-10.2,.79,!0],[-7.76,1.4,1.1,!0],[7.07,-5.4,.91,!1],[-9.7,6.3,1.4,!1]])P(b,z,M,k);for(let b=0;b<85;b++){const z=b*Tt,M=8+Math.sin(z)*t()*8,k=63+Math.cos(z)*t()*7;l(M,k)>1&&c(M,k)>1&&P(M,k,.51+t()*1.35)}for(let b=0;b<(i?340:733);b++){const z=t()*dt,M=4+t()**1.33*135,k=Math.sin(z)*M,g=Math.cos(z)*M;if(c(k,g)<1.27||l(k,g)<.85||f(k*.071,g*.071)<.44)continue;const A=.36+t()**1.27*(M<18?.65:1.07);P(k,g,A,f(k*.038,g*.038)<.42)}for(let b=0;b<(i?37:69);b++){const z=b*Tt,M=5+t()**2*49,k=M*Math.sin(z),g=M*Math.cos(z);for(let A=0;A<6;A++)C(k+t()*2,g+t()*2,.43+t()*.45,b%3!==0)}for(let b=0;b<55;b++){const z=(b%2?-1:1)*(1.37+t()*2.37);C(z+(z<0?0:.77),1+t()*5,.36+t()*.61,b%4!==0)}d.forEach((b,z)=>nn(e,Ul(t,z),a,b,!0)),v.forEach((b,z)=>nn(e,Il(t,z%2,z>=2,i),s,b,!0,z<2?32:0)),p.forEach((b,z)=>nn(e,El(t,z%2,z>=2),s,b,z<2)),y.forEach((b,z)=>{const M=[],k=[];for(const g of b)(i||g[0]**2+g[2]**2>25**2?k:M).push(g);M.length&&nn(e,Xs(z,!1),s,M,!1,24),nn(e,Xs(z,!0),s,k,!1,40)})}function Ol(e,n,t,o,a){const i=a?2:3,r=i*2+1,c=a?212:372,l=r*r,{height:f,noise:h,clearance:v,path:p}=n,y=Fl(t,a),d=t()*2147483647|0,x=new It(4752971),m=new It(13489513),u=new It(944470),w=new It,P=Array.from({length:l},()=>{const M=y.clone();M.setAttribute("soilLight",new Co(new Float32Array(c*2),2));const k=new Gt(M,o,c);return k.receiveShadow=!0,e.add(k),{mesh:k,x:NaN,z:NaN}});function C(M,k,g){if(k===M.x&&g===M.z)return;M.x=k,M.z=g;let A=d^Math.imul(k,374761393)^Math.imul(g,668265263);const S=()=>(A=Math.imul(A,1664525)+1013904223|0,(A>>>0)/4294967296),T=M.mesh,q=T.geometry.attributes.soilLight,_=Ji.get(f)?.filter(({position:I})=>Math.abs(I.x-(k+.5)*8)<8*.5+5&&Math.abs(I.z-(g+.5)*8)<8*.5+5)||[];T.count=0;for(let I=0;I<c;I++){const $=(k+S())*8,L=(g+S())*8;if(p($,L)<.97+S()*.32||v($,L)<.71)continue;const D=f($,L);if(D>46||Math.abs(f($+.43,L+.2)-D)>.36)continue;const F=h($*.37,L*.37);if(F<.17&&S()>.27)continue;let V=(.46+.51*F+S()*.3)*(D>17?.75:1);$>-6&&$<1.5&&L>-1&&L<4.25&&(V*=.35);const R=(a?1.46:1.04)*(.78+S()*.39),U=h($*.061+3,L*.061);w.copy(x).lerp(m,Math.max(0,Math.min(1,1.57*(U-.29)+S()*.36))),w.lerp(u,Math.max(0,.97-F*1.65)).multiplyScalar(.78+S()*.39);const j=T.count++;T.setMatrixAt(j,Ki($,D,L,S()*dt,R,V)),T.setColorAt(j,w);let E=0,B=0;for(const{id:G,position:O,radius:N}of _){const X=G==="lantern",K=N*(X?1.78:3.03),Z=Math.max(0,1-as(O.x,O.z,$,L)/(K*K));X?E+=Z*Z:B+=Z*Z}q.setXY(j,Math.min(1,E),Math.min(1,B))}q.needsUpdate=!0,T.visible=T.count>0,T.instanceMatrix.needsUpdate=!0,T.instanceColor&&(T.instanceColor.needsUpdate=!0),T.computeBoundingSphere()}let b,z;return M=>{const k=Math.floor(M.position.x/8),g=Math.floor(M.position.z/8);if(!(k===b&&g===z)){b=k,z=g;for(let A=k-i;A<=k+i;A++)for(let S=g-i;S<=g+i;S++){const T=(A%r+r)%r+r*((S%r+r)%r);C(P[T],A,S)}}}}function Wl(e,n,t,o,a,s){const i={gustTime:{value:0},windSpeed:{value:0},load:{value:0},grassRange:{value:s?16:24},fall:{value:new Ce(0,-1,0)},breeze:{value:new Ge},daylight:{value:1}},r=Hs(i);Gl(e,n,t,o,a,r,s);const c=Ol(e,n,t,Hs(i,!0),s);return({time:l,camera:f,down:h,wind:v,windVector:p,day:y,sway:d=h,weight:x=4.5})=>{i.gustTime.value=l*2.1,i.windSpeed.value=v,i.load.value=ie.clamp((x-4.5)*.054,-.15,.38),i.fall.value.copy(d),p?i.breeze.value.set(p.x,p.z):i.breeze.value.set(v*.89,v*.45),i.daylight.value=y,c(f)}}const{sin:jo,cos:Ys,PI:Nl,hypot:Zs}=Math,Va=Nl*2,no=2.39996323;function Hl(e){const n=new Ot({side:Se,vertexColors:!0});return n.onBeforeCompile=t=>{Object.assign(t.uniforms,e),As(t),t.vertexShader=`attribute vec2 growth; varying float shine;
      uniform float clock,surge;
      `+t.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float k=clock*1.34+.27*position.x+.31*position.z;
      float drift=growth.x*(.18+surge*.21);
      transformed.xz+=vec2(sin(k),.58*cos(k*.72))*drift;
      shine=growth.y*(.84+.16*cos(clock*1.72+position.x*1.07+position.y*.69));`),t.fragmentShader=`varying float shine;
      uniform float day,surge;
      `+t.fragmentShader.replace("#include <emissivemap_fragment>",`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(.076*day+shine*(.23+surge*.72+(1.-day)*1.33));`)},n}function Xl(e,n,t){const{main:o,large:a,radius:s,arch:i,low:r,height:c,rim:l,random:f}=e,h=new Ko,v=o&&!r,p=(g,A)=>he(g,c(g,A),A),y=16761946,d=16772522,x=289891,m=4587491;function u(g,A,S,T){const q=v?44:24,_=v?[0,.27,.51,.79,.94,1]:[0,.4,.83,1],I=S?v?[8398909,12137258,15882279,16749621,16766840,15628338]:[8922677,16013351,16753456,16767862]:v?[866379,220768,561273,1755022,9694636,13950069]:[741208,620908,3791008,12574837];for(let $=0;$<_.length;$++){const L=_[$];for(let D=0;D<q;D++){const F=T+Va*D/q,V=D%2,R=L*(1+.08*jo(3*F)-V*.115*L**4+.043*Ys(7*F)),U=.11-.44*L**2+.076*jo(3*F)*L+.105*L*V+.061*jo(5*F)*L*L,j=je(I[$]).multiplyScalar(V?.71:1.17),E=h.vertex(g.clone().add(xe(F,A*R,A*U)),j,.24*L*L,L**6*.33);h.pigment(E,V,L);const B=E+(D===q-1?1-q:1);$&&h.quad(E-q,E,B,B-q)}}if(v)for(let $=0;$<q;$+=4){const L=T+Va*$/q,D=g.clone().add(xe(L,A*.78,-.2*A));h.stem(g.clone().add(he(0,-.36*A,0)),g.clone().add(xe(L,.19*A,.23*A)),D,.053*A,.009*A,S?11425587:2982254,3,3,.14),h.leaf(D,L+.17,A*.37,.12*A,.39*A,.086*A,S?15689509:x,S?y:m,.36,3,.47,.28)}}function w(g,A,S){const T=S?6830648:4600900,q=g.clone().add(he(0,-.8,0)),_=g.clone().add(he(0,A*.093,0)),I=g.clone().add(he(A*.083,A*.47,-A*.044)),$=g.clone().add(he(-A*.17,A*.24,-A*.018));h.stem(q,$,I,.104*A,.041*A,T,v?11:5,v?10:6);for(let D=0;D<(v?9:5);D++){const F=D*no,V=g.clone().add(xe(F,A*(.2+.08*f())));V.y=c(V.x,V.z)-.38;const R=_.clone().add(xe(F,.095*A,.023*A));h.stem(_.clone().add(he(-.29,0,0)),R,V,A*.065,.078,T,v?5:2,5)}const L=v?7:4;for(let D=0;D<L;D++){const F=D*no+A,V=D===0?0:.31+.11*f(),R=g.clone().add(xe(F,A*V,A*(D===0?1:.58+.26*f()))),U=I.clone().add(xe(F,A*V*.9,D===0?.22*A:-.076*A));h.stem(I,U,R,.043*A,.014*A,T,v?7:4,v?7:4);const j=A*(D===0?.4:.21+f()*.091);if(u(R,j,S,F),v&&D){const E=R.clone().add(xe(F+.6,j*.71,-.18*j)),B=E.clone().add(he(.06,-1.2-f()*1.8,0));h.stem(E,E.clone().lerp(B,.5),B,.027,.009,T,4,3,.69),P(B,.17,.69,!0)}}}function P(g,A,S,T=!1){const q=h.ns.length,_=v?7:5;for(let $=0;$<_;$++){const L=$*Va/_;h.leaf(g,L,A*(.61+.09*jo($)),A*.29,A*(.83+.24*jo(L*3)),A*.263,T?13184835:1262202,T?y:m,.16,v?3:2,.56,1.15)}const I=g.clone().add(he(0,-A*.79,0));h.stem(g,g.clone().lerp(I,.67),I,A*.13,A*.059,T?d:9699071,1,4,.04,1.15),h.stem(I,I,I.clone().add(he(0,-A*.31,0)),A*.12,.006,d,1,4,.045,2.19);for(let $=q;$<h.ns.length;$++)h.shape[2*$]+=S}function C(g,A,S,T){const q=v?11:6,_=g.clone().add(xe(S,.49,-A*.61)),I=g.clone().add(xe(S+.29,.82,-A)),$=h.ns.length;h.stem(g,_,I,.067,.011,T?6115382:2119991,q,4);const L=new ea(g,_,I);for(let D=1;D<q;D++){const F=D/q,V=L.getPoint(F),R=.32+(1-F)*.49;h.leaf(V,S+(D%2?1.2:-1.2),R*.64,R*.15,R*.84,R*.168,1132100,D%4?6931574:13949554,.048,2,.29,.072)}for(let D=$;D<h.ns.length;D++){const F=Math.max(0,(g.y-h.pos[D*3+1])/A);h.shape[2*D]+=.12*A*F*F}T&&P(I,.3+f()*.28,.12*A)}if(o?(w(p(-14,6),9.28,!0),w(p(7,-12),10.7,!1),w(p(-3,-16),6.2,!0),w(p(15,-2),5.37,!0)):a?(w(p(-s*.49,s*.32),s*.39,!i),w(p(s*.45,-s*.22),s*.41,i),i&&w(p(.31*s,s*.49),7.3,!1)):s>4&&w(p(0,0),s*.54,f()>.5),i){const g=o?7.35:s*.305,A=o?he(-10.35,-1.4,-8.68):he(0,-1,-s*.18),S=o?he(.56,0,-.828):he(.94,0,-.341),T=he(-S.z,0,S.x),q=v?27:11;for(let _=0;_<q;_++){const I=.38+2.34*_/q,$=A.clone().addScaledVector(S,g*Ys(I));$.y+=g*1.48*jo(I);const L=$.clone().addScaledVector(T,g*.26);if(_%4!==2&&C(L,.58+2.92*f(),.55,_%3===0),_%3===0){const F=L.clone().add(he(0,g*.16,0));C(F,1.45+2.26*f(),.9,!0)}if(!o)continue;const D=$.clone().addScaledVector(T,g*.21).add(he(0,g*.19,0));h.stem($,$.clone().lerp(D,.51),D,.15,.075,1991754,2,4);for(let F=0;F<5;F++)h.leaf(D,_+F*no,1.38,1.71+f(),1.19,.28,x,10345060,.37,3,.6,.15)}}const b=o?18:a?10:3;for(let g=0;g<b;g++){const A=g*no+f()*.21;for(let S=0;S<(v?6:3);S++){const T=A+.019*S,q=xe(T,l(T)*1.004);if(o&&q.z>0&&(Math.abs(q.x)<3.7||Zs(q.x-11,q.z-7)<5.9))continue;q.y=c(q.x,q.z)-.29;const _=s*(S===0?.46+f()*.33:.08+f()*.32);C(q,_,T,S===0||S===3)}}const z=h.indices.length,M=o?r?710:2100:a?r?109:238:38;for(let g=0;g<M;g++){const A=g*no,S=l(A)*Math.sqrt(f()),T=xe(A,S),{x:q,z:_}=T;T.y=c(q,_)-.087;const I=Zs(q-11,_-7);if(o&&(I<5.92||Ma(q,_)<.2))continue;const $=S/s,L=(.27+.44*f())*(.62+.31*jo(q*1.25)+.41*$),D=je(x).multiplyScalar(.43),F=je(g%4?7389559:14799968).multiplyScalar(.74+f()*.45);for(let R=0;R<(v?6:4);R++){const U=g+R*no,j=T.clone().add(xe(U,.13)),E=xe(U+1.57,.029+f()*.036),B=xe(U,.43,1).normalize(),G=h.vertex(j.clone().sub(E),D,0,0,B);h.vertex(j.add(E),D,0,0,B),h.vertex(T.clone().add(xe(U,L*.63,L*(.55+.68*f()))),F,.19,0,B),h.indices.push(G,G+1,G+2)}if(!o||g%14||I<6.62)continue;const V=.54+f()*.9;for(let R=0;R<9;R++){const U=R/9;h.leaf(T,A+no*R,V*(.67-.38*U),V*(.68+.61*U),V*(.56-.22*U),V*.126,g%3?1461568:8659787,g%3?7464110:16741192,.43,v?4:2,.72,.19)}if(g%4===0){const R=T.clone().add(xe(A,V*.61,V*1.26));h.stem(T,R.clone().add(he(0,.56,0)),R,.029,.018,x,4,4,.45),P(R,.25,.45,g%3!==0)}}if(o)for(const[g,A,S]of[[2.8,2.5,.83],[-5,3.7,.68],[-2,-3,.54],[.67,-2.1,.38]]){const T=he(g,.113,A);for(let q=0;q<11;q++)h.leaf(T,q*no,.62*S,.23*S,.17*S,.154*S,1075562,6602377,.046,3,.16);for(let q=0;q<18;q++){const _=q/18;h.leaf(T,no*q,S*(.48-.35*_),S*(.6+.19*_),S*(.386-.29*_),S*.144,16339255,q%2?d:16760953,.059,4,.47,.84)}h.stem(T,T,T.clone().add(he(0,.7*S,0)),.1*S,.021*S,y,2,7,0,1.25)}const k=new le(h.make(),t);return k.name="Зонтичные деревья и воздушные корни",k.castShadow=k.receiveShadow=a,n.add(k),g=>{if(!g)return;const A=g.distanceTo(n.position)>86&&g.y<n.position.y-10;k.geometry.setDrawRange(0,A?z:1/0)}}const Yl=[[-61,-124,0,21,18],[-132,-121,23,14,17],[-155,-240,48,28,31],[-71,-257,25,11,11],[-94,-105,-5,3,4],[-118,-166,5,5,6],[-176,-161,29,8,10],[-218,-215,19,6,7]];function Ps(e){return()=>((e=Math.imul(e,1664525)+1013904223|0)>>>0)/4294967296}function Zl(){const n=Ps(76531),t=new Uint8ClampedArray(16384*4),o=Float32Array.from({length:16384},n),a=(c,l,f)=>o[(c&f-1)+128*(l&f-1)],s=new Float32Array(o.length);for(let c=0;c<128;c++)for(let l=0;l<128;l++){let f=0;for(let h=1;h<=16;h*=2){const v=l/h|0,p=c/h|0,y=l/h-v,d=c/h-p,x=(m,u)=>a(m,u,128/h);f+=((1-d)*((1-y)*x(v,p)+y*x(v+1,p))+d*((1-y)*x(v,p+1)+y*x(v+1,p+1)))*.2}s[l+128*c]=f}const i=(c,l)=>s[(c&127)+128*(l&127)];for(let c=0;c<128;c++)for(let l=0;l<128;l++){const f=4*(l+128*c);t[f]=128+435*(i(l-1,c)-i(l+1,c)),t[f+1]=128+435*(i(l,c-1)-i(l,c+1)),t[f+2]=255*o[f/4],t[f+3]=128+(i(l,c)-.5)*497}const r=new po(new Uint8Array(t.buffer),128,128);return r.magFilter=qt,r.minFilter=to,r.wrapS=r.wrapT=mo,r.generateMipmaps=r.needsUpdate=!0,r}function Kl(e){const n=new Ot({vertexColors:!0,side:Se});return n.onBeforeCompile=t=>{Object.assign(t.uniforms,e),t.vertexShader=`attribute float rock; varying vec4 strataCoord;
`+t.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
strataCoord=vec4(position,rock);`),t.fragmentShader=`
      varying vec4 strataCoord;
      uniform float clock,surge,day;
      uniform sampler2D grain;
      `+t.fragmentShader.replace("#include <normal_fragment_maps>",`
        #include <normal_fragment_maps>
        vec3 point=strataCoord.xyz;
        float pigment=strataCoord.w;
        vec2 uv=point.xz+point.y*vec2(.38,-.57);
        vec4 chip=texture2D(grain,uv*.32)-.5;
        vec4 bulk=texture2D(grain,uv*.057)-.5;
        float band=point.y+.11*point.z-.083*point.x+.42*bulk.a+.14*chip.a;
        vec3 face=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        float layer=sin(band*7.2)+.44*cos(band*19.);
        float grit=1.+.64*chip.a+.44*bulk.a+.34*chip.b;
        if(pigment<0.){
          float phase=sin(clock*1.9+point.y*1.3+point.x*.72);
          vec3 eye=normalize(vViewPosition);
          float rim=pow(max(0.,1.-abs(dot(face,eye))),3.);
          float flux=(.56+.38*phase+.9*surge+.56*(1.-day))*(-pigment);
          float cut=fract(dot(point,vec3(2.1,.53,-1.22))+.17*bulk.a+.18*dot(face,eye));
          float glint=pow(.5+.5*sin(15.*cut+point.y*5.+phase),9.);
          float vein=smoothstep(.93,1.,cut)*.29+glint*.37;
          float facet=.5+.5*dot(face,normalize(vec3(-.8,.65,-.91)));
          normal=face;
          diffuseColor.rgb*=.44+.81*facet;
          totalEmissiveRadiance+=diffuseColor.rgb*(flux+.82*rim)+
            vec3(.54,1.,.9)*vein*flux*.51;
        }else{
          float rockiness=1.-smoothstep(.1,1.,pigment);
          normal=normalize(mix(normal,face,.52*rockiness)+
            mat3(viewMatrix)*vec3(chip.r,bulk.g*.69,chip.g)*.47);
          diffuseColor.rgb*=clamp(grit+.115*rockiness*layer,.28,1.69);
          float seam=1.-smoothstep(.013,.127,abs(sin(2.1*band))+.27*abs(chip.a));
          float cleavage=smoothstep(.11,.33,bulk.a+chip.a*.32)*rockiness;
          diffuseColor.rgb+=vec3(.19,.092,.027)*seam*rockiness;
          totalEmissiveRadiance+=vec3(.048,.41,.42)*cleavage*seam*(.14+surge*2.52);
          float cool=smoothstep(.5,6.,-point.y);
          totalEmissiveRadiance+=cool*vec3(.01,.043,.052)*(.25+.63*surge+.65*day)*grit;
          if(pigment>1.1){
            // An engraved dial flush with the landing. The narrow outer seam
            // traces the real edge of the walkable disc without a floating HUD.
            vec2 xy=point.xz-vec2(11.,7.);
            float r=length(xy), angle=atan(xy.y,xy.x+.0001);
            float stone=1.-smoothstep(4.72,5.06,r+.19*chip.a);
            float width=clamp(fwidth(r),.003,.075);
            float circle=min(abs(r-4.67),min(abs(r-4.16),abs(r-.93)));
            float radial=abs(sin(angle*12.))*r;
            float slabs=1.-smoothstep(.0,.09+width,radial);
            float etch=1.-smoothstep(.01,.025+width,circle);
            float orbit=abs(r-(2.57+.93*cos(3.*angle)));
            etch=max(etch,1.-smoothstep(.0,.014+width,orbit));
            float marks=smoothstep(.78,.97,cos(angle*72.));
            etch=max(etch,marks*(1.-smoothstep(.035,.065+width,abs(r-4.42))));
            vec3 slate=mix(vec3(.047,.086,.115),vec3(.175,.255,.243),.53+.5*bulk.a);
            slate*=grit*(1.-.69*slabs*smoothstep(.97,1.,r));
            diffuseColor.rgb=mix(diffuseColor.rgb,mix(slate,vec3(.73,.43,.14),etch),stone);
            float pulse=pow(.5+.5*cos(3.*angle+clock*.75),4.);
            totalEmissiveRadiance+=vec3(.095,.72,.68)*stone*etch*(.12+.47*(1.-day)+surge*pulse);
          }
        }`)},n}function Jl(e,n){const{main:t,low:o,radius:a,depth:s,random:i}=n,r=t?o?14:31:o?5:11,c=new ba(1),l=new Gt(c,new Ot({flatShading:!0}),r),f=new vs,h=[];for(let v=0;v<r;v++){const p=2.39996*v+.28*i(),y=(.09+i()**3*.88)*a/21,d=xe(p,a*(1.01+.135*i()),-(.13+i()*.74)*s);t&&d.z>0&&Math.abs(d.x)<5&&(d.x+=d.x<0?-6:6);const x=.17+.33*i();h.push({p:d,speed:x,size:y}),l.setColorAt(v,je([5784404,6770769,3949393,9528144][v%4]))}return l.instanceMatrix.setUsage(qo),e.add(l),(v,p)=>{for(let y=0;y<r;y++){const{p:d,speed:x,size:m}=h[y],u=x*v+y*8.2;f.position.copy(d),f.position.y+=Math.sin(u)*.92+p*(1.13+Math.cos(u*.65)),f.rotation.set(u*.53,u*.2,-u*.33),f.scale.set(m,m*1.65,m*.71),f.updateMatrix(),l.setMatrixAt(y,f.matrix)}l.instanceMatrix.needsUpdate=!0}}function Ql(e,n,t){const o={grain:{value:Zl()},day:{value:1},clock:{value:0},surge:{value:0}},a=Kl(o),s=Hl(o);let i;const r=Yl.map(([c,l,f,h,v],p)=>{const y=new Bt;y.name=p?"Висячий сад "+p:"Висячее озеро",y.position.set(c,44+f,l),e.add(y);const d={main:p===0,large:h>=11,arch:p===0||p===2,low:t,radius:h,depth:v,random:Ps(34511+p*987),...Ll(h,p===0)};jl(d,y,a);const x=Xl(d,y,s);p||(i=$l(y,o,t),ec(y,o,t));const m=d.large?Jl(y,d):null;return{root:y,lift:f,move:m,foliage:x}});return(c,l=0)=>{const{time:f,surge:h=0,islandY:v=44}=c;o.clock.value=f,o.day.value=c.day??1,o.surge.value=h,i(c,l);for(let p=0;p<r.length;p++){const{root:y,lift:d,move:x,foliage:m}=r[p];y.position.y=v+d+(p?Math.sin(f*.34+p*7)*.94:0),x?.(f,h),m(c.camera?.position)}}}function ec(e,n,t){const o=Ps(643),a=[],s=[],i=t?111:259;for(let v=0;v<i;v++){const p=v%2,y=o()*Math.PI*2,d=p?xe(y,9+o()*11,-17-o()*6):xe(y,Math.sqrt(o())*9,.27).add(new J(-4,0,-3));a.push(d.x,d.y,d.z),s.push(o(),.55+o()*.54,p)}const r=new be;r.setAttribute("position",new ae(a,3)),r.setAttribute("particle",new ae(s,3));const c={value:500},l=new Re({uniforms:{...n,plane:c},transparent:!0,depthWrite:!1,blending:Ct,vertexShader:`
      attribute vec3 particle;
      uniform float day,surge,clock,plane;
      varying vec3 light;
      void main(){
        float speed=particle.y;
        float id=particle.x;
        float cold=particle.z;
        float a=fract(clock*.068*speed+id);
        float t=clock*speed*.74+41.*id;
        vec3 p=position;
        p.xz+=vec2(cos(t)+.29*cos(t*3.4),sin(t*.83)+.26*cos(t*2.3));
        p.y+=a*(3.36+cold*6.+surge*2.24);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        float fade=(1.-smoothstep(33.,89.,-view.z))*smoothstep(.37,1.83,-view.z);
        float energy=pow(sin(a*3.14159),2.)*(.64+.36*sin(t*2.73))*fade;
        vec3 warm=vec3(2.,1.07,.32),cyan=vec3(.26,1.17,1.62);
        light=mix(warm,cyan,cold)*energy*(.51+surge+.44*day);
        gl_PointSize=clamp(plane*projectionMatrix[1][1]*.24*speed/max(.01,-view.z),2.,42.);
      }`,fragmentShader:`
      varying vec3 light;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float r=dot(q,q);
        gl_FragColor=vec4(light*(.19*exp(-4.*r)+2.3*exp(-37.*r)),1.);
        #include <colorspace_fragment>
      }`}),f=new Mn(r,l),h=new Ge;f.name="Светящаяся пыльца",f.onBeforeRender=v=>{c.value=(v.getRenderTarget()?.height??v.getDrawingBufferSize(h).y)*.5},e.add(f)}function tc(e){const{camera:n,terrain:t}=e,o=new J,a=new J,s=new J,i=e.wildlife.subjects.find(p=>p.id==="manta");let r=null,c=0;const l=78;function f(p=!r){!!r!==p&&(p?(c=0,r={clock:{...e.clock},zoom:n.zoom}):(Object.assign(e.clock,r.clock),n.zoom=r.zoom,n.updateProjectionMatrix(),r=null),globalThis.document?.body.classList.toggle("airborne",p))}function h(p){if(c+=p,c>l){f(!1);return}zs(e.clock,e.o,p*co/(l*Math.max(1e-4,e.o.w)))}function v(p){o.copy(i.position);const y=-.22+c*.102,d=3.6-8.45*Math.cos((c-3.2)*.159),x=19+4.2*Math.cos(.207*c)+5.7*Math.max(0,1-n.aspect);a.set(o.x+x*Math.sin(y),o.y+d,o.z+x*Math.cos(y));let m=19;for(let u=0;u<=4;u++){const w=a.x+(o.x-a.x)*u/6,P=a.z+(o.z-a.z)*u/6;m=Math.max(m,t.height(w,P)+13)}for(const u of e.colliders||[])u.top&&Math.abs(a.x-u.x)<u.r+3&&Math.abs(a.z-u.z)<u.r+3&&(m=Math.max(m,u.top+2));a.y=Math.max(a.y,m),c<=p&&s.copy(o),s.lerp(o,1-Math.exp(-p*6)),n.position.copy(a),n.lookAt(s),n.zoom=Math.min(1.45,Math.max(.67,n.aspect*1.19)),n.updateProjectionMatrix(),n.updateMatrixWorld()}return{toggle:f,tick:h,frame:v,get active(){return!!r}}}const oc=`
precision highp sampler2DShadow;
uniform sampler2D depths;
uniform sampler2DShadow lightDepth;
uniform mat4 invProjection,eyeWorld,lightView;
uniform vec3 source,hue;
uniform float clock,day,storm,power,tide;
varying vec2 uv0;

float fogShadow(vec3 p){
  vec3 q=(lightView*vec4(p,1.)).xyz;
  if(any(lessThan(q,vec3(.001)))||any(greaterThan(q,vec3(.999))))return 1.;
  return texture(lightDepth,q);
}
void main(){
  float ndc=texture2D(depths,uv0).x*2.-1.;
  vec4 point=invProjection*vec4(uv0*2.-1.,ndc,1.);
  vec3 v=point.xyz/max(.00001,point.w);
  vec3 direction=mat3(eyeWorld)*normalize(v);
  float distanceToSurface=length(v);
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float reach=min(42.,distanceToSurface);
  float phase=clamp(dot(direction,source),-1.,1.);
  float spread=.18+.22*pow(max(0.,phase),4.)+.46*pow(max(0.,phase),13.);
  float dt=reach/18.;
  float tr=1.,light=0.;
  vec3 luminance=vec3(0.);
  for(int j=0;j<18;j++){
    vec3 p=eyeWorld[3].xyz+direction*((float(j)+jitter)*dt);
    float wet=sin(.67*p.x+.4*p.z-clock*.34)+.5*cos(.56*p.y-1.1*p.z-clock*.17);
    float inValley=1.-smoothstep(5.,24.,p.y);
    float density=(.25+.75*inValley)*(.72+.22*wet)*(.009+.02*storm);
    float optical=dt*density;
    float vis=fogShadow(p);
    light+=tr*optical*vis;
    vec3 fire=p-vec3(2.6,3.71,1.);
    vec3 drop=p-vec3(-3.,4.,-4.);
    float hot=1./(1.+dot(fire,fire)*1.43);
    luminance+=tr*optical*vec3(1.,.278,.049)*2.46*hot*hot;
    if(tide>.001){
      float cyan=1./(1.+dot(drop,drop)*.27);
      luminance+=tr*optical*vec3(.016,1.16,1.86)*1.52*tide*cyan*cyan;
    }
    tr*=max(0.,1.-optical);
  }
  float ambient=1.-tr;
  vec3 bounce=mix(vec3(.019,.054,.129),vec3(.11,.149,.162),day);
  vec3 result=luminance+ambient*bounce*.28+light*hue*spread*power;
  // The painterly sky already contains the distant atmosphere.
  float sky=1.-.78*smoothstep(69.,470.,distanceToSurface);
  gl_FragColor=vec4(result*sky,ambient*sky);
}`;function nc(e,n){const t=new Xo(1,1,{type:Hn,depthBuffer:!1}),o={depths:{value:n.depthTexture},lightDepth:{value:null},invProjection:{value:null},eyeWorld:{value:null},lightView:{value:null},source:{value:new J},hue:{value:new oe},clock:{value:0},day:{value:0},power:{value:0},tide:{value:0},storm:{value:0}},a=new Re({uniforms:o,vertexShader:e,fragmentShader:oc,depthWrite:!1,depthTest:!1});function s(i,r,c,l){if(i.space||!i.key?.shadow.map?.depthTexture)return!1;t.setSize(Math.ceil(c/3),Math.ceil(l/3));const f=i.key;return o.lightDepth.value=f.shadow.map.depthTexture,o.lightView.value=f.shadow.matrix,o.invProjection.value=r.projectionMatrixInverse,o.eyeWorld.value=r.matrixWorld,o.source.value.subVectors(f.position,f.target.position).normalize(),o.hue.value.copy(f.color),o.clock.value=i.time,o.day.value=i.day,o.power.value=Math.min(1.4,.22*f.intensity),o.storm.value=Math.max(i.mist,i.rain*.68),o.tide.value=i.surge,!0}return{buffer:t,material:a,setup:s,dispose(){a.dispose(),t.dispose()}}}const Ks=`
varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,ac=`
varying vec2 uv0;
uniform sampler2D image;
uniform vec2 pixel;
uniform float knee;
vec3 tap(vec2 offset){
  vec3 c=max(texture2D(image,uv0+offset*pixel).rgb,0.);
  float l=max(max(c.r,c.g),c.b);
  if(knee>0.)c*=smoothstep(knee*.45,knee*1.55,l);
  return c/(1.+max(0.,l-2.)*.34);
}
void main(){
  // A tent kernel with overlapping bilinear taps keeps tiny lights from flickering.
  vec3 c=tap(vec2(0.))*.25;
  c+=.125*(tap(vec2(1.4,0.))+tap(vec2(-1.4,0.))+tap(vec2(0.,1.4))+tap(vec2(0.,-1.4)));
  c+=.0625*(tap(vec2(1.4))+tap(vec2(-1.4))+tap(vec2(1.4,-1.4))+tap(vec2(-1.4,1.4)));
  gl_FragColor=vec4(c,1.);
}`,sc=`
varying vec2 uv0;
uniform sampler2D image, depths, glow0, glow1, glow2, glow3;
uniform vec2 pixel, clipDist, sunAt;
uniform float daylight, wet, flare, focal, falloff;
uniform vec3 sunlight;
uniform bool haveAir,space;
uniform sampler2D volume;
float viewZ(vec2 uv){
  float d=texture2D(depths,uv).x;
  return clipDist.x/(1.-d*(1.-clipDist.x/clipDist.y));
}
float horizon(vec2 stepUV,float z,float r){
  float rise=z-viewZ(uv0+stepUV);
  float t=rise*inversesqrt(rise*rise+r*r);
  return t*(1.-smoothstep(.12,.7,abs(rise)));
}
float contact(float z){
  // Opposite samples cancel on flat, sloping surfaces; measure two physical radii.
  if(z>65.)return 1.;
  float sum=0.;
  float base=max(.5,z*.012);
  vec2 dir=vec2(.980785,.19509);
  for(int i=0;i<6;i++){
    float r=clamp((i<3?.095:.39)*base,z*2./focal,z*27./focal);
    vec2 stepUV=dir*r*focal*pixel/z;
    sum+=max(0.,horizon(stepUV,z,r)+horizon(-stepUV,z,r)-.09);
    dir=mat2(.5,.8660254,-.8660254,.5)*dir;
    if(i==2)dir=mat2(.8660254,.5,-.5,.8660254)*dir;
  }
  return exp(-sum*.147*(1.-smoothstep(27.,65.,z)));
}
float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 shafts(float z){
  if(flare<.005)return vec3(0.);
  vec2 dif=sunAt-uv0;
  float distanceToSun=length(dif*vec2(pixel.y/pixel.x,1.));
  float signal=0.,noise=grain(gl_FragCoord.xy);
  for(int i=0;i<16;i++){
    float t=(float(i)+noise)/16.;
    vec2 p=uv0+dif*t*.93;
    float gap=smoothstep(240.,650.,viewZ(p));
    signal+=gap*(1.-.67*t);
  }
  return sunlight*flare*(.006*signal*exp(-distanceToSun*2.4)+.13*exp(-distanceToSun*13.)*smoothstep(1.,350.,z));
}
vec3 film(vec3 c){
  // A soft shoulder preserves the colour of clouds, luminous membranes and fire.
  c=max(vec3(0.),c);
  float hi=max(max(c.x,c.y),c.z);
  float l=dot(c,vec3(.22,.69,.09));
  float knee=.63;
  float over=max(0.,hi-knee);
  vec3 tone=c*((min(hi,knee)+over/(1.+over/(1.-knee)))/max(hi,.00001));
  tone=mix(tone,vec3(1.),.34*smoothstep(1.1,4.,l));
  return tone;
}
void main(){
  vec3 c=texture2D(image,uv0).rgb;
  float z=viewZ(uv0);
  vec3 aura=texture2D(glow0,uv0).rgb*.24+texture2D(glow1,uv0).rgb*.30+
    texture2D(glow2,uv0).rgb*.26+texture2D(glow3,uv0).rgb*.20;
  #ifndef HEADSET
    float ao=contact(z);
    c*=vec3(ao,ao*.93+.07,ao*.82+.18);
    if(haveAir){
      vec4 fog=texture2D(volume,uv0);
      c=c*(1.-.52*fog.a)+fog.rgb;
    }
    c+=shafts(z);
    vec2 v=uv0-.5;
    c*=1.-falloff*smoothstep(.04,.54,dot(v,v));
  #endif
  // Cooler occluded light, warm direct illumination.
  float l=dot(c,vec3(.2126,.7152,.0722));
  float toe=1.-smoothstep(.008,.23,l);
  c*=mix(vec3(1.025,1.0,.965),vec3(.77,.94,1.065),toe*(.68+.32*daylight));
  c=mix(vec3(l),c,1.045);
  c+=aura*mix(.39,.155,daylight)+vec3(.0018,.0032,.005)*(.6+.4*wet);
  if(!space){
    float brightness=dot(c,vec3(.2126,.7152,.0722));
    float shade=1.-smoothstep(.032,.49,brightness);
    c*=mix(vec3(1.036,1.009,.986),vec3(.872,.941,1.),shade*daylight);
    c*=.92+.14*smoothstep(.018,.27,brightness);
  }
  c=film(c*mix(1.08,1.04,daylight));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(grain(gl_FragCoord.xy)-.5)/255.;
}`;function Js(e){return Object.fromEntries(Object.entries(e).map(([n,t])=>[n,{value:t}]))}function Qi(e,n,t=!1){const o=e.getContext();if(n||!e.extensions.has("EXT_color_buffer_float"))return null;const a=o.getInternalformatParameter(o.RENDERBUFFER,o.RGBA16F,o.SAMPLES),s=Math.min(4,a?.[0]||0),i=new Xo(1,1,{type:Hn,samples:t?0:s,depthTexture:new qr(1,1,Lr)}),r=Array.from({length:4},()=>new Xo(1,1,{type:Hn,depthBuffer:!1})),c=new Qt(2,2),l=new qi(-1,1,1,-1,0,1),f=(z,M,k={})=>new Re({uniforms:M,defines:k,vertexShader:Ks,fragmentShader:z,depthWrite:!1,depthTest:!1,toneMapped:!1}),h=Js({image:null,pixel:new Ge,knee:1}),v=Js({image:i.texture,depths:i.depthTexture,glow0:r[0].texture,glow1:r[1].texture,glow2:r[2].texture,glow3:r[3].texture,pixel:new Ge,clipDist:new Ge,daylight:1,wet:0,sunAt:new Ge,sunlight:new oe,flare:0,focal:0,falloff:.21}),p=t?null:nc(Ks,i);v.volume={value:p?.buffer.texture??null},v.haveAir={value:!1},v.space={value:!1};const y=f(ac,h),d=f(sc,v,t?{HEADSET:1}:{}),x=new le(c,y),m=new Aa;x.frustumCulled=!1,m.add(x);const u=new J,w=new Ge,P=new oe(1,.55,.19);function C(z,M,k,g=null){g?w.set(M.width,M.height):e.getDrawingBufferSize(w);const{x:A,y:S}=w;i.setSize(A,S),e.setRenderTarget(i),e.render(z,M),v.space.value=!!k.space,v.haveAir.value=!!p?.setup(k,M,A,S),v.haveAir.value&&(x.material=p.material,e.setRenderTarget(p.buffer),e.render(m,l));let T=i;x.material=y;for(let I=0;I<r.length;I++){const $=r[I];$.setSize(Math.max(1,T.width>>1),Math.max(1,T.height>>1)),h.image.value=T.texture,h.pixel.value.set(1/T.width,1/T.height),h.knee.value=I===0?.36+k.day*.49:0,e.setRenderTarget($),e.render(m,l),T=$}const q=v;q.pixel.value.set(1/A,1/S),q.daylight.value=k.day,q.wet.value=k.rain,q.focal.value=M.projectionMatrix.elements[5]*S*.5,q.clipDist.value.set(M.near,M.far),u.copy(k.sun).transformDirection(M.matrixWorldInverse);const _=u.z<0;_&&u.applyMatrix4(M.projectionMatrix),q.sunAt.value.set(u.x*.5+.5,u.y*.5+.5),q.flare.value=_?k.visibleStar*(1-k.rain)*(1-ie.smoothstep(Math.max(Math.abs(u.x),Math.abs(u.y)),.91,1.06))*ie.smoothstep(k.sun.y,0,.085):0,q.sunlight.value.copy(k.starTint).lerp(P,.34),x.material=d,e.setRenderTarget(g),e.render(m,l)}function b(){p?.dispose();for(const z of[i,...r,c,y,d])z.dispose()}return{draw:C,dispose:b}}const Ne=e=>new oe(e);function ic(e,n,t=!1){e.fog=new Rr(16767403,.0058);const o=new xa,a=new xa,s=new Si;e.add(o,o.target,a,a.target,s),o.castShadow=!0;const i=o.shadow;Object.assign(i.camera,{left:-39,bottom:-39,right:39,top:39,near:1,far:240}),i.camera.updateProjectionMatrix(),i.mapSize.setScalar(t?4096:n?1024:2048),i.normalBias=.033,i.bias=-17e-5;const r=new gs(4455167,0,12,1.78);e.add(r);const c=Ne(1647683),l=Ne(16750445),f=Ne(16757896),h=Ne(9618396),v=Ne(10269887),p=Ne(13364223),y=Ne(5533614),d=Ne(12885113),x=Ne(5529997),m=Ne(16750695),u=Ne(16760990),w=Ne(12151649),P=Ne(11389945),C=new oe,b=Ne(16762521),z=new oe,M=Ne(16757374),k=Ne(12571903);function g(A,S,T,q,_){A.target.position.copy(_),A.position.copy(_).addScaledVector(S,110),A.target.updateMatrixWorld(),A.color.copy(T),A.intensity=q}return function(S){const{camera:T,day:q,rain:_,sun:I,airMass:$,dusk:L,planetLight:D,direct:F,sunlight:V}=S;r.position.set(-3,3.8+.84*Math.sin(S.time*1.4),-4),r.intensity=(S.surge||0)*(21-13*S.day);const R=Math.max(_,S.mist*.85),U=S.rising?f:l,E=1+15*(1-q)**2/(1+D*17),B=V*E,G=5.35*B*F,O=5.35*B*D,N=Math.min(1,D*16);S.flash??=0,S.exposure=E,S.planetGlow=N,S.skyLight=q+.62*(1-q)*N,e.fog.color.copy(h).lerp(U,.28+.72*L).lerp(z.copy(c).lerp(P,.05*N).lerp(M,.13*N),1-Math.min(1,q+L*.47)).lerp(v,R*(.08+.92*q)),e.fog.density=.00345+_*.008+S.mist*.024+L*65e-5,S.fogColor=e.fog.color,C.setRGB(1,.95*Math.exp(-.048*$),.86*Math.exp(-.125*$)),S.starTint=C,S.key=o;const X=G>=O;g(X?o:a,I,C,G,T.position),g(X?a:o,S.reflectedDir,b,O,T.position),i.radius=X?2.1:6.2;const K=N*(1-q);s.position.set(0,1,0).addScaledVector(S.reflectedDir,1.6*K).normalize(),s.intensity=.42+1.55*K+(1.31+.3*R)*q*V+.47*L+S.flash*2.6,s.color.copy(y).lerp(M,K*.72).lerp(p,q).lerp(S.rising?u:m,.49*L),s.groundColor.copy(x).lerp(d,q).lerp(w,L*.52),S.flash>.01&&s.color.lerp(k,Math.min(1,S.flash))}}const nt=J,Xn=oe,pn=2*Math.PI,At=2.39996323,pt=(e,n,t)=>new nt(Math.sin(e)*n,t,Math.cos(e)*n),mn=new nt(0,-.11,0),jt=(e,n,t,o)=>new nt(e.x+n,e.y+t,e.z+o),rc=new nt;class La extends Ko{offsets=[];halos=[];vertex(n,t,o=0,a=0,s=null,i=rc){return this.offsets.push(i.x,i.y,i.z),super.vertex(n,t,o,a,s)}bulb(n,t,o,a=0){const s=this.ns.length;for(const[i,r,c,l]of t)for(let f=0;f<o;f++){const h=pn*f/o,v=f%2,p=pt(h,r*(1+a*v),i).add(n),y=this.vertex(p,new Xn(c).multiplyScalar(1-v*.16),0,l);if(a&&this.pigment(y,6+v,-i),y>=s+o){const d=y+(f===o-1?1-o:1);this.quad(y-o,d-o,d,y)}}}build(n){for(let o=0;o<this.ns.length;o++){const a=Math.max(0,this.pos[3*o+1]);this.shape[o*2]+=n*a*a}const t=this.make();return t.setAttribute("closed",new ae(this.offsets,3)),t.userData.halos=this.halos,t}}function lc(e,n){const t=new La,o=e?3:n?4:5,a=e?8:n?12:16;for(let s=0;s<o;s++){const i=s*At,r=[1.07,.68,.83,.47,.54][s],c=pt(i,s===0?.13:.55,r),l=pt(i+Math.PI/2,1,0),f=pt(i,1,0),h=jt(c.clone().multiplyScalar(.5),0,.14,0);t.stem(mn,h,c,.052,.021,2848353,e?1:3,e?3:5);const v=.5+.43*r,p=.18+(1.13-r)*.83,y=e?[0,.8,1]:[0,.28,.61,.77,.87,.935,1],d=e?[1457224,2148765,16763500]:[1062200,489075,1620142,4839596,1280385,14281874,16758086];for(let x=0;x<y.length;x++){const m=y[x];for(let u=0;u<=a;u++){const w=2.43*(u/a-.5),P=u%2,C=v*m*(1-P*.17*m**6-.09*w**2),b=C*Math.sin(w),z=C*Math.cos(w),M=c.clone().addScaledVector(l,b).addScaledVector(f,Math.sin(p)*z+P*.067*m+.14*b**2);M.y+=Math.cos(p)*z-.098*m**3;const k=new Xn(d[x]).multiplyScalar((P?.77:1.16)*(.93+.13*Math.cos(u*7))),g=t.vertex(M,k,.16*m,m**7*.62);t.pigment(g,P,m),x&&u&&t.quad(g-a-2,g-a-1,g,g-1)}}}return t.build(.19)}function cc(e,n){const t=new La,o=e?9:n?18:26,a=new nt(.12,2.86,0),s=new nt(-.28,1.27,0),i=new ea(mn,s,a);t.stem(mn,s,a,.089,.024,6570822,e?4:8,e?4:7);for(let r=0;r<(e?5:10);r++){const c=r/(e?5:10);t.leaf(mn,At*r,.86-.34*c,1.83+.35*c,1.52-.85*c,.136,1521708,10799459,.27,e?2:5,.63)}for(let r=0;r<o;r++){const c=r/o,l=c*pn*2.38,f=i.getPoint(.37+c*.63),h=.25+.38*Math.sin(.31+c*3.05),v=r%2?11608912:14891338;if(t.leaf(f,l,h,.17+.52*c,-.15,.136,6627392,v,.08,e?2:4,1.03,.32),t.leaf(f,l+.09,h*.84,.27+.61*c,-.1,.088,v,16760149,.13,e?2:4,.67,.66),!e){const p=f.clone().add(pt(l,h*.82,.38+.49*c)),y=jt(p,.02,.115,0);t.stem(f,jt(p,0,-.16,0),y,.018,.012,16759359,2,3,0,.28),t.bulb(y,[[-.036,.005,16743217,.37],[0,.031,16756018,.83],[.051,.003,16773037,.97]],5)}}return t.build(.124)}function fc(e,n){const t=new La,o=5652555,a=new nt(.12,2.32,.05);if(t.stem(new nt(0,-.51,0),new nt(-.68,.68,-.16),a,.337,.184,o,e?3:9,e?5:9),!e)for(let s=0;s<6;s++)t.stem(new nt(-.19,.85,-.04),pt(s*At,.39,.1),pt(s*At,.82,-.18),.144,.019,o,3,4);e||t.bulb(a,[[-.31,.114,o],[-.12,.177,o],[.07,.236,o],[.26,.118,o]],8);for(let s=0;s<6;s++){const i=s*At,r=s===0?.24:1.36+.38*Math.sin(s*3.93),c=pt(i,r,s===0?5.66:3.64+.57*Math.cos(s*1.74)),l=pt(i,r*.45,c.y+.55),f=new ea(a,l,c);t.stem(a,l,c,.139,.038,o,e?2:6,e?3:6);const h=e?4:n?7:11;for(let v=0;v<h;v++){const p=v/h,y=(1-.51*p)*1.55;t.leaf(c,i+v*At,y,1.17+p,1.81-p,.26*y,1528926,[8634289,15194520,8903100][v%3],.34,e?2:5,.55,.21)}for(let v=0;v<(e?1:n?2:3);v++){const p=.995-.172*v,y=f.getPoint(p),d=(s?1.45:2.02)+.42*Math.sin(1+s*3.86+v*2.41)-.25*v,x=jt(y,0,-d,0),m=t.ns.length;if(t.stem(y,jt(y,0,-d*.5,0),x,.018,.008,9991758,e?1:2,3),t.bulb(x,e?[[0,.027,12994359,.15],[-.19,.163,16744786,1.8],[-.43,.01,16766308,1.5]]:[[0,.029,10434375,.13],[-.087,.127,13910352,.5],[-.22,.171,16742191,1.1],[-.3,.15,16761684,1.7],[-.405,.063,16739399,.81],[-.46,.015,16758356,1.4]],e?4:n?8:12,.21),!e&&!n)for(let u=0;u<3;u++){const w=jt(x,0,-.62-.08*Math.cos(u),0).add(pt(u*At,.065,0));t.stem(jt(x,0,-.3,0),jt(w,0,.15,0),w,.011,.006,15300406,2,3,0,.65)}for(let u=m;u<t.ns.length;u++){const w=t.pos[u*3+1];t.shape[2*u]=-Math.max(0,Math.min(d,y.y-w))+.029*(y.y**2-w*w)}t.halos.push([jt(x,0,-.23,0),-d+.029*y.y*y.y,1.55])}}return t.build(.029)}function dc(e){const n=new La,t=new nt(.087,1.14,.02);n.stem(mn,new nt(-.33,.63,-.05),t,.049,.031,3294315,e?2:6,e?3:6);for(let a=0;a<(e?4:7);a++)n.leaf(mn,At*a,.49,.82+.09*a,.73,.093,1387334,4427653,.18,e?2:4,.46,.11);if(!e){n.bulb(t,[[-.074,.015,2372944,.1],[.015,.06,2646156,.15],[.078,.043,5452153,.26]],7);for(let a=0;a<5;a++)n.leaf(t,At*a,.14,.29,.17,.032,2246009,4902083,.06,3,.64,.24)}const o=e?4:8;for(let a=0;a<o;a++){const s=pn*a/o,i=e?[0,.62,1]:[0,.21,.47,.77,.92,1];for(let l=0;l<i.length;l++){const f=i[l],h=.38*f+.065*Math.sin(f*pn),v=.48*f+.14*Math.sin(f*Math.PI);for(let p=-1;p<=1;p++){const y=s+p*Math.sin(Math.PI*f)**.43*.53,d=pt(y,h,v+.052*Math.cos(f*pn*.5+a)*f),x=pt(y,-h*.76,.103*f),m=new Xn(4205441).lerp(new Xn(5103597),f**2.1).multiplyScalar(p?.84:1.22),u=n.vertex(t.clone().add(d),m,.095*f,f*f*1.2,null,x);n.pigment(u,p,f),l&&p>-1&&n.quad(u-4,u-3,u,u-1)}}const r=t.clone().add(pt(s,.211,.67+.091*Math.cos(a*5.3))),c=n.ns.length;n.stem(t,jt(r,0,-.2,0),r,.012,.006,5094086,e?1:3,3,0,.62),n.bulb(r,[[-.055,.004,4302061,.64],[-.021,.031,2288379,1.46],[.012,.036,3207413,2],[.063,.002,15400959,2]],e?3:5);for(let l=c;l<n.ns.length;l++){const f=ie.clamp((n.pos[l*3+1]-t.y)/(r.y-t.y),0,1);n.offsets[l*3]=-.18*f*Math.sin(s),n.offsets[l*3+1]=-.19*f,n.offsets[l*3+2]=-.18*f*Math.cos(s)}}return n.halos.push([jt(t,0,.53,0),.44,1.72]),n.build(.158)}const er={lantern:{model:fc,center:2.73,radius:2.1,reach:220},bell:{model:dc,center:1.28,radius:.45,reach:81},fan:{model:lc,center:1.03,radius:.92,reach:94},helix:{model:cc,center:1.89,radius:.87,reach:113}};function uc(e,n){let t=n^7179972;const o=()=>((t=Math.imul(t,1664525)+1013904223|0)>>>0)/4294967296,a=[],s={lantern:[],bell:[],fan:[],helix:[]},{path:i,clearance:r,height:c,colliders:l}=e;function f(v,p,y,d,x=o()*pn){const m=er[v],u=v==="lantern",w=u?1.2:.31;if(v==="helix"&&y<-40&&y>-46){const g=38-.287*(y+40);Math.abs(p-g)<.97&&(p=g-1.18)}const P=c(p,y);if(i(p,y)<(u?2.25:1.37)||r(p,y)<w||ot.some(([,g,A])=>(p-g)**2+(y-A)**2<(u?10.3:v==="helix"?6.4:2.48))||l.some(g=>(g.x-p)**2+(g.z-y)**2<(g.r+w)**2)||s[v].some(g=>(g.x-p)**2+(g.z-y)**2<(d+g.size)**2*(u?3.54:.23))||P>49||Math.abs(c(p-.37,y-.37)-c(p+.37,y+.37))>1.12)return;const C=new Je().makeRotationY(x).scale(new nt(d,d,d)).setPosition(p,P,y),b=new Xn().setRGB(.79+o()*.41,.79+o()*.28,.77+o()*.38),z=m.radius*d,M=new nt(p,P+m.center*d,y),k={x:p,z:y,size:d,matrix:C,tint:b};s[v].push(k),a.push({id:v,position:M,radius:z}),u&&l.push({x:p,z:y,r:.4*d,top:P+d*5.4})}function h(v,p,y,d,x,m){for(let u=0;u<x;u++){const w=u*At,P=d*Math.sqrt(u/x)*(.79+o()*.34);f(v,p+Math.sin(w)*P,y+Math.cos(w)*P,m*(.63+.59*o()))}}f("lantern",-44,44,1.03,-.58),f("lantern",-39.7,45,1.04),f("lantern",-48.2,47,.85),h("lantern",-44,40,14,28,1.05),h("lantern",9,86,11,20,.9),h("lantern",62,-96,13,14,1.14),h("lantern",-58,7,14,16,.96),f("fan",-6.6,.4,.93,.44),f("fan",-3.37,4.78,.66,-.79),f("fan",-1.43,-9.66,.85,.42),f("fan",5.33,.06,.67,-.91),f("helix",-8.93,-1.84,.91),f("helix",-8.05,-1.12,.66),f("helix",-4.34,3.16,.49),f("helix",4.67,3.55,.48),f("helix",6.54,2.75,.65);for(const v of e.pools)for(let p=0;p<18;p++){const y=p*At,d=v.r+.44+o()*1.98,x=v.x+Math.sin(y)*d,m=v.z+Math.cos(y)*d;v===e.pools[0]&&(m>-.9||x>-5.6&&x<1.05)||f("fan",x,m,.49+o()*.58,y)}h("fan",-43,42,12,27,.85),h("fan",9,62,9,21,.71),f("helix",39.9,-44.1,.96,.58),h("helix",42,-50,11,47,.86),h("helix",-31,-18,8,32,.78),h("helix",-17,-39,10,24,.78),h("bell",52,-83,6,29,.95),h("bell",54,-90,14,42,.85),h("bell",-53,-44,8,25,.87),h("bell",-73,20,13,26,.74),h("bell",-45,44,10,17,.56),f("bell",-6.36,-8.71,.77),f("bell",-7.12,-7.65,.61),f("bell",-7.24,-8.32,.69);for(let v=0;v<50;v++){const p=v*At,y=115+o()*264,d=y*Math.sin(p),x=y*Math.cos(p),m=["bell","helix","lantern","fan"][v%4];h(m,d,x,m==="lantern"?18:11,15,.91)}return{groups:s,subjects:a}}const tr=`
  uniform vec3 down;
  uniform vec2 breeze;
  uniform float clock, load, dusk;
  vec3 drift(vec3 positionRoot,float bend){
    float phase=dot(vec2(.57,.23),positionRoot.xz)-clock;
    float wind=.52+.38*sin(phase)+.24*sin(phase*2.65);
    vec2 offset=breeze*.034*wind*abs(bend)-1.53*down.xz*bend;
    return vec3(offset.x,-.16*abs(bend)*dot(down.xz,down.xz)-load*abs(bend),offset.y);
  }
`;function hc(e){const n=new Ot({vertexColors:!0,side:Se}),t=new xs({depthPacking:bs,side:Se});function o(a,s){Object.assign(a.uniforms,e),a.vertexShader=tr+`
      attribute vec3 closed;
      attribute vec2 growth;
      varying float glow;
      `+a.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float scale=length(instanceMatrix[0].xyz);
      vec3 root=instanceMatrix[3].xyz;
      transformed+=closed*(1.-dusk);
      transformed+=transpose(mat3(instanceMatrix))*drift(root,growth.x)/scale;
      glow=growth.y*(.91+.09*sin(clock*1.2+root.x+root.z));`),!s&&(As(a),a.fragmentShader=`varying float glow;uniform float dusk;
`+a.fragmentShader.replace("#include <normal_fragment_maps>",`
        #include <normal_fragment_maps>
        // Light passes through the thin leaves and catches their veins.
        float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
        float emission=glow*mix(.11,1.29,dusk);
        if(leaf.x>=6.&&leaf.x<=7.){
          // Thin luminous ribs follow the flutes of each hanging lantern.
          float rib=smoothstep(.8,1.,leaf.x);
          float mottling=sin(leaf.y*53.+3.*leaf.x);
          float bright=.68+.29*(leaf.x-6.)+.095*mottling;
          emission*=bright;
          totalEmissiveRadiance+=vec3(.41,.22,.12)*glow*(.14+rib)*dusk;
        }
        totalEmissiveRadiance+=diffuseColor.rgb*(emission+(.066+.21*rim)*(1.-dusk));`))}return n.onBeforeCompile=a=>o(a,!1),t.onBeforeCompile=a=>o(a,!0),{mat:n,depth:t}}function pc(e,n){const t=[],o=[],a=[],s=new be,i=new Re({uniforms:{...n,screen:{value:1}},transparent:!0,blending:Ct,depthWrite:!1,vertexShader:tr+`
      attribute vec3 root,meta;
      varying vec4 tint;
      uniform float screen;
      void main(){
        vec3 p=position+drift(root,meta.x);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float fade=1.-smoothstep(21.,66.,-eye.z);
        float intensity=fade*dusk*dusk*(.24+.047*sin(clock*1.2+root.x+root.z));
        tint=vec4(mix(vec3(.11,.77,1.),vec3(1.,.32,.068),meta.z),intensity);
        gl_PointSize=clamp(screen*projectionMatrix[1][1]*meta.y/max(-eye.z,.01),1.,240.);
      }`,fragmentShader:`
      varying vec4 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float a=max(0.,1.-dot(p,p));
        gl_FragColor=vec4(tint.rgb,a*a*a*a*tint.a);
        #include <colorspace_fragment>
      }`}),r=new Mn(s,i),c=new Ge;return r.frustumCulled=!1,r.onBeforeRender=l=>{i.uniforms.screen.value=(l.getRenderTarget()?.height??l.getDrawingBufferSize(c).y)*.5},e.add(r),{add(l,f,h){for(const{matrix:v,size:p}of l)for(const[y,d,x]of h.userData.halos){const m=y.clone().applyMatrix4(v);t.push(m.x,m.y,m.z),o.push(...v.elements.slice(12,15)),a.push(d*p,x*p,+(f==="lantern"))}},finish(){return s.setAttribute("position",new ae(t,3)),s.setAttribute("root",new ae(o,3)),s.setAttribute("meta",new ae(a,3)),r}}}function mc(e,n,t,o){const a={down:{value:new nt(0,-1,0)},clock:{value:0},breeze:{value:new Ge},load:{value:0},dusk:{value:0}},{mat:s,depth:i}=hc(a),{groups:r,subjects:c}=uc(n,t);_l(n.height,c);const l=pc(e,a),f=[];for(const[x,{model:m,reach:u}]of Object.entries(er)){const w=r[x],P=m(!1,o),C=m(!0,o),b=u*(o?.68:1),z=(x==="lantern"?27:17)*(o?.72:1);l.add(w,x,P);for(const M of[P,C]){const k=new Gt(M,s,w.length);k.name=x+(M===P?" · near":" · far"),k.receiveShadow=!0,k.castShadow=M===P,k.customDepthMaterial=i,k.instanceMatrix.setUsage(qo),e.add(k),f.push({mesh:k,items:w,minSq:M===P?0:z**2,maxSq:M===P?z**2:b**2})}}const h=l.finish();let v,p,y=!0;function d(x,m){a.down.value.copy(x.sway??x.down),a.clock.value=x.time*1.65,a.breeze.value.set(x.windVector.x,x.windVector.z),a.load.value=ie.clamp((x.weight-4)*.068,-.19,.47);const u=1-ie.smoothstep(x.day,.07,.79);a.dusk.value=y?u:ie.damp(a.dusk.value,u,1.57,m),h.visible=a.dusk.value>.025,y=!1;const{x:w,z:P}=x.camera.position;if(!(Math.abs(w-v)+Math.abs(P-p)<2.65)){v=w,p=P;for(const{mesh:C,items:b,minSq:z,maxSq:M}of f){let k=0;for(const g of b){const A=(w-g.x)**2+(P-g.z)**2;A<z||A>=M||(C.setMatrixAt(k,g.matrix),C.setColorAt(k++,g.tint))}C.visible=k>0,C.count=k,k&&(C.instanceMatrix.needsUpdate=!0,C.instanceColor.needsUpdate=!0,C.computeBoundingSphere(),C.boundingSphere.radius+=2)}}}return{subjects:c,update:d}}const{sin:ge,cos:bt,PI:Xt,pow:Nt,abs:_a}=Math,{smoothstep:Rt,damp:vc}=ie,$o=Xt*2,Lo=e=>new oe(e),_n=(...e)=>new J(...e),la=Lo(1119541),Qs=Lo(1587568),ca=Lo(234133),fa=Lo(7536604),Jo=Lo(16757083),ei=Lo(16772307),gc=Lo(133400),Ia=Lo(11403263);function xc(e){const n=[],t=[],o=[],a=[],s=new oe;function i(d,x,m){const u=n.length/3;for(let w=0;w<=d;w++)for(let P=0;P<=x;P++){const[C,b,z,M,k=0]=m(w/d,P/x);if(n.push(C,b,z),o.push(M.r,M.g,M.b),a.push(k),w*P){const g=u+(x+1)*w+P;t.push(g-x-2,g-x-1,g,g-x-2,g,g-1)}}}function r(d,x,m,u,w,P,C,b){i(10,6,(z,M)=>{const k=ge(M*Xt);return[d+bt(z*$o)*u*k,x+w*bt(M*Xt),m+ge(z*$o)*P*k,C,b]})}function c(d,x,m){i(d,x,(u,w)=>{const[P,C,b,z,M,k,g]=m(u,w*$o);return[P+z*bt(w*$o),C+M*ge(w*$o),b,k,g]})}const l=d=>2.76-6.86*d,f=d=>1.91*Nt(Math.max(0,ge(Xt*Nt(d,.62))),.68)*(1.1-.91*d),h=d=>.16-.27*d-.18*bt(d*Xt*2);c(e?36:62,e?28:44,(d,x)=>{const m=f(d),u=ge(x),w=.07*ge(24*x+2*ge(7*d))*Rt(-u,.18,.8),P=Rt(d,.32,.56)*Rt(.8-d,0,.12)*Rt(_a(bt(x)),.68,.9),C=.5+.5*ge(83*d+2*bt(x*2));return s.copy(la).lerp(ca,.19+.52*Nt(_a(bt(x)),4)).lerp(ei,Rt(-u,.1,.93)*.95),s.lerp(Ia,P*C**4*.73),[0,h(d),l(d),m,m*(.49+w),s,.055+P*C**4*.74]});for(const d of[-1,1]){const x=(m,u)=>{const w=2.04-4.4*m**1.73+.35*ge(Xt*m),P=5.15*(1-m**.8)**.64+.1,C=.28*m*ge(23*m)**2*Nt(u,10);return[d*(.78+m*8.22),.05+.84*ge(m*Xt)+.38*ge(Xt*u)-.53*m-.31*u+.07*ge(45*m)*u,w-P*u-C]};i(e?52:108,e?18:38,(m,u)=>{const[w,P,C]=x(m,u),b=Nt(Math.max(0,bt(77*m+2*ge(4*m)-3.7*u)),8),z=Nt(Math.max(0,ge(20*u+2*m+ge(12*m))),4),M=Rt(u,.62,.94);s.copy(Qs).lerp(ca,.38+.32*z+.28*ge(4*m)).lerp(la,.72*M);const k=Math.max(1-Rt(u,.02,.12),Rt(u,.91,.99));return s.lerp(fa,b*.47).lerp(Jo,k*.98),[w,P,C,s,.11+b*.29+k*.62]}),i(56,8,(m,u)=>{const[w,P,C]=x(m,0),b=.22*(1-m)+.012;return[w,P+b*ge(u*$o),C+b*bt(u*$o),s.copy(la).lerp(Jo,m**3),.1]});for(let m=0;m<29;m++){const u=m/31+.032,w=.59+.17*ge(u*13),[P,C,b]=x(u,w),z=(.049+.04*ge(m*3.49)**2)*(1-.52*u);r(P,C,b,z,z*1.1,z*1.43,m%3?fa:ei,1.95)}c(30,12,(m,u)=>{const w=.47*Nt(1.001-m,.72);return[d*(1.06+.74*m-.2*ge(Xt*2*m)),.02-.51*ge(m*Xt)+.34*m,1.8+2.17*m,w,w*.62,ge(u)>.22?ca:Jo,.12+.8*m]}),r(1.37*d,.08,1.62,.39,.35,.53,la,.03),r(1.57*d,.046,1.81,.22,.21,.34,Jo,1.1),r(1.66*d,.052,1.945,.171,.17,.235,gc,.022),r(1.74*d,.129,2.083,.064,.059,.07,Ia,2.2);for(let m=0;m<2;m++)c(64,7,u=>{const w=(m?.09:.16)*Nt(1.01-u,.58),P=(m?2.6:1.21)+2.65*u,C=Nt(Math.max(0,ge(u*18)),6);return[d*(P+.45*ge(8*u)),.27-.53*u+.34*bt(2*u),-1.62-(m?6.7:8.9)*u,w,w*.8,s.copy(m?Jo:Qs).lerp(fa,C),.5+C*1.3]});for(let m=0;m<16;m++){const u=.14+m*.043,w=f(u);r(.58*w*d,h(u)+.392*w,l(u),.11,.065,.11,m%4?fa:Jo,1.42)}}c(80,9,d=>{const x=.19*Nt(1.01-d,.73);return[0,-.26,-3.5-9.8*d,x,x,s.copy(ca).lerp(Ia,d),.2+1.3*d**4]});const v=new be;v.setAttribute("position",new ae(n,3).setUsage(qo)),v.setAttribute("color",new ae(o,3)),v.setAttribute("lamp",new ae(a,1)),v.setIndex(t),v.computeVertexNormals(),v.boundingSphere=new Pa(_n(0,0,-4),15);const p=v.attributes.position,y=[];for(let d=0;d<p.count;d++){const x=p.getX(d),m=p.getZ(d),u=Rt(_a(x),1.42,9),w=Rt(-m,2.85,13.2);u+w>0&&y.push([d,x,p.getY(d),m,u,w])}return{geometry:v,deform(d,x,m){for(const[u,w,P,C,b,z]of y){const M=ge(d-1.37*b+C*.165),k=x*2.03+C*.77;p.setXYZ(u,w*(1-.12*b*M*M)+z*ge(k)*1.46,P+m*b*M+z*(ge(k+.7)+.24*bt(d)),C+.19*b*bt(d+b))}p.needsUpdate=!0,v.computeVertexNormals()}}}function bc(e,n,t){const o=xc(t),a={value:1},s={value:0},i=new vt({vertexColors:!0,side:Se,roughness:.43,metalness:.19});i.onBeforeCompile=x=>{Object.assign(x.uniforms,{radiance:a,seconds:s}),x.vertexShader=`attribute float lamp;varying float flux;varying vec3 localRay;
`+x.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
flux=lamp;localRay=position;`),x.fragmentShader=`uniform float radiance,seconds;varying float flux;varying vec3 localRay;
`+x.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      float silk=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
      float pulse=pow(.5+.5*cos(localRay.z*1.68+seconds*3.-abs(localRay.x)),5.);
      float ripple=.5+.5*sin(36.*localRay.x+6.*sin(localRay.z*2.));
      diffuseColor.rgb*=.91+.09*ripple;
      totalEmissiveRadiance+=radiance*(diffuseColor.rgb*(.28+.8*pulse)*flux+vec3(.04,.22,.32)*silk);`)};const r=new le(o.geometry,i);r.name="Небесный скат",r.castShadow=r.receiveShadow=!0,e.add(r);const c=new xn([[-10,27,-34],[7,23,-19],[23,21,6],[61,31,22],[53,28,66],[-13,26,67],[-55,28,36],[-32,19,-2],[-52,26,-36],[-24,31,-78],[31,29,-68],[57,31,-35],[24,31,-8],[-2,17,9],[-40,22,19],[-61,33,-22],[-30,23,-47]].map(([x,m,u])=>_n(x,Math.max(m,n.height(x,u)+15),u)),!0);c.arcLengthDivisions=800;const l=c.getLength(),f=_n(),h=_n(),v=_n();let p=0,y=2.4,d=0;return{subject:{id:"manta",position:r.position,radius:9.8},update(x,m){const u=1-Rt(x.weight,3.09,4.64),w=3.2+1.2*(1-u)+x.wind*.22;p=(p+m*w)%l,y+=m*(1.61+.64*(1-u)),d=vc(d,u*6-x.rain*2,.76,m);const P=p/l;c.getPointAt(P,v),c.getTangentAt(P,f),c.getTangentAt((P+.016)%1,h);const C=n.height(v.x,v.z);v.y=Math.max(C+11,v.y+d+.63*ge(y-.6)),r.position.copy(v);const b=f.z*h.x-f.x*h.z;r.rotation.set(-Math.asin(ie.clamp(f.y,-.45,.45)),Math.atan2(f.x,f.z),ie.clamp(-b*1.45+x.angle*.73,-.77,.77),"YXZ"),s.value=x.time,a.value=1.77-1.17*x.day+u*.51,o.deform(y,x.time,2.66+1.26*(1-u))}}}const{sin:ke,cos:Ht,atan2:ti,PI:or}=Math,Eo=2042172,kn=3687784,Ea=13592374,Sn=16757586,nr=16771016,oi=8978421;function yc(e){const n=e();n.tube([[0,0,-.55,.023],[0,0,-.24,.088,.09],[0,0,.05,.15,.145],[0,0,.22,.124,.113],[0,.02,.34,.069,.068]],kn),n.tube([[0,-.018,-.42,.02],[0,-.06,-.14,.096,.066],[0,-.073,.12,.114,.092],[0,-.03,.26,.078,.082],[0,.025,.375,.062]],nr),n.egg(0,.055,.395,.108,.108,.156,Eo),n.tube([[0,.057,.475,.092,.072],[0,.055,.573,.054,.04],[0,.017,.654,.004]],Sn,6);for(const a of[-1,1])n.egg(a*.093,.066,.431,.017,.023,.019,Sn),n.egg(a*.103,.07,.436,.011,.013,.012,Eo),n.tube([[.044*a,.128,.44,.024],[.087*a,.159,.27,.032],[.103*a,.179,.078,.001]],Ea,5),n.ribbon([[0,.01,-.25],[a*.055,0,-.26],[a*.15,.018,-.59],[a*.31,.093,-1.01]],[[.038*a,0,-.26],[a*.17,0,-.42],[a*.24,.037,-.69],[a*.31,.093,-1.01]],Eo),n.tube([[.131*a,.013,-.51,.019],[a*.22,.041,-.69,.021],[a*.31,.093,-1.01,.001]],Sn,4);const t={},o={};for(const a of[-1,1]){const s=t[a]=e(),i=o[a]=e(),r=(c,l,f)=>{for(let h=1;h<l[0].length-1;h++){const v=p=>l.map(y=>[y[0]*a,y[1]+Math.sin((p-1)*or/(y.length-2))*.035,y[p]]);c.ribbon(v(h),v(h+1),f[h-1])}};r(s,[[.06,0,.18,.118,.082,-.121,-.31],[.335,.055,.22,.144,.09,-.206,-.38],[.62,.064,.16,.068,.025,-.22,-.38],[.804,0,.126,.036,.009,-.17,-.35]],[Eo,Sn,Ea,kn]),r(i,[[0,0,.126,.036,.009,-.17,-.35],[.2,.01,.116,.025,-.01,-.18,-.314],[.45,.085,.041,-.019,-.045,-.19,-.26],[.6,.118,-.03,-.072,-.104,-.156,-.2]],[Eo,Sn,Ea,kn]);for(let c=0;c<6;c++){const l=.126*c,f=.041+c*.005,h=-.394+.007*ke(c);s.ribbon([[a*(.094+l),f,-.23],[a*(.12+l),f-.027,h]],[[a*(.23+l),f,-.23],[a*(.153+l),f-.028,h-.024]],kn)}for(let c=0;c<6;c++){const l=.075+.104*c,f=.012+.019*c,h=-.395+c*.015,v=.163+.147*c;i.ribbon([[a*l,f,-.073],[a*(l+.09),f+.027,h*.68],[a*v,f+.117,h-.04]],[[a*(l+.12),f,-.078],[a*(l+.21),f+.05,h*.59],[a*v,f+.117,h-.04]],c%2?Eo:kn)}}return{body:n,arm:t,wrist:o}}function wc(e){const n=e(),t={};n.egg(0,0,0,.013,.016,.09,Eo);for(const o of[-1,1]){const a=t[o]=e();for(const[s,i,r,c]of[[0,.109,.084,.094],[.016,-.036,.076,.067]]){const l=i>0,f=2366529,h=l?1755587:5402602,v=l?.023:-.017;a.ribbon([[0,0,v],[.064*o,s,i-.086]],[[0,0,v+.041],[.082*o,s,i-.008]],f),a.ribbon([[0,.002,v+.009],[.068*o,s+.004,i-.078]],[[0,.002,v+.03],[.062*o,s+.004,i-.014]],h,.5),a.egg(.098*o,s,i-.047,r,.008,c,f),a.egg(.095*o,s,i-.047,r*.9,.012,c*.87,h,.48),a.egg(.137*o,s,i-.047,.022,.013,.028,4007521),a.egg(.137*o,s,i-.047,.012,.015,.016,l?16764501:oi,.62);for(const p of[-1,1])a.tube([[.014*o,.004,v+.016,.002],[.088*o,s+.013,i-.043+p*.023,.002],[.146*o,s+.009,i-.04+p*.043,.001]],f,4),a.egg(.102*o,s,i-.047+p*.62*c,.007,.014,.009,nr,.8)}a.tube([[.067*o,.016,-.064,.012],[.108*o,.028,-.155,.011],[.135*o,.029,-.21,.001]],oi,4,.47),n.tube([[0,.012,.09,.0025],[.044*o,.028,.137,.002]],4729174,4)}return{body:n,wings:t}}function Mc(e,n,t,o,a){const{pose:s,part:i,batch:r,subject:c}=e,l=yc(i),f=r(l.body),h={},v={};for(const z of[-1,1])h[z]=r(l.arm[z]),v[z]=r(l.wrist[z]);const p=[];function y(z,M,k,g,A,S,T,q){const _=[];for(let I=0;I<(o?q-1:q);I++){const $=Math.ceil(I/2);_.push({subject:c("sailwing",1.13),row:$,side:$?I%2?1:-1:0,phase:t()*or*2,scale:.81+.3*t(),height:0})}p.push({x:z,z:M,r:k,rz:g,high:A,ang:S,speed:T,birds:_})}y(-19,-1,31,38,17.7,.31,.114,7),y(-30,-37,47,43,22,1.49,-.092,6),y(2,1,18,14,8.6,2.7,-.22,3),y(38,40,52,44,16,3.2,.12,6),o||(y(8,-103,90,63,25,.18,-.067,8),y(-80,12,51,74,21,1.2,.096,7),y(130,35,77,92,23,3.9,-.076,6));const d=wc(i),x=r(d.body),m={1:r(d.wings[1]),"-1":r(d.wings[-1])},u=[];for(const[z,M,k]of[[-2.1,3.4,4],[4,.42,3],[-9,-6,3],[62,38,3],[16,77,4],[-43,-42,4],[40,-47,5],[-27,-21,3],[10,-28,3],[-80,30,3]])for(let g=0;g<k-(o?1:0);g++){const A=t()*6.28;u.push({subject:c("glimmer",.2),x:z+ke(A),z:M+Ht(A),scale:.54+.33*t(),phase:A,f:.53+t()*.41,avoid:0})}const{lerp:w,clamp:P}=ie;let C=0,b=0;return(z,M)=>{const{time:k,weight:g,rain:A,camera:S}=z,T=P(Math.sqrt(g/4.2),.72,1.4);C+=M*(T+.12*A),b+=M*T;for(const q of p){const{x:_,z:I,r:$,rz:L,high:D,ang:F,speed:V}=q;for(const R of q.birds){const U=C-.58*R.row,j=F+U*V,E=R.side*(R.row*2.23+.39*ke(R.phase+k*.85)),B=_+($+E)*ke(j),G=I-(L+E)*Ht(j),O=ti(V*$*Ht(j),V*L*ke(j)),N=b*10+R.phase,X=.08+.92*ie.smoothstep(ke(.94*k+R.phase*.32)+A*.5,-.08,.73),K=ke(N-.23)*.093*X,Z=a(B,G),H=a(B+ke(O)*5,G+Ht(O)*5),Q=D+ke(U*.34+R.phase)*.88+1.1*ke(j*2)-4.2*A,Y=Math.max(Z,H,Q)+R.row*.4;R.height=R.height?Math.max(Z-1.5,ie.damp(R.height,Y,1.8,M)):Y;const ee=R.subject.position.set(B,R.height+K,G);if(ee.distanceToSquared(S.position)>(o?166:245)**2)continue;const te=(V>0?1:-1)*(.24+.17*Ht(j*2))+.14*ke(.81*k+R.phase)+z.down.x,re=s(null,B,ee.y,G,-.054+.059*ke(k+R.phase),O,te,R.scale);f(re);for(const ve of[-1,1]){const Ae=.118+.114*Ht(k+R.phase)+.57*X*ke(N),Pe=.071+.37*X*ke(N-1.44),ye=s(re,0,0,0,0,0,Ae*ve);h[ve](ye),v[ve](s(ye,.804*ve,0,0,0,0,Pe*ve))}}}for(const q of u){const _=q.subject.position,I=k*q.f+q.phase,$=q.x-S.position.x,L=q.z-S.position.z,D=Math.hypot($,L);q.avoid=ie.damp(q.avoid,P((1.7-D)*.53,0,.58),3.8,M);const F=q.x+.76*ke(I)+.27*Ht(2.8*I)+$*q.avoid,V=q.z+.62*Ht(I*1.36)+.41*ke(1.88*I)+L*q.avoid,R=n.height(F,V)+w(.99+.36*ke(2.1*I)+.19*ke(k*3.7+q.phase),.41,A*.84)+q.avoid;if(_.set(F,R,V),D>(o?20:37))continue;const U=ti(.76*Ht(I)-.756*ke(2.8*I),-.843*ke(I*1.36)+.771*Ht(1.88*I)),j=s(null,F,R,V,.35*ke(k*3+q.phase),U,.23*ke(I*1.5),q.scale);x(j);const E=.4+.74*ke(k*19+q.phase);for(const B of[-1,1])m[B](s(j,0,0,0,0,0,B*E))}}}const{sin:ue,cos:Ee,atan2:An,hypot:Fo,abs:rn,PI:Oo}=Math,Uo=Oo*2,{clamp:go,lerp:Mo,damp:Fa,smoothstep:Ua}=ie,Ue=(...e)=>new J(...e),zc=Ue(0,1,0),ar=Ue(1,0,0);class He{constructor(n=!1){this.detail=n}vertices=[];index=[];colors=[];glow=[];add(n,t,o,a,s=0){this.vertices.push(n,t,o),this.colors.push(a.r,a.g,a.b),this.glow.push(s)}tube(n,t,o=8,a=0){const s=this.vertices.length/3,i=n.map(h=>Ue(h[0],h[1],h[2])),r=Ue(),c=Ue(),l=Ue();for(let h=0;h<n.length;h++){const[v,p,y,d,x=d,m=t,u=a]=n[h];r.subVectors(i[Math.min(i.length-1,h+1)],i[Math.max(0,h-1)]).normalize(),h||l.copy(rn(r.x)>.86?zc:ar),c.crossVectors(r,l).normalize(),l.crossVectors(c,r).normalize();const w=new oe(m);for(let P=0;P<o;P++){const C=Uo*P/o,b=d*Ee(C),z=x*ue(C);if(this.add(v+l.x*b+c.x*z,p+l.y*b+c.y*z,y+l.z*b+c.z*z,w,u),h){const M=s+h*o+P,k=s+h*o+(P+1)%o;this.index.push(M-o,k-o,M,M,k-o,k)}}}const f=s+o*(n.length-1);for(let h=1;h<o-1;h++)this.index.push(s,s+h+1,s+h,f,f+h,f+h+1)}egg(n,t,o,a,s,i,r,c=0){const l=a+s+i<.19,f=this.detail?l?10:19:l?6:a+s+i>.46?10:8,h=this.detail?l?7:13:l?4:6,v=[];for(let p=0;p<=h;p++){const y=.085+p*(Oo-.17)/h;v.push([n,t,o-i*Ee(y),a*ue(y),s*ue(y)])}this.tube(v,r,f,c)}ribbon(n,t,o,a=0){const s=new oe(o);for(let i=0;i<n.length;i++){const r=this.vertices.length/3;this.add(...n[i],s,a),this.add(...t[i],s,a),i&&this.index.push(r-2,r-1,r,r,r-1,r+1)}}geometry(){const n=new be;return n.setAttribute("position",new ae(this.vertices,3)),n.setAttribute("color",new ae(this.colors,3)),n.setAttribute("luminescence",new ae(this.glow,1)),n.setIndex(this.index),n.computeVertexNormals(),n}}function kc(e,n){const t=new Ot({side:Se,vertexColors:!0}),o={value:.3},a={value:Ue()},s={value:.5};t.onBeforeCompile=M=>{M.uniforms.eyraGlow=o,M.uniforms.sunBeam=s,M.uniforms.sunDir=a,M.vertexShader=`attribute float luminescence; varying float luminous; varying vec3 coat;
`+M.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
luminous = luminescence;coat = position;`),M.fragmentShader=`varying float luminous; varying vec3 coat; uniform float eyraGlow,sunBeam;uniform vec3 sunDir;
`+M.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        float glint=1.-smoothstep(.008,.035,diffuseColor.r);
        vec3 V=normalize(vViewPosition),L=mat3(viewMatrix)*sunDir;
        float rim=pow(1.-clamp(dot(normal,V),0.,1.),3.);
        vec3 fur=coat*vec3(543.,118.,423.);
        float flick=sin(fur.x+sin(fur.y)+1.4*cos(.2*fur.z))*sin(1.31*fur.z+fur.y*.73);
        float sheen=.90+.13*flick;
        diffuseColor.rgb*=mix(1.,sheen,(1.-glint)*(1.-smoothstep(2.,11.,length(vViewPosition))));
        totalEmissiveRadiance += diffuseColor.rgb*luminous*eyraGlow*1.31;
        totalEmissiveRadiance += vec3(.32,.64,.75)*(.065+.1*luminous)*rim;
        totalEmissiveRadiance += vec3(1.,.63,.28)*rim*max(.0,dot(normal,L)+.52)*sunBeam*.63;
        totalEmissiveRadiance += glint*vec3(.34,.69,1.)*pow(max(0.,normal.y),3.)*.19;
        totalEmissiveRadiance += vec3(.73,.87,1.)*glint*pow(max(0.,dot(reflect(-L,normal),V)),46.)*sunBeam;`)};const i=[],r=[],c=new bn,l=Ue();let f=0;function h(){return f===r.length&&r.push(new Je),r[f++]}function v(M,k=0,g=0,A=0,S=0,T=0,q=0,_=1,I=_,$=_){const L=h().makeRotationFromEuler(c.set(S,T,q,"YXZ"));return L.scale(l.set(_,I,$)).setPosition(k,g,A),M?L.premultiply(M):L}const p=Ue(),y=Ue(),d=Ue();function x(M,k,g){y.subVectors(k,M);const A=y.length();return y.divideScalar(A||1),d.crossVectors(ar,y).normalize().multiplyScalar(g),p.crossVectors(y,d),h().makeBasis(p,y.multiplyScalar(A),d).setPosition(M)}function m(M,k=t,g=96){const A=new Gt(M.geometry(),k,g);return A.frustumCulled=!1,A.castShadow=A.receiveShadow=k===t,A.instanceMatrix.setUsage(qo),A.count=0,A.name="Sfera · fauna",e.add(A),i.push(A),(S,T)=>{A.count>=g||(A.setMatrixAt(A.count,S),T&&A.setColorAt(A.count,T),A.count++)}}const u=new Ze({color:1511192,transparent:!0,opacity:.29,depthWrite:!1,side:Se,polygonOffset:!0,polygonOffsetFactor:-1});u.onBeforeCompile=M=>{M.vertexShader=`varying vec2 contact;
`+M.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
contact = position.xz;`),M.fragmentShader=`varying vec2 contact;
`+M.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
diffuseColor.a*=1.-smoothstep(.12,1.,length(contact));`)};const w=new He;w.ribbon([[-1,0,-1],[1,0,-1]],[[-1,0,1],[1,0,1]],16777215);const P=m(w,u);function C(M,k){const g={id:M,position:Ue(),radius:k};return n.push(g),g}function b(M){f=0,a.value.copy(M.sun),s.value=M.direct,o.value=1.46-.93*M.day;for(const k of i)k.count=0}function z(){for(const M of i)M.visible=!!M.count,M.instanceMatrix.needsUpdate=!0,M.instanceColor&&(M.instanceColor.needsUpdate=!0)}return{subject:C,begin:b,finish:z,batch:m,bone:x,pose:v,shadow:P,part:()=>new He}}const Do=13201729,ao=6501962,Bo=2629169,Pn=16038763,zt=16773072,$t=5569505,sr=16757040,Tn=13887217,Qo=5001093,Cn=3548745;function Sc({batch:e}){const n=new He,t=new He,o=new He,a=new He,s=new He,i=new He,r=new He;n.tube([[0,0,-.8,.07,.12],[0,.004,-.68,.243,.335],[0,.035,-.5,.301,.369],[0,.006,-.22,.309,.337],[0,-.021,.07,.332,.391],[0,.014,.391,.32,.436],[0,0,.603,.252,.337],[0,.036,.714,.12,.18]],Do,13),n.tube([[0,-.166,-.71,.071,.089],[0,-.217,-.45,.217,.11],[0,-.24,-.1,.231,.127],[0,-.274,.251,.284,.17],[0,-.15,.51,.245,.229],[0,.02,.72,.106,.144]],zt,11),n.tube([[0,.09,-.794,.077,.081],[0,.283,-.605,.134,.103],[0,.306,-.381,.16,.09],[0,.272,-.19,.137,.105],[0,.333,.161,.084,.08],[0,.407,.372,.073,.071],[0,.41,.51,.022,.025]],ao);for(const c of[-1,1]){for(let l=0;l<5;l++){const f=-.53+l*.142;n.tube([[.072*c,.308,f,.049],[.229*c,.253,f-.039,.038],[.297*c,.118,f-.059,.027],[.305*c,.01,f-.019,.005]],l%2?Pn:zt,6)}for(let l=0;l<5;l++)n.egg(c*(.314-.012*Ee(l)),.049+.044*ue(l*4),-.442+l*.117,.016,.027,.023,zt,.12);n.egg(.187*c,.011,.413,.163,.328,.213,Do),n.egg(.176*c,.009,-.517,.173,.313,.216,Do)}t.tube([[0,-.071,0,.267,.228],[0,.153,.104,.232,.253],[0,.319,.193,.186,.19],[0,.517,.234,.132,.135],[0,.677,.271,.129,.141]],Do,11),t.tube([[0,-.085,.103,.192,.121],[0,.107,.26,.176,.12],[0,.291,.317,.128,.091],[0,.52,.31,.074,.082],[0,.667,.334,.077,.112]],zt);for(let c=0;c<10;c++){const l=c/10;t.tube([[0,.03+.56*l,-.065+.241*l,.073],[0,.107+.56*l,-.214+.335*l,.051],[0,.167+.52*l,-.252+.361*l,.001]],c%2?ao:Bo,6)}o.tube([[0,.033,-.169,.038,.089],[0,.053,-.088,.172,.191],[0,.054,.067,.19,.196],[0,.016,.163,.159,.148],[0,-.043,.312,.099,.095],[0,-.051,.401,.096,.084]],Do,12),o.tube([[0,-.03,-.114,.092,.073],[0,-.079,.044,.148,.096],[0,-.095,.237,.095,.067],[0,-.099,.364,.093,.055]],zt),o.egg(0,-.026,.39,.11,.062,.067,Bo),o.egg(0,.147,.148,.078,.064,.08,Pn),o.egg(0,.154,.216,.037,.032,.011,$t,.82);for(const c of[-1,1]){o.egg(.169*c,.086,.126,.047,.057,.073,Bo),o.egg(.193*c,.088,.148,.027,.043,.049,sr),o.egg(.207*c,.091,.16,.023,.034,.033,Bo),o.egg(.219*c,.104,.175,.011,.012,.012,zt,.74),o.tube([[.126*c,.166,.019,.032],[.174*c,.148,.133,.026],[.118*c,.052,.264,.007]],zt,6),o.tube([[.143*c,.029,.057,.031],[.163*c,.011,.161,.019],[.077*c,-.067,.346,.012]],ao,6),o.tube([[.063*c,.089,-.042,.057,.072],[.239*c,.174,-.113,.069,.104],[.351*c,.21,-.112,.044,.08],[.43*c,.264,-.116,.003,.004]],Do),o.tube([[.109*c,.126,-.027,.034,.041],[.253*c,.178,-.042,.039,.076],[.36*c,.226,-.077,.002,.001]],ao),o.tube([[.071*c,.152,.012,.066],[.118*c,.345,-.091,.058],[.209*c,.51,-.186,.049],[.366*c,.633,-.247,.036,.036,Pn],[.494*c,.794,-.25,.026,.026,$t,.81],[.526*c,.985,-.243,.003,.003,$t,1]],ao);for(const[l,f,h,v,p,y]of[[.135,.37,-.11,.299,.58,.052],[.211,.508,-.18,.264,.789,-.1],[.344,.627,-.24,.453,.739,-.439],[.405,.691,-.237,.393,.915,-.22]])o.tube([[c*l,f,h,.037],[c*Mo(l,v,.78),Mo(f,p,.61),Mo(h,y,.74),.019,.019,$t,.89],[c*v,p,y,.004,.004,$t,1]],Pn,6)}a.tube([[0,0,0,.077],[0,-.154,-.114,.065],[0,-.361,-.13,.035],[0,-.468,-.201,.089,.089,zt],[0,-.591,-.224,.008,.008,Pn]],ao),s.tube([[0,0,0,.133],[0,.231,0,.148],[0,.494,0,.12],[0,.804,0,.065],[0,1,0,.057]],Do),s.egg(0,.994,0,.067,.091,.068,ao),i.tube([[0,0,0,.058],[0,.215,0,.054],[0,.52,0,.042,.042,ao],[0,.85,0,.035,.035,Bo],[0,1,0,.049,.049,zt]],ao,7),r.egg(0,.075,0,.052,.064,.054,zt);for(const c of[-1,1])r.egg(.029*c,.05,.025,.034,.05,.087,Bo);return{body:e(n),neck:e(t),head:e(o),tail:e(a),upper:e(s),lower:e(i),hoof:e(r)}}function Ac({batch:e}){const n=new He(!0),t=new He(!0),o=new He,a=new He,s=new He,i=new He,r=new He;n.tube([[0,-.209,-.083,.12],[0,-.125,-.061,.213,.261],[0,.024,.002,.194,.237],[0,.214,.039,.151,.171],[0,.294,.062,.084,.115]],Qo,12),n.egg(0,.008,.107,.155,.249,.148,Tn),n.egg(0,.119,.216,.077,.081,.026,$t,.51),t.egg(0,.023,.044,.234,.199,.22,Qo),t.egg(0,-.036,.115,.208,.127,.174,Tn),t.egg(0,-.061,.285,.036,.021,.023,Cn),t.egg(-.009,-.054,.306,.012,.004,.003,16758461,.2);for(let c=-1;c<=1;c++)t.egg(.033*c,.149-.019*rn(c),.215,.009,.011,.008,$t,.76);for(const c of[-1,1]){t.egg(.134*c,.024,.192,.083,.088,.069,Cn),t.egg(.14*c,.021,.209,.079,.08,.061,sr),t.egg(.149*c,.03,.226,.069,.067,.056,Bo),t.egg(.143*c,.053,.278,.015,.017,.012,zt,.9),t.egg(.17*c,.012,.277,.008,.009,.006,11467007,.45),t.tube([[0,-.079,.283,.003],[.021*c,-.09,.278,.0035],[.044*c,-.083,.277,.002]],Cn,5),t.egg(.193*c,-.051,.153,.034,.028,.039,16745067),t.tube([[.16*c,.094,.17,.023],[.206*c,.107,.105,.012],[.236*c,.094,.011,.004]],$t,5,.81);for(let l=0;l<3;l++)t.tube([[.079*c,-.051,.255,.004],[.233*c,-.089+.037*l,.271,.003],[.306*c,-.084+.049*l,.184,.001]],zt,4)}a.tube([[0,0,0,.051],[0,.142,0,.094,.047],[0,.306,-.018,.082,.045],[0,.44,-.048,.016,.021,Cn]],Qo),a.tube([[0,.056,.021,.025],[0,.166,.038,.068,.017],[0,.314,.011,.048,.018],[0,.397,-.018,.006,.006,$t,.7]],16422022,7),a.egg(0,.42,-.043,.03,.055,.028,$t,.85),o.tube([[0,0,0,.088],[0,-.051,-.219,.093],[0,.022,-.388,.091],[0,.111,-.544,.096,.096,$t,.25],[0,.161,-.679,.001,.001,Tn]],Qo,9),s.egg(0,-.032,.008,.108,.19,.135,Qo),i.egg(0,.04,.049,.078,.048,.158,Cn);for(const c of[-1,0,1])i.egg(c*.033,.049,.183,.019,.026,.036,Tn);return r.tube([[0,0,0,.049],[0,-.117,.021,.043],[0,-.145,.146,.044,.044,Tn]],Qo),{body:e(n),head:e(t),ear:e(a),tail:e(o),arm:e(r),thigh:e(s),foot:e(i)}}function Pc(e,n){const t=new Map,o=(i,r)=>Math.floor(i/8)*1024+Math.floor(r/8);for(const i of n){const r=i.r+5;for(let c=Math.floor((i.x-r)/8);c<=Math.floor((i.x+r)/8);c++)for(let l=Math.floor((i.z-r)/8);l<=Math.floor((i.z+r)/8);l++){const f=c*1024+l;t.has(f)||t.set(f,[]),t.get(f).push(i)}}const a=(i,r,c)=>{const l=t.get(o(i,r));if(l){for(const f of l)if((i-f.x)**2+(r-f.z)**2<(f.r+c)**2)return!0}return!1};function s(i,r){let c=e.height(i,r)+6.1;const l=t.get(o(i,r));if(l){for(const f of l)if(f.top+2.7>c){const h=Fo(i-f.x,r-f.z);c=Math.max(c,f.top+2.7-Math.max(0,h-f.r-1.5)*2.6)}}return c}return{occupied:a,clearance:s}}function Tc(e,n,t,o,a){const{height:s,pools:i}=n,{pose:r,bone:c,subject:l,shadow:f}=e,h=[],v=Sc(e),p=Ac(e);function y(g,A,S){const T=g.r;if(a(A,S,T)||Fo(A-2.6,S-1)<T+1.24||Fo(A-13,S+20)<10||Fo(A+68,S+57)<7)return!1;for(const q of i)if(Fo(A-q.x,S-q.z)<q.r+(g.small?1.3:2.2))return!1;if((n.route?.near(A,S)?.d??99)<2.4+T||A>2.1&&A<10&&S<-2.5&&S>-14&&n.path(A,S)<1.12||rn(s(A-T,S)-s(A+T,S))>.98*T||rn(s(A,S+T)-s(A,S-T))>.98*T)return!1;for(const q of h)if(q!==g&&(q.x-A)**2+(q.z-S)**2<(q.r+T+.15)**2)return!1;return!0}function d(g,A,S,T,q=!1){const _=Uo*t(),I=T*(q?.315:.89),$={x:g,z:A,scale:T,r:I,small:q,yaw:S,heading:S,ph:_,timer:2+6*t(),stride:_,remaining:0,speed:0,watch:0,tilt:0,hop:null};for(let L=0;L<=110&&($.x=g+.57*Math.sqrt(L)*ue(L*2.4+_),$.z=A+.57*Math.sqrt(L)*Ee(L*2.4+_),!y($,$.x,$.z));L++)if(L===110)return;$.homeX=$.x,$.homeZ=$.z,$.subject=l(q?"plash":"veilor",q?.53*T:T*1.27),$.color=new oe().setRGB(.86+.17*t(),.81+.24*t(),.78+.26*t()),h.push($)}d(-9.85,-12.81,1.12,1.096),d(-13.61,-14.9,.93,.77),d(-16.9,-11.8,-1.02,.94);for(const[g,A]of[[41,-47],[-38,-28],[16,56],[-52,-70],[65,10],[-77,16],[0,-90]])for(let S=0;S<(o?2:3);S++)d(g+3.52*S-2,A-S*1.62,t()*Uo,.714+.35*t());for(const g of i){const A=g===i[0]?-.94:2.48;for(let S=0;S<(o?3:4);S++){const T=A+S*1.42;d(g.x+ue(T)*(g.r+1.93),g.z+Ee(T)*(g.r+1.93),-T,.87+t()*.29,!0)}}for(let g=0;g<19;g++){const A=2.4*g+t()*.28,S=118+t()*212,T=ue(A)*S,q=Ee(A)*S;d(T,q,A,.89+.2*t()),d(T+3.6,q+1.1,A+.41,.68+.22*t())}const x=g=>An(ue(g),Ee(g));function m(g,A,S){const T=Fo(g.x-g.homeX,g.z-g.homeZ),q=An(g.homeX-g.x,g.homeZ-g.z),_=A?S+Oo:T>(g.small?2.1:3.3)?q:g.yaw,I=(g.small?.78:2.29)*(.76+t()*.86)*(A?1.41:1);for(let $=0;$<13;$++){const L=_+(t()-.5)*Math.min(Uo,.91+$*.62);let D=!0;for(let F=.4;F<I+.4;F+=.4){const V=g.x+ue(L)*Math.min(F,I),R=g.z+Ee(L)*Math.min(F,I);if(!y(g,V,R)){D=!1;break}}if(D){g.heading=L,g.remaining=I,g.timer=(g.small?1.65:6)*(.53+t());return}}g.timer=.6+t()*.67}function u(g,A,S){const T=A.camera.position.x-g.x,q=A.camera.position.z-g.z,_=Fo(T,q),I=An(T,q),$=_<(g.small?1.93:3.57);if(_>94){g.subject.position.set(g.x,s(g.x,g.z)+g.scale*(g.small?.54:1.33),g.z);return}const L=1-Ua(_,2.4,g.small?5.8:10),D=go(A.weight,1.6,9),F=Math.sqrt(D/4.2);if(g.hop){const Z=g.hop;Z.elapsed+=S;const H=Math.min(1,Z.elapsed/Z.duration),Q=H*(1-H);g.x=Mo(Z.x,Z.nextX,H)-.5*Z.ax*Q*Z.duration*Z.duration,g.z=Mo(Z.z,Z.nextZ,H)-.5*Z.az*Q*Z.duration*Z.duration,g.lift=Math.max(0,Mo(Z.y,Z.nextY,H)+.5*Z.g*Q*Z.duration*Z.duration-s(g.x,g.z)),H>=1&&(g.hop=null,g.timer=$?.06:g.timer)}else{g.lift=0,g.remaining<=0&&(g.timer-=S*F,(g.timer<=0||$&&g.timer>.48)&&m(g,$,I));const Z=x(g.heading-g.yaw);if(g.yaw+=go(Z,-1,1)*Math.min(1,S*(g.small?6:2.75)),g.small){if(g.remaining>0&&rn(Z)<.34){const H=g.x+g.remaining*ue(g.yaw),Q=g.z+g.remaining*Ee(g.yaw),Y=s(g.x,g.z),ee=s(H,Q),te=$?2.17:1.67,re=(te+Math.sqrt(Math.max(.32,te*te-2*D*(ee-Y))))/D;y(g,H,Q)&&(g.hop={x:g.x,z:g.z,y:Y,nextX:H,nextZ:Q,nextY:ee,elapsed:0,ax:D*A.down.x,az:D*A.down.z,g:D,duration:re}),g.remaining=0}}else{const H=g.remaining>0&&rn(Z)<.53?($?1.94:.7)*g.scale*F:0;g.speed=Fa(g.speed,H,5.7,S);const Q=Math.min(g.speed*S,g.remaining);if(Q){const Y=g.x+Q*ue(g.yaw),ee=g.z+Q*Ee(g.yaw);y(g,Y,ee)?(g.x=Y,g.z=ee,g.stride+=Q/(g.scale*1.34),g.remaining-=Q):g.remaining=0}}}g.watch=Fa(g.watch,L,3.2,S),g.tilt=Fa(g.tilt,Mo(.25*ue(1.22*A.time+g.ph),go(x(I-g.yaw),-.98,.98),g.watch),4.4,S);const V=g.x,R=g.z,U=s(V,R),j=g.scale;if(g.subject.position.set(V,U+j*(g.small?.54:1.33)+g.lift,R),_>(g.small?o?20:35:o?44:67))return;const E=.53*g.r,B=An(s(V+E,R)-s(V-E,R),2*E),G=An(s(V,R-E)-s(V,R+E),2*E),O=r(null,V,U+.035,R,G,0,B);if(_<28){const Z=j*(g.small?.35:.66)/(1+g.lift);f(r(O,0,0,0,0,g.yaw,0,Z,Z,Z*1.44))}const N=go((A.down.z*ue(g.yaw)-A.down.x*Ee(g.yaw))*.53,-.18,.18),X=go(G*Ee(g.yaw)-B*ue(g.yaw),-.35,.35),K=r(null,V,U,R,0,g.yaw,0,j);g.small?w(g,A,K,N,X):k(g,A,K,N,X)}function w(g,A,S,T,q){const _=A.time,I=g.ph,$=g.hop?g.hop.elapsed/g.hop.duration:0,L=ue(Oo*$),D=(g.hop?Ee(2*Oo*$):0)*.022,F=.017*ue(_*4.8+I),V=.078*A.rain,R=r(S,0,.324+F+g.lift/g.scale-D-V,0,q+.062+.26*L,.19*g.tilt,T);p.body(R,g.color);const U=r(R,0,.295,.084,-.123-.34*g.watch+.079*ue(_*2+I),g.tilt,.096*ue(_*2.3+I));p.head(U,g.color),p.tail(r(R,0,-.053,-.197,-.12+.153*Ee(3*_+I)+L*.54,.34*ue(2.4*_+I),0),g.color);for(const j of[-1,1]){const E=ue(13*_+j)*Math.max(0,Ee(.9*_+I+j))**16;p.ear(r(U,.123*j,.129,-.024,-.53+.37*g.watch-.57*L+.067*ue(4*_+I+j)+.15*E-.023*A.wind,.21*j,j*(-.25-.12*ue(_+I+j)-.36*A.rain)),g.color),p.thigh(r(R,.152*j,-.095,.031,.36+.43*L,0,.13*j),g.color),p.foot(r(S,.145*j,.012+g.lift/g.scale,-.039-.12*L,q-.34*L,0,0)),p.arm(r(R,.145*j,.108,.091,.29+.21*ue(_*3+j+I)-.5*L,0,.12*j))}}const P=Ue(),C=Ue(),b=Ue(),z=Ue(),M=Ue();function k(g,A,S,T,q){const _=A.time,I=g.ph,$=go(g.speed/.64,0,1),L=r(S,0,1.25+.018*ue(_*2.14+I)+.042*$*Ee(g.stride*2*Uo),0,q+.018*ue(g.stride*Uo)*$,0,T+.031*$*ue(g.stride*Uo));v.body(L,g.color),v.tail(r(L,0,.138,-.778,-.063+.091*ue(_*2+I),.59*ue(_*2.5+I),0),g.color);const D=Ua(ue(.401*_+I),.48,.95)*(1-$)*(1-g.watch),F=r(L,0,.091,.448,.035+.063*ue(_*1.64+I)+D*1.94-.089*g.watch,g.tilt*.57,0),V=r(F,0,.657,.302,.112+.046*ue(_*3.51+I)-.71*D-.113*g.watch,g.tilt*.57,.061*ue(.783*_+I));v.neck(F,g.color),v.head(V,g.color);for(const R of[-1,1])for(const U of[-1,1]){const j=(g.stride+(R===1?.51:0)+(U===1?.23:0))%1,E=go((j-.61)/.39,0,1),B=j<.61?(.305-j)*1.34:(Ua(E,0,1)-.5)*.8174,G=.165*ue(Oo*E)*$,O=Mo(.068*R*U,B,$);P.set(R*.177,-.033,U*.463-.045).applyMatrix4(L),C.set(R*.211,0,U*.464-.05+O).applyMatrix4(S);const N=s(C.x,C.z);C.y=N+g.scale*(.103+G),M.subVectors(C,P);const X=go(Math.sqrt(Math.max(0,1.33**2-M.lengthSq()/g.scale**2))*.355,.053,.36);z.set(Ee(g.yaw),0,-ue(g.yaw)).cross(M).normalize(),b.lerpVectors(P,C,.52).addScaledVector(z,-U*X*g.scale),v.upper(c(P,b,g.scale*(U===1?.89:1.12)),g.color),v.lower(c(b,C,g.scale),g.color),v.hoof(r(null,C.x,N+g.scale*G,C.z,.24*ue(E*Oo*2)*$,g.yaw,0,g.scale))}}return(g,A)=>{for(const S of h)u(S,g,A)}}function Cc(e,n,t,o=!1,a=n.colliders){const s=[],i=kc(e,s),r=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296,{occupied:c,clearance:l}=Pc(n,a),f=Mc(i,n,r,o,l),h=Tc(i,n,r,o,c),v=bc(e,n,o);return s.push(v.subject),{subjects:s,update(p,y,d){v.update(p,y),d?.(y),i.begin(p),f(p,y),h(p,y),i.finish()}}}function qc(e,n){const{terrain:t,walker:o}=n,a=e.getContext("2d"),s=e.width,i=111,r=s/(2*i),c=a.createImageData(s,s);for(let y=0;y<s;y++)for(let d=0;d<s;d++){const x=d/r-i,m=y/r-i,u=4*(d+s*y),w=t.height(x,m),P=t.height(x-.38,m-.38),C=t.height(x+.38,m+.38),b=fe(.98+(C-P)*.76,.49,1.9),z=w%2<.09||P%2>w%2,M=fe((w-1)*.075,0,1);let k=[34+42*M,61+32*M,60+20*M].map(g=>g*b+(z?9:0));for(const g of t.pools)Math.hypot(x-g.x,m-g.z)<g.r&&(k=[90,180,182]);c.data.set([...k,255],u)}a.putImageData(c,0,0),a.strokeStyle="rgba(218,223,220,0.13)";for(let y=0;y<=10;y++)a.beginPath(),a.moveTo(s*y/10,0),a.lineTo(s*y/10,s),a.moveTo(0,s*y/10),a.lineTo(s,s*y/10),a.stroke();const l=(y,d)=>[s/2+y*r,s/2+d*r],{route:f}=t;for(const[y,d,x]of[["#17242bcc",9,[]],["#ffb36b",5,[]],["#17242b",5,[2,7]]])a.beginPath(),a.setLineDash(x),a.strokeStyle=y,a.lineWidth=d,f.xs.forEach((m,u)=>u?a.lineTo(...l(m,f.zs[u])):a.moveTo(...l(m,f.zs[u]))),a.closePath(),a.stroke();a.setLineDash([]);for(const y of n.rail?.cars??[]){const{x:d,z:x}=y.root.position;a.beginPath(),a.arc(...l(d,x),8,0,7),a.fillStyle="#fff",a.fill(),a.strokeStyle="#d6521f",a.lineWidth=4,a.stroke()}a.font="700 19px Manrope, sans-serif",a.textAlign="center";for(const y of f.stations){const[d,x]=l(y.x,y.z);a.fillStyle="#17242b",a.fillRect(d-7,x-7,14,14),a.fillStyle="#ffdeab",a.fillRect(d-4,x-4,8,8)}a.textAlign="left";for(const[y,d]of[[0,1],[0,2],[2,3],[1,4],[0,5],[0,6],[0,8],[4,9],[10,11],[0,12]])a.beginPath(),a.setLineDash([4,6]),a.strokeStyle="#fff8",a.lineWidth=2,a.moveTo(...l(ot[y][1],ot[y][2])),a.lineTo(...l(ot[d][1],ot[d][2])),a.stroke();a.fillStyle="#ffdeab",a.font="600 23px Manrope, sans-serif",a.fillText("С",s-44,43),a.save();let h=o.pos.x,v=o.pos.z;const p=Math.max(1,Math.abs(h)/104,Math.abs(v)/104);a.translate(...l(h/p,v/p)),a.rotate(o.yaw),a.beginPath(),a.moveTo(0,-53),a.lineTo(-12,-20),a.lineTo(0,-26),a.lineTo(12,-20),a.closePath(),a.fillStyle="#fff",a.fill(),a.restore()}function ir(e,n){const{terrain:t,colliders:o}=e,a=Math.atan2(n.x,-n.z),s=Math.sin(a),i=-Math.cos(a);let r=null,c=-1/0;for(let l=0;l<24;l++)for(let f=-11;f<=11;f++){const h=130+6*l,v=f*8,p=Math.round((-s*h+i*v)/4)*4,y=Math.round((-i*h-s*v)/4)*4,d=t.height(p,y);if(d<13||o.some(w=>(w.x-p)**2+(w.z-y)**2<(w.r+3.5)**2))continue;const x=d-t.height(p+s*6,y+i*6);if(x<.85)continue;let m=-1;for(let w=-1;w<=1;w++)for(let P=3;P<=480;P+=P<80?3:8){const C=t.height(p+P*(s+w*.065*i),y+P*(i-w*.065*s));m=Math.max(m,(C-d-1.67)/P)}const u=d+x*.35-Math.abs(v)*.047-220*Math.max(-.03,m)-Math.abs(165-h)*.08;u>c&&(r={x:p,y:d,z:y},c=u)}return r}const Lc=[[-13.3,298,6,7,777],[-16.3,128,8,5,754],[-10.6,139,6,7,713],[-18,74,10,10,572],[-6.7,94,4,9,598],[-22.8,81,6,5,811],[-39,156,10,12,704],[-46,186,14,9,672],[-54,103,12,9,581],[-58,250,16,12,849],[-67,124,12,12,790],[-84,139,12,17,654],[-77,165,9,12,673],[-97,81,12,7,799],[-122,94,7,22,583],[-133,149,14,9,792],[-138,239,14,6,775],[-145,163,15,13,633],[-162,114,13,20,727],[-176,185,18,15,814],[170,91,11,11,625],[151,234,28,18,726],[158,191,18,13,721],[146,123,10,12,591],[122,124,13,20,654],[116,181,11,11,733],[103,214,17,13,816],[78,117,19,23,638],[82,136,20,10,674],[91,136,19,9,820],[64,162,16,12,796],[55,243,8,19,765],[51,207,9,11,718],[46,157,6,11,674],[49,104,12,21,552],[39,43,9,9,613]],da=ie.smoothstep;function Rc(e,n,t){const{noise:o}=e,a=[];for(const y of[346,150]){const d=Ei(y*ce,oa.declination),x=ir({terrain:e,colliders:n},d);x&&a.push({sun:d,origin:x})}const s=t?912:1620,i=t?22:40,r=[],c=[],l=[];for(let y=0;y<s;y++){const d=y/s*Math.PI*2-Math.PI,x=d-.43*Math.sin(d+.2)+.085,m=x*180/Math.PI,u=Math.sin(x),w=-Math.cos(x),P=[];for(const[b,z,M,k,g]of Lc){const A=(m-b+540)%360-180;A>-M-8&&A<k+8&&P.push([A,z,M,k,g])}const C=.23+.77*da(Math.abs(m-17),21,27);for(let b=0;b<=i;b++){const z=447+558*b/i,M=u*z,k=w*z,g=o(M*.009+9,k*.009),A=o(M*.025,k*.025+4),S=(g-.5)*3.3+(A-.5)*1.17,T=o(M*.004,k*.004)*33+25,q=z+35*(A-.5)+73*(g-.5);let _=0;for(const[j,E,B,G,O]of P){const N=(q-O)/190,X=j+S-N*3,K=Math.abs(X)/(X<0?B:G),Z=Math.max(K,Math.abs(N))+.32*Math.min(K,Math.abs(N));_=Math.max(_,E*(1-Z))}const I=1-Math.abs(2*o(M*.019+g,k*.018)-1),$=1-Math.abs(2*o(M*.057+A,k*.059)-1),L=(I-.57)*.32+($-.55)*.24+(o(M*.134,k*.134)-.5)*.13,D=35+74*g+18*Math.sin(m*.31);let F=C;for(const{sun:j,origin:E}of a){const B=M-E.x,G=k-E.z;if(B*j.x+G*j.z<=0)continue;const O=Math.abs(B*j.z-G*j.x);F*=da(O,11,91)}const V=_+D*(1-da(Math.abs(z-735),0,210))*.42,R=T+(V+L*(94+_*.42))*F,U=-20+(Math.max(R,T)+20)*da(z,447,527);if(r.push(M,U,k),b>0){const j=y*(i+1)+b,E=(y+1)%s*(i+1)+b;c.push(j-1,E,j,E,j-1,E-1)}}}const f=i+1;for(let y=0;y<s;y++)for(let d=0;d<=i;d++){const x=y*f+d;let m=0;for(const u of[1,3,7]){const w=r[3*((y+s-u)%s*f+d)+1],P=r[3*((y+u)%s*f+d)+1];m+=(r[3*x+1]-(w+P)*.5)/u}l.push(ie.clamp(.85+m*.018,.43,1.12))}const h=new be;h.setAttribute("position",new ae(r,3)),h.setAttribute("ao",new ae(l,1)),h.setIndex(c),h.computeVertexNormals();const v=[],p=12;for(let y=0;y<p;y++){const d=new be;for(const[C,b]of Object.entries(h.attributes))d.setAttribute(C,b);const x=y*c.length/p,m=(y+1)*c.length/p,u=c.slice(x,m);d.setIndex(u);const w=new jr,P=new J;for(const C of u)w.expandByPoint(P.fromBufferAttribute(h.attributes.position,C));d.boundingSphere=w.getBoundingSphere(new Pa),v.push(d)}return v}const jc=`
  attribute float ao;
  varying vec3 p,n;
  varying float ambient;
  void main(){
    p=position;
    n=normal;
    ambient=ao;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`,$c=`
  varying vec3 p,n;
  varying float ambient;
  uniform vec3 sun,tint,haze;
  uniform float day,storm,dusk,night,clock,beam;
  uniform sampler2D grain;
  void main(){
    vec3 sight=p-cameraPosition;
    float distanceToEye=length(sight);
    // Planes of quartz and fine striations running down the scree.
    vec3 face=normalize(cross(dFdx(p),dFdy(p)));
    vec2 uv=p.xz+vec2(.19,-.08)*p.y;
    vec4 coarse=texture2D(grain,uv*.0023)-.5;
    vec4 fine=texture2D(grain,uv*.0083+coarse.aa*.16)-.5;
    vec3 ridge=normalize(mix(face,normalize(n),.69)+
      vec3(coarse.rg*.49+fine.rg*.32,0.).xzy);
    float faceLight=max(0.,dot(ridge,sun));
    float level=p.y+coarse.a*68.+fine.b*49.+coarse.b*18.;
    float snow=smoothstep(144.,254.,level+ridge.y*67.);
    snow*=smoothstep(.18,.56,ridge.y+.69*coarse.b+.39*fine.b+.1);
    float band=.5+.5*cos(dot(p,vec3(.116,.74,-.243))+coarse.a*7.);
    vec3 gneiss=mix(vec3(.039,.079,.098),vec3(.257,.167,.125),
      smoothstep(.24,.89,band*.32+coarse.a+coarse.b*.45+.32));
    vec3 stone=mix(gneiss,vec3(.76,.82,.898),snow);
    vec3 bounce=vec3(.12,.235,.36)*(.076+.76*day+.17*night);
    vec3 glow=mix(tint,vec3(1.,.34,.16),dusk*.69);
    float castLight=smoothstep(.42,1.,ambient)*.66+.34;
    vec3 direct=glow*faceLight*castLight*beam;
    vec3 moon=vec3(.56,.395,.248)*(1.-day)*night*max(0.,ridge.y);
    vec3 lit=stone*ambient*(bounce+direct+moon);
    // Thin mist runs through the lower passes, while exposed summits remain
    // clear above it. Account for the optical depth to this eye, not screen Z.
    vec2 mistUV=p.xz*.0017+vec2(clock*.001,-clock*.0004);
    float billow=texture2D(grain,mistUV).a-.5;
    billow+=.42*(texture2D(grain,mistUV*2.4+p.y*vec2(.001,.002)).a-.5);
    float valley=1.-smoothstep(32.,184.,p.y+77.*billow);
    float wisp=(1.-smoothstep(1.,45.,abs(p.y-105.+billow*91.+coarse.a*20.)))
      *smoothstep(-.24,.14,billow+coarse.a*.64);
    float dist=distanceToEye*.001;
    float transmittance=exp(-dist*(.43+.66*valley+.55*wisp+storm*8.));
    vec3 blue=vec3(.098,.235,.326)*(.08+day+.15*night);
    vec3 air=mix(blue,haze,clamp(.13+.24*valley+.31*dusk+.26*wisp+storm,0.,1.));
    air+=vec3(.09,.084,.085)*wisp*day;
    gl_FragColor=vec4(mix(air,lit,transmittance),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;function Dc(e,n,t,o,a){const s={grain:{value:o},sun:{value:new J},haze:{value:new oe},tint:{value:new oe},clock:{value:0},day:{value:1},storm:{value:0},dusk:{value:0},night:{value:0},beam:{value:1}},i=new Re({vertexShader:jc,fragmentShader:$c,uniforms:s});for(const r of Rc(n,t,a)){const c=new le(r,i);c.name="Дальний хребет",c.renderOrder=2,e.add(c)}return r=>{s.sun.value.copy(r.sun),s.haze.value.copy(r.fogColor),s.tint.value.copy(r.starTint),s.day.value=r.day,s.dusk.value=r.dusk,s.night.value=r.planetGlow,s.storm.value=Math.max(r.rain,r.mist),s.clock.value=r.time,s.beam.value=r.direct*1.62*r.sunlight}}const ni=[[2,-39.5],[14,-39.5],[29,-34.5],[47,-29],[62,-16],[71,4],[78,26],[74,49],[60,63],[41,69,.8],[20,66,1.4],[0,58,1.4],[-17,46,.6],[-30,37],[-42,30,.6],[-55,17,2.3],[-61,0,3.2],[-55,-17,2],[-43,-28],[-29,-36],[-13,-40]],Vc=[{name:"Долина",x:8,z:-39.5,side:1},{name:"Восточный отвес",x:77.3,z:38,side:1},{name:"Фонарный лес",x:-30,z:37,side:-1},{name:"Западный пост",x:-38,z:-31.5,side:1}],kt=(e,n)=>(e%n+n)%n,qn=(e,n,t)=>{const o=Math.min(1,Math.max(0,(t-e)/(n-e)));return o*o*(3-2*o)};function Ln(e,n){const t=e.length,o=Math.ceil(n*2.6),a=[];let s=0;for(let i=-o;i<=o;i++){const r=Math.exp(-i*i/(2*n*n));a.push(r),s+=r}return e.map((i,r)=>{let c=0;for(let l=-o;l<=o;l++)c+=e[kt(r+l,t)]*a[l+o];return c/s})}function _c(e,n){const t=e.length,o=[...e],a=[...e];for(let s=1;s<2*t;s++){const i=kt(s-1,t),r=s%t,c=kt(t-s,t),l=kt(t-s-1,t);o[r]=Math.max(o[r],o[i]-n),o[l]=Math.max(o[l],o[c]-n),a[r]=Math.min(a[r],a[i]+n),a[l]=Math.min(a[l],a[c]+n)}return o.map((s,i)=>(s+a[i])/2)}function Ic(e){const n=new xn(ni.map(([L,D,F=0])=>new J(L,F,D)),!0,"centripetal");n.arcLengthDivisions=1600;const t=new xn(ni.map(([L,D])=>new J(L,0,D)),!0,"centripetal");t.arcLengthDivisions=1600;const o=t.getLength(),a=Math.round(o),s=o/a,i=[],r=[],c=[],l=[];for(let L=0;L<a;L++){const D=t.getUtoTmapping(L/a),F=t.getPoint(D);i.push(F.x),r.push(F.z),c.push(e(F.x,F.z)),l.push(Math.max(0,n.getPoint(D).y))}const f=(L,D)=>{let F=0,V=1/0;for(let R=0;R<a;R++){const U=(i[R]-L)**2+(r[R]-D)**2;U<V&&(V=U,F=R)}return F},h=Ln(l,9);let v=Ln(c,17).map((L,D)=>L+h[D]+.55);v=_c(v,.06*s);const p=Vc.map(L=>({...L,index:f(L.x,L.z)}));for(const L of p){const D=v[L.index];for(let F=-34;F<=34;F++){const V=kt(L.index+F,a);v[V]+=(D-v[V])*(1-qn(12,34,Math.abs(F)))}}const y=Ln(v,5),d=Ln(y.map((L,D)=>L-c[D]),2),x=new Float32Array(a);for(const L of p)for(let D=-19;D<=19;D++)x[kt(L.index+D,a)]=1-qn(13,19,Math.abs(D));const m=d.map((L,D)=>qn(1.5,2.3,L)*(1-x[D])),u=[],w=[],P=[],C=[];for(let L=0;L<a;L++){const D=kt(L-1,a),F=kt(L+1,a),V=i[F]-i[D],R=r[F]-r[D],U=Math.hypot(V,R);u.push(V/U),w.push(R/U),P.push((y[F]-y[D])/(2*s))}for(let L=0;L<a;L++){const D=kt(L-2,a),F=kt(L+2,a);C.push((u[D]*w[F]-w[D]*u[F])/(4*s))}const b=Ln(C,3);for(const L of p)L.s=L.index*s;p.sort((L,D)=>L.s-D.s);function z(L,D={}){const F=kt(L,o)/s,V=Math.floor(F)%a,R=(V+1)%a,U=F-Math.floor(F),j=O=>O[V]+(O[R]-O[V])*U;D.x=j(i),D.y=j(y),D.z=j(r);const E=j(u),B=j(w),G=Math.hypot(E,B);return D.tx=E/G,D.tz=B/G,D.grade=j(P),D.curve=j(b),D.bridge=j(m),D}const M=3,k=48,g=k*2,A=19,S=new Int16Array(g*g).fill(-1),T=new Float32Array(g*g).fill(1/0),q=Math.ceil((A+M)/M);for(let L=0;L<a;L++){const D=Math.floor(i[L]/M)+k,F=Math.floor(r[L]/M)+k;for(let V=D-q;V<=D+q;V++)for(let R=F-q;R<=F+q;R++){if(V<0||R<0||V>=g||R>=g)continue;const U=Math.hypot((V-k+.5)*M-i[L],(R-k+.5)*M-r[L]),j=V+R*g;U<A+M&&U<T[j]&&(T[j]=U,S[j]=L)}}const _={d:0,y:0,bridge:0,s:0,yard:0};function I(L,D){const F=Math.floor(L/M)+k,V=Math.floor(D/M)+k;if(F<0||V<0||F>=g||V>=g)return null;const R=S[F+V*g];if(R<0)return null;let U=1/0,j=0,E=0;for(let G=-4;G<=4;G++){const O=kt(R+G,a),N=(O+1)%a,X=i[N]-i[O],K=r[N]-r[O],Z=Math.min(1,Math.max(0,((L-i[O])*X+(D-r[O])*K)/(X*X+K*K))),H=(L-i[O]-X*Z)**2+(D-r[O]-K*Z)**2;H<U&&(U=H,j=O,E=Z)}const B=(j+1)%a;return _.d=Math.sqrt(U),_.y=y[j]+(y[B]-y[j])*E,_.bridge=m[j]+(m[B]-m[j])*E,_.s=(j+E)*s,_.yard=x[j],_}function $(L,D,F){const V=I(L,D);if(!V)return F;const R=V.y-.52,U=Math.max(0,V.d-3.7*V.yard);return F>R?R+(F-R)*qn(3.3,Math.min(17,6.5+(F-R)*1.3),U):R+(F-R)*Math.max(V.bridge,qn(3.1,6.4+(R-F),U))}return{length:o,step:s,count:a,at:z,near:I,shape:$,stations:p,xs:i,ys:y,zs:r}}function Ec(){const e=new vt({vertexColors:!0,roughness:.58,metalness:.17});return e.onBeforeCompile=n=>{n.vertexShader=`varying vec3 metalP,metalN;
`+n.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
metalP=position;metalN=normal;`),n.fragmentShader=`varying vec3 metalP,metalN;
`+n.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec3 na=abs(metalN);
      vec2 uvHull=na.y>.72?metalP.xz:(na.x>na.z?metalP.zy:metalP.xy);
      vec2 cell=uvHull*vec2(.76,1.46);
      vec2 edge=.5-abs(fract(cell)-.5);
      float aa=max(fwidth(cell.x),fwidth(cell.y))+.0001;
      float seam=1.-smoothstep(.001,.003+aa,min(edge.x,edge.y));
      float rivet=1.-smoothstep(.005,.011+aa,length(edge-vec2(.028,.043)));
      float steel=1.-smoothstep(.07,.4,diffuseColor.r);
      float panel=step(.32,diffuseColor.r);
      float speck=fract(4375.3*sin(dot(floor(uvHull*256.),vec2(41.45,51.2))));
      float closeup=1.-smoothstep(.009,.07,aa);
      float salt=.93+.04*sin(210.*uvHull.y+3.*sin(24.*uvHull.x))+.077*speck;
      diffuseColor.rgb*=mix(1.,salt,closeup);
      diffuseColor.rgb*=1.-panel*closeup*(.26*seam+.33*rivet);
      diffuseColor.rgb*=1.-.11*(1.-smoothstep(.2,.85,metalP.y));
    `).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      roughnessFactor=clamp(.55-steel*.22+closeup*(speck-.5)*.14,.24,.75);`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
      metalnessFactor=.07+.45*steel;`).replace("#include <opaque_fragment>",`
      float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight+=vec3(.63,.82,1.)*(.035+.092*steel)*rim;
      #include <opaque_fragment>`)},e}function Fc(e){const n={disk:{value:new J},sunRay:{value:new J},dayLum:{value:1},radG:{value:.42}};return e.onBeforeCompile=t=>{Object.assign(t.uniforms,n),t.fragmentShader=`uniform vec3 disk,sunRay;uniform float dayLum,radG;
`+t.fragmentShader.replace("#include <emissivemap_fragment>",`
      vec3 eye=normalize(vViewPosition);
      vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      vec3 ground=mix(vec3(.02,.06,.06),vec3(.21,.29,.22),smoothstep(-.56,.02,r.y));
      vec3 sky=mix(vec3(.56,.76,.88),vec3(.035,.24,.47),smoothstep(.0,.61,r.y));
      float horizon=.067+.057*sin(11.*r.x+7.*r.z)+.017*cos(46.*r.x);
      vec3 reflected=mix(ground,sky,smoothstep(horizon-.02,horizon+.016,r.y))*(.043+dayLum);
      float cosine=dot(r,disk);
      float along=cosine-sqrt(max(.0,cosine*cosine+sin(radG)*sin(radG)-1.));
      vec3 cloudN=normalize(along*r-disk);
      float sunlit=max(.0,dot(cloudN,sunRay));
      vec3 bands=mix(vec3(.50,.22,.12),vec3(1.,.8,.56),.5+.5*sin(19.*cloudN.y+3.*cloudN.x));
      reflected=mix(reflected,bands*(.075+sunlit*.98),smoothstep(cos(radG)-.01,cos(radG),cosine)*smoothstep(-.06,.085,r.y));
      reflected+=vec3(2.,1.68,1.02)*pow(max(0.,dot(r,sunRay)),121.)*dayLum;
      float F=pow(1.-max(dot(eye,normal),0.),3.);
      vec2 paneUV=vEmissiveMapUv;
      vec2 parallax=paneUV+vec2(.006,-.12)*eye.xy;
      float rail=1.-smoothstep(.011,.024,abs(paneUV.y-.265));
      float blinds=step(.16,fract(parallax.y*16.));
      float slats=mix(1.,blinds,.21*(1.-smoothstep(.016,.055,fwidth(parallax.y))));
      vec3 interior=texture2D(emissiveMap,parallax).rgb*slats;
      totalEmissiveRadiance=interior*emissive*(1.-rail*.96)*(1.-F*.7)
        +reflected*(.41+.42*F)*vec3(.69,.93,1.);
    `)},t=>{n.disk.value.copy(t.planet),n.radG.value=t.radius,n.sunRay.value.copy(t.sun),n.dayLum.value=t.day*(1-.6*t.rain)}}const Rn=new J;function yt(e,n,t,o,a,s){const i=2*Math.PI*a/4,r=Math.max(s-2*a,0),c=Math.PI/4;Rn.copy(n),Rn[o]=0,Rn.normalize();const l=.5*i/(i+r),f=1-Rn.angleTo(e)/c;return Math.sign(Rn[t])===1?f*l:r/(i+r)+l+l*(1-f)}class Ts extends To{constructor(n=1,t=1,o=1,a=2,s=.1){const i=a*2+1;if(s=Math.min(n/2,t/2,o/2,s),super(1,1,1,i,i,i),this.type="RoundedBoxGeometry",this.parameters={width:n,height:t,depth:o,segments:a,radius:s},i===1)return;const r=this.toNonIndexed();this.index=null,this.attributes.position=r.attributes.position,this.attributes.normal=r.attributes.normal,this.attributes.uv=r.attributes.uv;const c=new J,l=new J,f=new J(n,t,o).divideScalar(2).subScalar(s),h=this.attributes.position.array,v=this.attributes.normal.array,p=this.attributes.uv.array,y=h.length/6,d=new J,x=.5/i;for(let m=0,u=0;m<h.length;m+=3,u+=2)switch(c.fromArray(h,m),l.copy(c),l.x-=Math.sign(l.x)*x,l.y-=Math.sign(l.y)*x,l.z-=Math.sign(l.z)*x,l.normalize(),h[m+0]=f.x*Math.sign(c.x)+l.x*s,h[m+1]=f.y*Math.sign(c.y)+l.y*s,h[m+2]=f.z*Math.sign(c.z)+l.z*s,v[m+0]=l.x,v[m+1]=l.y,v[m+2]=l.z,Math.floor(m/y)){case 0:d.set(1,0,0),p[u+0]=yt(d,l,"z","y",s,o),p[u+1]=1-yt(d,l,"y","z",s,t);break;case 1:d.set(-1,0,0),p[u+0]=1-yt(d,l,"z","y",s,o),p[u+1]=1-yt(d,l,"y","z",s,t);break;case 2:d.set(0,1,0),p[u+0]=1-yt(d,l,"x","z",s,n),p[u+1]=yt(d,l,"z","x",s,o);break;case 3:d.set(0,-1,0),p[u+0]=1-yt(d,l,"x","z",s,n),p[u+1]=1-yt(d,l,"z","x",s,o);break;case 4:d.set(0,0,1),p[u+0]=1-yt(d,l,"x","y",s,n),p[u+1]=1-yt(d,l,"y","x",s,t);break;case 5:d.set(0,0,-1),p[u+0]=yt(d,l,"x","y",s,n),p[u+1]=1-yt(d,l,"y","x",s,t);break}}static fromJSON(n){return new Ts(n.width,n.height,n.depth,n.segments,n.radius)}}const Te=(...e)=>new J(...e),Jt=Math.PI,Yn=2*Jt,Uc=Te(0,1,0),Bc=Te(0,-1,0),{clamp:zo,smoothstep:Go,lerp:ln}=ie,Et=16184040,_t=14999246,vn=11579041,de=2634043,za=1186598,me=7570834,yn=8977663,Yo=16769705,na=[-1,1],Bn=.426,cn=.401,ss=.113;function Gc(){const e=[],n=[],t=[],o=[],a=[],s=[],i=[],r=[],c=Te(),l=Te(),f=Te(),h=new Ft,v=new bn,p=new oe,y=new mt(1,12,9),d=new To;function x(w,P=0,C=0,b=0){const z=new Vr;return z.position.set(P,C,b),w&&w.add(z),z.userData.origin=z.position.clone().add(w?.userData.origin||Te()),z.userData.id=e.length,e.push(z),z}function m(w){const P=w.userData.origin;function C(A,S,T=0,q=0,_=0,I,$=1,L=1,D=1){const F=A.attributes.position,V=A.attributes.normal,R=n.length/3;p.set(S),f.copy(P),f.x+=T,f.y+=q,f.z+=_,I?.isQuaternion?h.copy(I):I?h.setFromEuler(v.set(...I)):h.identity();for(let j=0;j<F.count;j++)c.set(F.getX(j)*$,F.getY(j)*L,F.getZ(j)*D).applyQuaternion(h).add(f),l.set(V.getX(j)/$,V.getY(j)/L,V.getZ(j)/D).normalize().applyQuaternion(h),n.push(c.x,c.y,c.z),t.push(l.x,l.y,l.z),a.push(p.r,p.g,p.b),r.push(S===yn||S===Yo?1:0),s.push(w.userData.id,0,0,0),i.push(1,0,0,0);const U=A.index;for(let j=0;j<(U?.count??F.count);j++)o.push(R+(U?U.getX(j):j))}function b(A,S,T,q,_,I=_,$=_,L){C(y,A,S,T,q,L,_,I,$)}function z(A,S,T,q,_,I,$,L,D=0){D>0?C(new Ts(_,I,$,1,D),A,S,T,q,L):C(d,A,S,T,q,L,_,I,$)}function M(A,S,T,q,_=T,I=0,$=0,L){C(new Dt(1,1,1,16),A,I,S,$,L,T,q,_)}function k(A,S,...T){const q=new xn(T.map(_=>Te(..._)));C(new _r(q,T.length*3,S,6),A)}function g(A,S,T=.0028){const q=new be,_=[],I=[],$=16;for(let L=0;L<S.length;L++){const[D,F,V=F,R=0]=S[L];for(let U=0;U<$;U++){const j=U*Yn/$,E=L*$+U,B=L*$+(U+1)%$,G=T*(Math.sin(L*2.8+j*3)+.53*Math.cos(L*1.2-j*5));_.push((F+G)*Math.sin(j),D+T*Math.sin(j*2+L),(V+G)*Math.cos(j)+R),L>0&&I.push(E-$,B-$,E,B-$,B,E)}}q.setIndex(I),q.setAttribute("position",new ae(_,3)),q.computeVertexNormals(),C(q,A)}return{box:z,ball:b,band:M,hose:k,cloth:g,sew:C}}function u(w){const P=new be;P.setAttribute("position",new ae(n,3)),P.setAttribute("normal",new ae(t,3)),P.setAttribute("color",new ae(a,3)),P.setAttribute("skinIndex",new ki(s,4)),P.setAttribute("skinWeight",new ae(i,4)),P.setAttribute("lit",new ae(r,1)),P.setIndex(o);const C=new vt({roughness:.66,metalness:.1,vertexColors:!0});C.onBeforeCompile=z=>{z.vertexShader=`attribute float lit; varying float intensity;
`+z.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 intensity=lit;`),z.fragmentShader=`varying float intensity;
`+z.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
 totalEmissiveRadiance+=diffuseColor.rgb*intensity;`)};const b=new $r(P,C);return b.add(e[0]),b.bind(new Dr(e)),b.boundingSphere=new Pa(Te(0,.09,0),1.41),b.castShadow=b.receiveShadow=!0,w.add(b),b}return{joint:x,parts:m,finish:u}}function is(e=1){const n=[0,0,.206],t=[],o=15,a=48;for(let r=1;r<=o;r++){const c=r/o;for(let l=0;l<a;l++){const f=l*Yn/a,h=1+(r-1)*a+l,v=1+(r-1)*a+(l+1)%a,p=x=>Math.sign(x)*Math.pow(Math.abs(x),.77),y=c*p(Math.cos(f)),d=c*p(Math.sin(f));n.push(.147*y*e,.112*d*e,.206-.078*y*y-.045*d*d),r===1?t.push(0,h,v):t.push(h-a,h,v,h-a,v,v-a)}}const s=new be,i=[];for(let r=0;r<n.length;r+=3){const c=Te(.156*n[r]/(.147*e)**2,.09*n[r+1]/(.112*e)**2,1).normalize();i.push(c.x,c.y,c.z)}return s.setAttribute("position",new ae(n,3)),s.setAttribute("normal",new ae(i,3)),s.setIndex(t),s}function Oc(e){const n={sun:{value:Te()},planet:{value:Te()},radius:{value:.4},day:{value:1},shine:{value:0},direct:{value:1}},t=new Re({uniforms:n,vertexShader:`
    varying vec3 n,v;
    void main() {
      n=normalize(mat3(modelMatrix)*normal);
      vec4 p=modelMatrix*vec4(position,1.);
      v=cameraPosition-p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,fragmentShader:`
    varying vec3 n,v;
    uniform vec3 planet,sun;
    uniform float radius,day,shine,direct;
    void main(){
      vec3 N=normalize(n),V=normalize(v),r=reflect(-V,N);
      float fresnel=pow(1.-max(0.,dot(V,N)),2.);
      float ridge=.06+.046*sin(14.*r.x+6.*r.z)+.014*sin(44.*r.x+2.*r.z)+.008*cos(108.*r.x);
      vec3 glass=mix(vec3(.84,.27,.026),vec3(.053,.023,.017),smoothstep(.04,.91,r.y));
      float clouds=.13+.067*sin(51.*r.y-3.*sin(5.*r.z)+8.*r.x)+.055*sin(27.*r.y+12.*r.x);
      glass+=vec3(1.,.8,.45)*(.28+clouds)*exp(-5.*abs(r.y-.19));
      float along=dot(r,planet);
      float mask=smoothstep(cos(radius)-.009,cos(radius)+.006,along);
      float t=along-sqrt(max(0.,sin(radius)*sin(radius)+along*along-1.));
      vec3 surface=(t*r-planet)/sin(radius);
      float lit=max(0.,dot(surface,sun));
      vec3 disk=vec3(.032,.022,.015)+vec3(.92,.57,.24)*lit*(.78+.17*sin(27.*surface.y));
      glass=mix(glass,disk,mask*.93);
      float star=max(dot(r,sun),0.);
      glass+=vec3(1.,.83,.48)*(pow(star,27.)*.44+pow(star,240.)*2.)*direct;
      vec3 soil=mix(vec3(.067,.024,.014),vec3(.011,.014,.019),smoothstep(-.47,.03,r.y));
      float glint=pow(max(0.,dot(r,normalize(vec3(-.5,.5,.7)))),42.);
      float hills=smoothstep(ridge-.064,ridge-.045,r.y);
      soil+=vec3(.22,.082,.022)*hills+vec3(.024,.01,.006)*sin(13.*r.y+2.*sin(9.*r.x));
      glass=mix(soil,glass,smoothstep(ridge-.017,ridge+.017,r.y));
      glass+=vec3(1.,.83,.64)*.48*glint;
      glass*=.13+.87*day+shine;
      glass+=vec3(.16,.22,.31)*fresnel+vec3(.018,.036,.047)*pow(max(0.,-r.y),5.);
      gl_FragColor=vec4(glass,1.);
      #include <colorspace_fragment>
    }`}),o=new le(is(),t);return o.position.y=.001,e.add(o),a=>{n.sun.value.copy(a.sun),n.planet.value.copy(a.planet),n.radius.value=a.radius,n.day.value=a.day,n.shine.value=(a.planetLight??0)*(a.exposure??1),n.direct.value=a.direct??1}}function Wc(e,n){const{sew:t,band:o,box:a}=e;t(new mt(1,24,18),Et,0,0,-.005,null,.169,.176,.168),t(is(1.095),de,0,.001,-.022),t(is(1.033),za,0,.001,-.009),o(me,-.139,.113,.03,.13);for(const s of na){const i=[0,0,Jt/2];o(de,-.011,.072,.023,.072,s*.161,-.013,i),o(Et,-.011,.058,.027,.059,s*.172,-.013,i),o(me,-.011,.033,.01,.033,s*.186,-.013,i),o(n,-.011,.025,.009,.025,s*.192,-.013,i),a(de,.146*s,.064,.079,.049,.051,.07,null,.009),a(Yo,.146*s,.066,.116,.026,.013,.009),a(me,.146*s,.048,.116,.026,.008,.009)}a(de,0,.131,.12,.092,.035,.056,[.32,0,0],.012),a(vn,0,.14,.145,.064,.017,.013,[.32,0,0]),a(Yo,0,.14,.153,.051,.011,.006,[.32,0,0]);for(let s=0;s<7;s++)a(de,(s-3)*.012,-.126,.118,.006,.014,.01)}function Nc(e,n){const{box:t,cloth:o,ball:a,band:s,hose:i}=e;o(_t,[[.026,.168,.123],[.1,.164,.137],[.132,.168,.13],[.16,.161,.13],[.192,.172,.138],[.206,.164,.132],[.217,.176,.134],[.235,.166,.137],[.28,.174,.136],[.376,.196,.148],[.438,.208,.138],[.489,.22,.126],[.547,.161,.12],[.577,.125,.112]]),a(de,0,.6,0,.105,.11,.11),s(de,.557,.149,.055,.148),s(me,.582,.154,.017,.152),s(Et,.564,.162,.017,.157),s(vn,.526,.171,.018,.145);for(let r=0;r<4;r++)s(r===2?me:za,.587+.012*r,.12,.01,.12);for(let r=-2;r<=2;r++){const c=r*.53;t(r===0?n:me,.162*Math.sin(c),.563,.157*Math.cos(c),.028,.014,.014,[0,c,0])}s(de,.103,.186,.069,.146),s(me,.127,.189,.01,.149),t(me,0,.105,.147,.118,.063,.016,null,.008),t(za,0,.107,.16,.076,.042,.013),t(n,0,.107,.17,.041,.013,.009),t(de,0,.337,-.169,.336,.504,.137,null,.026),t(vn,0,.331,-.237,.338,.476,.131,null,.037),t(Et,0,.399,-.288,.305,.289,.07,null,.016),t(Et,0,.178,-.281,.304,.121,.075,null,.016),t(n,0,.479,-.325,.307,.05,.01),t(de,0,.359,-.325,.231,.098,.013);for(let r=0;r<6;r++)t(me,0,.32+.015*r,-.332,.215,.005,.007);t(yn,.086,.275,-.324,.055,.012,.006),s(me,.604,.008,.249,.008,-.134,-.232),s(n,.737,.01,.033,.01,-.134,-.232);for(const r of na){s(me,.301,.045,.348,.047,.166*r,-.221),s(_t,.301,.046,.284,.047,.166*r,-.221);for(const c of[.209,.386])s(de,c,.05,.026,.05,.166*r,-.221);t(vn,r*.174,.098,.018,.073,.104,.109,null,.018),t(_t,r*.188,.128,.018,.06,.046,.119,null,.013),t(de,r*.221,.135,.018,.013,.022,.029),i(me,.025,[r*.128,.521,-.126],[r*.164,.522,.034],[r*.149,.428,.102],[r*.112,.177,.112]),i(de,.015,[r*.164,.15,-.212],[r*.213,.071,-.108],[r*.204,.055,.097],[r*.132,.109,.173],[r*.086,.173,.166]),t(de,r*.086,.185,.146,.069,.065,.051,null,.014);for(const[c,l,f]of[[.03,.179,me],[.024,.193,n],[.015,.208,de]])s(f,.186,c,.015,c,r*.086,l,[Jt/2,0,0])}t(me,0,.371,.153,.253,.177,.08,null,.019),t(Et,0,.378,.184,.232,.15,.051,null,.012),t(de,0,.388,.212,.184,.067,.014),t(yn,-.04,.389,.22,.083,.027,.008);for(let r=0;r<4;r++)t(r===2?Yo:me,.021+.015*r,.39,.221,.01,.039,.006);for(let r=0;r<3;r++)t(r===0?n:de,-.065+.065*r,.328,.215,.046,.017,.015);t(n,0,.456,.193,.22,.017,.036)}function Hc(e,n,t,o,a){e.ball(de,0,-.002,0,.103,.109,.111),e.band(de,-.047,.104,.035,.109),e.band(me,-.06,.104,.009,.109),e.cloth(Et,[[-.274,.071],[-.246,.077],[-.225,.083],[-.202,.078],[-.189,.084],[-.15,.089],[-.118,.091],[-.049,.097],[.008,.097],[.046,.082],[.068,.046],[.075,.014]]),e.band(a,-.094,.096,.039),e.band(me,-.126,.094,.009);const s=[0,0,Jt/2];e.band(de,-.022,.048,.018,.048,o*.091,0,s),e.band(me,-.022,.043,.011,.043,o*.102,0,s),e.band(1583425,-.022,.036,.011,.036,o*.108,0,s),e.band(Yo,-.022,.017,.009,.017,o*.114,.002,s),e.box(a,.119*o,-.023,.001,.006,.005,.068,[-.41,0,0]);for(let i=0;i<3;i++)e.band(i===1?de:me,-.251-.019*i,.08,.015);n.ball(de,0,0,0,.076,.078,.079),n.cloth(_t,[[-.224,.061],[-.196,.069],[-.163,.066],[-.148,.073],[-.12,.068],[-.073,.078],[-.047,.075],[-.028,.066]]),n.box(Et,o*.057,-.109,.006,.042,.141,.095,null,.014),n.box(me,o*.08,-.12,.006,.016,.077,.072,null,.006),n.box(yn,o*.089,-.119,.006,.008,.046,.037),n.band(de,-.231,.071,.051),n.band(a,-.217,.073,.015),n.band(me,-.251,.068,.009),t.ball(de,0,-.042,0,.043,.072,.059),t.ball(_t,o*.018,-.049,0,.034,.053,.055);for(let i=0;i<4;i++){const r=-.112+.005*Math.abs(1-i),c=.034-i*.023;t.ball(_t,0,r,c,.018,.041,.015,[0,0,-o*.17]),t.ball(de,-o*.017,r-.035,c,.015,.023,.014,[0,0,-o*.82])}t.ball(de,-.031*o,-.077,.054,.021,.047,.021,[-.33,0,-o*.42])}function Xc(e,n,t,o,a){e.cloth(_t,[[-.393,.084,.09],[-.353,.098,.102],[-.341,.092,.103],[-.328,.096,.105],[-.311,.093,.1],[-.279,.099,.112],[-.236,.099,.111],[-.199,.106,.12],[-.126,.111,.123],[-.073,.108,.13],[-.043,.11,.128],[0,.105,.119]]),e.ball(_t,0,-.028,0,.108,.093,.125),e.band(de,-.162,.111,.024,.124),e.band(a,-.258,.103,.038,.115),e.box(vn,o*.097,-.186,.014,.058,.167,.142,null,.016),e.box(_t,o*.124,-.163,.014,.027,.101,.138,null,.012),e.box(me,o*.138,-.169,.014,.015,.032,.044),n.ball(de,0,.003,0,.098,.12,.106),n.band(me,.074,.1,.017,.093),n.box(me,0,-.006,.086,.145,.151,.067,null,.029),n.box(Et,0,-.003,.114,.128,.133,.051,null,.022),n.box(me,0,-.035,.141,.072,.009,.008),n.cloth(_t,[[-.335,.071],[-.298,.077],[-.261,.075],[-.237,.081,.091],[-.205,.083,.094],[-.181,.088,.101,-.009],[-.141,.088,.092],[-.121,.09,.096],[-.101,.087,.09],[-.078,.091,.095],[-.061,.083]]),n.band(me,-.103,.096,.028,.1),n.band(de,-.304,.086,.096,.089),n.band(Et,-.276,.089,.042,.093),n.band(a,-.311,.089,.019,.091),t.ball(me,0,.016,-.002,.083,.083,.097),t.box(de,0,-.032,.045,.179,.117,.299,null,.037),t.box(_t,0,-.02,.076,.163,.101,.218,[.13,0,0],.03),t.box(me,0,-.047,.156,.179,.07,.094,null,.025),t.box(za,0,-.082,.048,.185,.031,.319,null,.011);for(let s=0;s<7;s++)t.box(de,0,-.101,-.087+s*.045,.171,.014,.026)}function Yc(e,n){if(n){e.box(de,0,.224,.443,.351,.222,.031,[.79,0,0],.015),e.box(me,0,.241,.424,.333,.201,.019,[.79,0,0]),e.box(3299698,0,.25,.415,.299,.168,.01,[.79,0,0]);for(let t=-3;t<=3;t++)e.box(yn,-.054,.255+.015*t,.409+.015*t,.134+.047*Math.sin(1.9*t),.005,.006);e.box(vn,0,.218,.458,.31,.176,.011,[.79,0,0]),e.box(de,0,.22,.468,.083,.026,.011,[.79,0,0])}else e.box(me,0,.235,.441,.319,.134,.129,null,.02),e.box(Et,0,.29,.441,.319,.025,.133),e.band(de,.244,.074,.101,.074,0,.528,[Jt/2,0,0]),e.band(3694711,.244,.062,.012,.062,0,.583,[Jt/2,0,0]),e.band(yn,.244,.025,.012,.025,0,.59,[Jt/2,0,0]),e.box(Yo,.113,.236,.513,.037,.048,.023),e.band(me,.388,.009,.197,.009,-.127,.47),e.ball(Yo,-.127,.487,.47,.012);for(const t of na)e.box(de,t*.174,.22,.441,.035,.183,.049,null,.011)}const Zn=new xn([Te(9.29,0,-13.24),Te(7.2,0,-10.82),Te(4.86,0,-8.36),Te(3.08,0,-3.38)]),rr=Zn.getLength();function Zc(e,n,t,o,a,s,i,r,c,l){const h=i/1.16+(n===1?.5:0),v=h-Math.floor(h),p=zo((v-.27)/.46,0,1),y=i+1.16*(Go(p,0,1)-v),d=zo(y/rr,0,1),x=r*.132*Math.sin(p*Jt)**2,m=n*(t?ss:.153);let u=o.x+m*a,w=o.z-m*s;t?(Zn.getPointAt(d,e.anchor),Zn.getTangentAt(d,e.forward).multiplyScalar(Math.sign(Math.sin(c))),u=ln(u,e.anchor.x+m*e.forward.z,r),w=ln(w,e.anchor.z-m*e.forward.x,r)):(u+=n*.062*s,w+=n*.062*a);const P=l(u,w),C=(k,g)=>l(u+k*a+g*s,w+g*a-k*s),b=zo(Math.atan2(C(0,-.104)-C(0,.196),.3),-.53,.53),z=zo(Math.atan2(C(.09,0)-C(-.09,0),.18),-.38,.38);e.shadow.position.set(u,P+.009,w),e.shadow.rotation.set(b,Math.atan2(s,a),z,"YXZ"),e.shadow.scale.setScalar(1-x*5),e.pitch=b+r*.24*Math.sin(Yn*p)*Math.sign(Math.sin(c)),e.roll=z,e.dx=(u-o.x)*a-(w-o.z)*s-n*ss,e.dz=(u-o.x)*s+(w-o.z)*a;let M=-1/0;e.alignment.setFromEuler(e.euler.set(e.pitch,0,e.roll));for(const k of na)for(const g of[-.1,.196]){const A=e.anchor.set(k*.084,-.108,g).applyQuaternion(e.alignment);M=Math.max(M,C(A.x,A.z)-A.y)}return e.y=M+x,e.y+Math.sqrt(Math.max(.001,(Bn+cn)**2-e.dz**2-e.dx**2))}function Kc(e,n){const t=Math.hypot(n-e.y,e.dx),o=Math.acos(zo((t*t+e.dz**2-Bn**2-cn**2)/(2*Bn*cn),-1,1)),a=Math.atan2(-e.dz,t)-Math.atan2(cn*Math.sin(o),Bn+cn*Math.cos(o));e.thigh.rotation.set(a,0,Math.atan2(e.dx,n-e.y),"ZXY"),e.calf.rotation.x=o,e.foot.quaternion.copy(e.thigh.quaternion).multiply(e.calf.quaternion).invert().multiply(e.alignment)}function Jc(e,n,t,o,a){const s=t===0,i=t===1,r=[15292964,2199198,15048995][t],{joint:c,parts:l,finish:f}=Gc(),h=c(null),v=c(h),p=c(v,0,.742,.01),y=l(v);l(h).ball(de,0,.013,0,.208,.123,.136),Nc(y,r),Wc(l(p),r),s||Yc(y,i);const d=Oc(p),x=na.map(q=>{const _=c(h,q*ss),I=c(_,0,-Bn),$=c(I,0,-cn),L=c(v,q*.233,.458),D=c(L,0,-.302),F=c(D,0,-.264);Xc(l(_),l(I),l($),q,r),Hc(l(L),l(D),l(F),q,r);const V=new le(new Qt(.55,.67).rotateX(-Jt/2),o);return e.add(V),{s:q,shoulder:L,elbow:D,hand:F,thigh:_,calf:I,foot:$,shadow:V,anchor:Te(),forward:Te(),alignment:new Ft,euler:new bn}}),m=f(e);m.name=["Trail explorer","Researcher","Field engineer"][t];const u=Te(),w=Te(),P=Te(),C=new Ft,b=new Ft,z=new bn,M=i?Te(10.83,0,-13.41):Te(-64.2,0,-55.16),k={x:M.x,z:M.z,r:.29};a.push(k);let g=-100,A=1.98,S=null;function T(){s?Zn.getPointAt(.5-.5*Math.cos(A),u):u.copy(M),k.x=u.x,k.z=u.z,k.top=n.height(u.x,u.z)+1.84}return T(),q=>{const _=q.time,I=q.camera.position,$=Math.min(.1,_-(S??_));S=_;let L=i?-.82:.74,D=0;if(s){D=Go(Math.hypot(I.x-u.x,I.z-u.z),1.22,1.98),A+=$*.21*zo(Math.sqrt(q.weight/4.3),.75,1.27)*D,T();const te=.5-.5*Math.cos(A);Zn.getTangentAt(te,w),L=Math.atan2(w.x,w.z)+Jt*(.5-.5*Math.tanh(8*Math.sin(A)))}const F=I.x-u.x,V=I.z-u.z,R=Math.hypot(F,V);if(e.visible=R<58,!e.visible)return;const U=Math.sin(L),j=Math.cos(L),E=s?D*Go(Math.abs(Math.sin(A)),.09,.51):0,B=rr*(.5-.5*Math.cos(A)),G=Math.atan2(F*j-V*U,F*U+V*j),O=(1-Go(R,3.5,7))*(1-Go(Math.abs(G),1.03,1.58));s&&O>.63&&_-g>18&&(g=_);const N=_-g,X=Go(N,0,.7)*(1-Go(N,2.25,3.06));let K=1/0;for(const te of x){const{s:re,shoulder:ve,elbow:Ae,hand:Pe}=te;if(K=Math.min(K,Zc(te,re,s,u,j,U,B,E,A,n.height)),s){const ye=re<0?X:0;ve.rotation.set(ln(te.dz*1.08-.041,-.52,ye),re*-.09,re*(.133+.98*ye),"YXZ"),Ae.rotation.set(ln(-.32+.3*te.dz,-.61,ye),0,re*ye*(1.62+.32*Math.sin(8.1*N)),"ZXY"),Pe.rotation.set(0,re*ye*1.1,re*ye*.17*Math.sin(8.1*N))}else ve.rotation.set(-.29,-re*.215,re*.105,"YXZ"),Ae.rotation.x=-1.44,Pe.rotation.x=.16}K-=.024+.009*Math.sin(s?2*Yn*B/1.16:1.41*_);for(const te of x)Kc(te,K);m.position.set(u.x,K,u.z),m.rotation.y=L,P.copy(q.down).applyAxisAngle(Uc,-L),C.setFromUnitVectors(Bc,P);const Z=E*Math.sin(Yn*B/1.16),H=s?.039*E:i?.07:.12+.11*Math.sin(_*.7);b.setFromEuler(z.set(H,.086*Z+.075*Math.sin(_*.67+t),-.035*Z+.016*Math.sin(_*1.4))),v.quaternion.identity().slerp(C,.72).multiply(b),v.position.y=.004*Math.sin(2*_);const Q=s?-.04+.083*Math.sin(.8*_):i?.42-.22*Math.cos(.91*_):.24+.24*Math.sin(.63*_),Y=ln(Q,Math.atan2(K+.742-I.y,R),O),ee=ln(.23*Math.sin(.76*_+t)-.11,G,O);p.rotation.set(zo(Y,-.34,.41),zo(ee,-.94,.94),.024*Math.sin(.88*_),"YXZ"),d(q)}}const Zo=Math.PI,Gn=Zo*2,ut=(e=0,n=0,t=0)=>new J(e,n,t),Cs=ut(0,1,0),ai=ut(0,-1,0),W={white:15656921,bone:12894648,steel:5596010,ink:2305334,copper:12278059,orange:16218928,yellow:15380806,lamp:{color:16766863},ice:{color:9368575},red:{color:16737074}},Ye=15656921,St=12894648,pe=5596010,qe=2305334,Qc=1251619,e0=12278059,Ut=16218928,t0=15380806,Kn={color:3561584},Zt={color:16766863},fn={color:9368575},rs={color:16737074},o0=new To,n0=new mt(1,12,8),a0=new Dt(1,1,1,6);function $e(e,n){const t=new Map;let o=new Je;function a(d,x,m,u,w=ut(1,1,1)){const P=Array.isArray(u)?new Ft().setFromEuler(new bn(...u)):u||new Ft;return new Je().compose(ut(d,x,m),P,w)}function s(d,x,m,u,w,P=1){const C=o;o=C.clone().multiply(a(d,x,m,u,ut(P,P,P))),w(),o=C}function i(d,x,m=0,u=0,w=0,P,C){const b=d===Kn?n.glass:d.color?n.light:n.hull,z=x.applyMatrix4(o.clone().multiply(a(m,u,w,P,C))),M=z.attributes.position.count;z.index||z.setIndex(Array.from({length:M},(A,S)=>S));const k=new oe(d.color??d),g=new Float32Array(3*M);for(let A=0;A<M;A++)k.toArray(g,3*A);if(d===Kn&&z.type==="BoxGeometry"){const A=z.attributes.uv;for(let S=0;S<M;S++)A.setX(S,.102+.046*A.getX(S))}z.setAttribute("color",new ho(g,3)),t.has(b)||t.set(b,[]),t.get(b).push(z)}function r(d,x,m,u,w,P,C,b){i(d,o0.clone(),x,m,u,b,ut(w,P,C))}function c(d,x,m,u,w,P=w,C=w,b){i(d,n0.clone(),x,m,u,b,ut(w,P,C))}function l(d,x,m,u){const w=ut(...m).sub(ut(...x)),P=w.length(),C=new Ft().setFromUnitVectors(Cs,w.normalize());i(d,a0.clone(),(x[0]+m[0])/2,(x[1]+m[1])/2,(x[2]+m[2])/2,C,ut(u,P,u))}function f(d,x,m,u,w,P,C=16,b=w,z){i(d,new Dt(b,w,P,C),x,m,u,z)}function h(d,x,m,u,w,P,C=[Zo/2,0,0],b=24){i(d,new us(w,P,6,b),x,m,u,C)}function v(d,x,m=40){i(d,new Li(x.map(([u,w])=>new Ge(u,w)),m))}function p(d,x,m,u,w=.018){let P=x;for(let C=1;C<=10;C++){const b=C/10,z=x.map((M,k)=>M+(m[k]-M)*b-(k===1?u*4*b*(1-b):0));l(d,P,z,w),P=z}}function y(){for(const[d,x]of t){const m=new le(ks(x),d);m.castShadow=m.receiveShadow=d!==n.light,e.add(m);for(const u of x)u.dispose()}t.clear()}return{at:s,add:i,box:r,ball:c,tube:l,cyl:f,ring:h,shell:v,cable:p,finish:y}}function ls(e,n=1){const{at:t,cyl:o,tube:a,shell:s,ball:i}=e;t(0,0,0,[1.06,.06,-.19],()=>{s(Ye,[[0,-.17],[.45,-.11],[.95,.09],[1.25,.31],[1.25,.38],[.95,.17],[.45,-.04],[0,-.1]],28),o(pe,0,-.27,0,.32,.36);for(let r=0;r<4;r++)t(0,0,0,[0,r*Zo/2,0],()=>a(qe,[0,.24,1.09],[0,.92,0],.022));o(Ut,0,.87,0,.11,.26),i(Zt,0,1.02,0,.06)},n)}function si(e,n){const{at:t,box:o,cyl:a,shell:s,tube:i,ball:r,ring:c}=e,l=[Ut,12736561,5935512][n];a(qe,0,.07,0,2.75,1.2,24);for(let f=0;f<10;f++)t(0,0,0,[0,f*Gn/10,0],()=>{a(qe,0,-.02,3.1,.33,.31,8,.26),a(pe,0,.41,3.1,.18,.65,8),a(l,0,.31,3.1,.21,.14,8),i(pe,[0,.15,3.1],[0,.88,3.57],.095)});s(St,[[2.54,.45],[3.31,.54],[3.76,.91],[3.83,1.21]]),s(Ye,[[3.83,1.21],[3.81,1.65],[3.68,1.91],[3.4,1.98]]),a(pe,0,1.91,0,3.73,.14,40),a(l,0,1.23,0,3.842,.18,40),a(Kn,0,2.655,0,3.59,1.38,40,3.91),a(qe,0,3.35,0,3.98,.18,40);for(let f=0;f<20;f++)t(0,0,0,[0,f*Gn/20,0],()=>{const h=f%4===2;if(o(pe,0,2.64,3.76,h?.32:.06,1.52,.11,[.23,0,0]),h&&(o(Ye,0,2.64,3.86,.27,1.66,.19,[.23,0,0]),o(l,0,2.3,3.9,.155,.27,.05,[.23,0,0])),f%5!==4&&o(Zt,0,3.16,3.89,.91,.039,.052),f%2===1){o(pe,0,1.54,3.803,.56,.19,.043);for(let v=-2;v<=2;v++)o(qe,v*.096,1.54,3.828,.051,.146,.03)}f%2===0&&(i(St,[0,3.86,4.05],[0,4.52,3.3],.034),i(St,[0,4.52,3.3],[0,5.02,1.95],.034))});s(Ye,[[3.86,3.39],[4.24,3.44],[4.19,3.71],[4.05,3.9],[3.3,4.53],[1.94,5],[.98,5.12],[0,5.12]]),s(l,[[4.238,3.52],[4.21,3.67]]),a(pe,0,5.11,0,1.12,.14,28),a(Ye,0,5.24,0,.94,.15,28,.81);for(const f of[-1,1])a(qe,f*.68,5.43,0,.105,.32,8),a(St,f*.68,5.88,0,.026,.68+f*.25,6),r(rs,f*.68,6.23+f*.125,0,.061);n===1&&t(0,5.61,0,[0,-1.1,0],()=>ls(e,.88));for(let f=0;f<20;f++)t(0,0,0,[0,Gn*f/20,0],()=>{const h=f%5===2?l:St;o(h,0,3.613,4.207,1.23,.074,.062);for(const v of[-1,1])o(qe,.567*v,3.611,4.243,.032,.082,.015);o(qe,0,3.871,4.074,.79,.119,.061,[.68,0,0]);for(let v=-3;v<=3;v++)o(pe,.106*v,3.899,4.101,.033,.119,.034,[.68,0,0]);o(f%5===0?fn:Zt,-.44,3.38,3.97,.18,.059,.04),o(pe,0,1.083,3.798,.6,.149,.052),o(qe,0,1.083,3.829,.5,.079,.015);for(let v=0;v<3;v++)o(v===0?fn:Zt,.069*v-.177,1.083,3.84,.046,.019,.011)});o(pe,0,2.02,3.81,1.84,2.86,.59),o(qe,0,2.07,4.11,1.58,2.68,.13);for(const f of[-1,1])o(Ye,f*.33,2.06,4.185,.625,2.34,.085),o(l,f*.33,1.48,4.233,.625,.15,.026),o(qe,f*.33,2.51,4.233,.37,.57,.04),o(Kn,f*.33,2.51,4.257,.32,.51,.026),o(l,f*.89,2.025,4.08,.18,2.22,.27),o(fn,f*.89,2.64,4.222,.069,.65,.035),o(pe,f*.69,2.08,4.265,.2,.35,.15),o(fn,f*.69,2.13,4.343,.12,.07,.018),i(pe,[f*.94,.77,4.37],[f*.94,1.72,4.37],.042),i(pe,[f*.94,.12,5.62],[f*.94,1.03,5.62],.042),i(St,[f*.94,1.72,4.37],[f*.94,1.03,5.62],.046);o(Ye,0,3.44,4.04,2.41,.165,1.02),o(Zt,0,3.34,4.42,1.81,.05,.13);for(let f=0;f<5;f++){const h=.85-.17*f;o(pe,0,h/2,4.29+.318*f,1.81,h,.325),o(St,0,h,4.29+.318*f,1.83,.041,.34),o(t0,0,h-.023,4.47+.318*f,1.81,.041,.027)}}function s0(e){const{at:n,tube:t,cyl:o,box:a,cable:s}=e;o(pe,0,.34,0,1.02,1.24,8,.86),o(e0,0,.94,0,.85,.42,8);for(let i=0;i<3;i++)n(0,0,0,[0,i*Gn/3,0],()=>{t(Ye,[0,.98,.79],[0,9.3,.27],.071);for(let r=0;r<8;r++){const c=.79-.065*r;t(pe,[0,1+r,c],[(c-.065)*.866,r+2,-.5*(c-.065)],.04),t(St,[0,1+r,c],[c*.866,r+1,-.5*c],.041)}});for(let i=0;i<2;i++)o(qe,0,6.04+i*3.15,0,.84,.2,12),o(Ut,0,6.22+i*3.15,0,.76,.21,12);n(.36,6.84,.64,[0,.63,0],()=>ls(e,1.05)),n(-.52,9.7,.34,[0,-1.19,0],()=>ls(e,.81)),o(Ye,0,10,0,.23,1.74,12,.17),o(Ut,0,11.1,0,.134,1.31,8,.09),o(pe,0,12.04,0,.06,1.25,8),o(Ye,0,12.81,0,.035,1.47,8);for(let i=-1;i<=1;i++)a(pe,0,10.3+i*.28,0,1.28-i*.23,.044,.044);s(qe,[0,8,0],[2.35,3.85,6.88],1.5,.026),s(qe,[0,6.15,0],[-4.5,5.24,3.98],1.3,.022),s(qe,[0,7.85,0],[3.82,0,-.57],.65,.021)}function i0(e){const{at:n,cyl:t,box:o,tube:a,ball:s}=e;o(pe,0,.64,0,1.55,.38,3.32),o(Ye,0,1,0,1.93,.62,3.75),o(Ut,0,1.26,0,1.98,.13,3.79),o(qe,0,1.72,.68,1.83,.87,1.76),o(Kn,0,1.76,.73,1.88,.67,1.83),o(Ye,0,2.15,.68,2.05,.19,2);for(const i of[-1,1]){for(const r of[-1,1])o(St,i*.94,1.72,.73+r*.914,.102,.85,.12);o(pe,i*.87,1.49,-1.08,.08,.42,1.51),o(Zt,i*.68,1.13,1.91,.41,.15,.07),o(rs,i*.68,1.13,-1.91,.41,.15,.07),o(qe,i*1.01,1.01,.83,.11,.13,.51),a(pe,[i*.92,1.89,1.42],[i*1.23,1.89,1.42],.035),o(qe,i*1.23,1.89,1.42,.105,.243,.08);for(const r of[-1.23,0,1.23])n(i*1.07,.52,r,[0,0,-i*Zo/2],()=>{t(Qc,0,0,0,.524,.41,16),t(pe,0,.21,0,.365,.076,12),t(St,0,.26,0,.27,.056,8),t(Ut,0,.29,0,.146,.053,8);for(let c=0;c<16;c++)n(0,0,0,[0,c*Zo/8,0],()=>o(qe,0,0,.516,.105,.41,.046))})}for(let i=-1;i<=1;i++)t(i===-1?Ut:St,i*.52,1.61,-1.02,.24,.57,12),t(pe,i*.52,1.93,-1.02,.145,.09,10);o(pe,0,2.29,1.33,1.61,.13,.14),o(Zt,0,2.29,1.41,1.54,.084,.06),t(pe,.7,2.74,0,.02,1.27,6),s(rs,.7,3.39,0,.05)}function Oe(e,n=0,t=0,o=0,a=0){const s=new Bt;return s.position.set(n,t,o),s.rotation.y=a,e.add(s),s}function r0(e,n){const t=$e(e,n),{box:o,at:a,cyl:s,tube:i,ball:r,ring:c}=t;for(let d=0;d<3;d++)a(0,0,0,[0,Zo+d*Gn/3,0],()=>{s(pe,0,.07,1.59,.23,.33,8,.14),i(Ut,[0,.14,1.59],[0,1.54,.74],.083),i(pe,[0,1.4,.83],[0,2.99,0],.065)});s(qe,0,2.97,0,.29,.36,10),s(Ye,0,3.14,0,.39,.1),s(Ut,0,3.29,0,.15,.23,10),r(Zt,0,3.41,0,.089),i(pe,[0,2.91,0],[0,2.91,.75],.075),o(Ye,0,2.91,.75,.57,.24,.25),c(qe,0,1.76,.75,1.16,.053,[0,0,0],64);for(let d=-10;d<=10;d++)a(0,1.76,.75,[0,0,d*Zo/36],()=>{const x=d%3===0;o(x?Zt:St,0,-1.101,0,.021,x?.18:.11,.05)});o(pe,.89,1.05,1.01,.54,.27,.13);for(let d=0;d<7;d++)o(d<4?fn:Zt,.68+.064*d,1.03,1.08,.041,.07+.02*d,.03);t.finish();const l=Oe(e,0,2.83,.75),f=$e(l,n);f.cyl(Ye,0,-.88,0,.017,1.82,6),f.cyl(Ut,0,-1.745,0,.152,.31,12,.055),f.cyl(pe,0,-1.92,0,.04,.19,12,.145),f.ball(fn,0,-2.018,0,.048),f.finish();const h=ut(),v=ai.clone(),p=ut();let y=null;return d=>{h.copy(d.down).applyAxisAngle(Cs,-e.rotation.y),y===null&&v.copy(h);const x=Math.min(.075,d.time-(y??d.time));y=d.time,p.addScaledVector(h,d.weight*x/2).multiplyScalar(Math.exp(-1.14*x)),p.addScaledVector(v,-p.dot(v)),v.addScaledVector(p,x).normalize(),l.quaternion.setFromUnitVectors(ai,v)}}function l0(){const n=new Uint8Array(4096);for(let o=0;o<32;o++)for(let a=0;a<32;a++){const s=(a+.5)/16-1,i=(o+.5)/16-1;n[4*(a+o*32)+3]=211*Math.max(0,1-s*s-i*i)**2}const t=new po(n,32,32);return t.magFilter=qt,t.needsUpdate=!0,new Ze({map:t,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1})}function c0(e){const o=new Uint8ClampedArray(102400),a=new Uint8ClampedArray(640*40*4);for(let i=0;i<640;i++)for(let r=0;r<40;r++){const c=(r*640+i)*4,l=i>>5,f=i%32/32,h=r/40,v=.35+.32*h+.35*Math.exp(-((h-.67)**2)*66)+.06*Math.sin(i*.083),p=(f+.38*h)%1<.13?1.26:1;o.set([225*v,247*v*p,254*v*p,255],c);const y=(e+7*l)%11>3,d=h<.26+.16*Math.sin(l*1.64)&&f<.7,x=h>.29&&h<.44&&f>.78&&l%2===1,m=y?d?.13:.46+h*.61:.036;a.set(x?[39,168,200,255]:[246*m,129*m,42*m,255],c)}function s(i){const r=new po(new Uint8Array(i.buffer),640,40);return r.magFilter=qt,r.minFilter=to,r.generateMipmaps=r.needsUpdate=!0,r}return new ya({vertexColors:!0,shininess:75,specular:10140611,map:s(o),emissiveMap:s(a),emissive:16777215})}function f0(e,n,t){const o=[],a=[],s={contact:l0(),hull:Ec(),glass:c0(t),light:new Ze({vertexColors:!0})};a.push(Fc(s.glass));function i(d,x,m){return Oe(e,d,n.height(d,x),x,m)}function r(d,x,m,u,w=3){const P=ut(x,0,m).applyAxisAngle(Cs,d.rotation.y).add(d.position);o.push({x:P.x,z:P.z,r:u,top:P.y+w})}const c=i(13,-20,-.45),l=$e(c,s);[[0,-1.46,1,0],[-6.34,.86,.691,-.32],[6.48,1.12,.723,.27]].forEach(([d,x,m,u],w)=>{if(l.at(d,0,x,[0,u,0],()=>si(l,w),m),r(c,d,x,3.84*m,5.7*m),r(c,d+Math.sin(u)*4.59*m,x+Math.cos(u)*4.59*m,1.16*m,1.14*m),w){const P=Math.atan2(d,x+1.46);l.at(0,0,-1.46,[0,P,0],()=>{l.box(pe,0,1.44,4.25,1.68,2.21,2.2);for(let C=0;C<5;C++)l.box(C===2?Ut:Ye,0,1.44,3.81+C*.24,1.79,2.32,.153)}),r(c,.58*d,-1.46+.58*(x+1.46),.9)}}),l.at(4.5,0,-5.76,null,()=>s0(l)),r(c,4.5,-5.76,1.01,13.56),l.finish();const h=new gs(16757581,0,7,1.75);h.position.set(0,2.88,3.59),c.add(h),a.push(d=>{h.intensity=(1-d.day)*15});const v=new le(new mt(.083,8,6),new Ze({color:16732208}));v.position.set(4.5,13.56,-5.76),c.add(v),a.push(d=>v.scale.setScalar(.64+Math.pow(.5+.5*Math.sin(d.time*4),12)*1.26));const p=i(-68,-57,.86),y=$e(p,s);y.at(-1.74,0,-1.32,[0,-.11,0],()=>si(y,1),.784),r(p,-1.74,-1.32,3.01,4.47),r(p,-2.17,2.24,.95,.94),y.at(2.86,0,1.94,[0,.29,0],()=>i0(y));for(const d of[-1,0,1])r(p,2.86+.29*d,1.94+.96*d,1.16,2.37);y.finish();for(const[d,x,m]of[[54,39,.94],[27,87,-1.86]]){const u=i(d,x,m);a.push(r0(u,s)),r(u,0,0,1.34,3.3)}for(let d=0;d<3;d++)a.push(Jc(Oe(e),n,d,s.contact,o));return{colliders:o,mats:s,update(d){for(const x of a)x(d);s.glass.emissiveIntensity=.022+1.36*(1-d.day),s.light.color.setScalar(1.25+2.7*(1-d.day))}}}function ii(e,n){const t=new J,o=new J,a=new J;let s=!1;return{value:t,rate:o,step(i,r,c=1){if(!s)return t.copy(i),s=!0,t;const l=Math.max(1,Math.ceil(r*60)),f=r/l,h=e*c;for(let v=0;v<l;v++)a.subVectors(i,t).multiplyScalar(h*h).addScaledVector(o,-2*n*h),o.addScaledVector(a,f),t.addScaledVector(o,f);return t}}}function va(e,n,t,o){const a=Math.max(1,Math.ceil(o*120)),s=o/a;for(let i=0;i<a;i++){const r=(t*Math.cos(e.angle)-n*Math.sin(e.angle))/e.length-(e.damping??0)*e.rate;e.rate+=r*s,e.angle+=e.rate*s}return e}function d0(){const e=ii(2.3,.17),n=ii(1,.045);return function(o,a){o.sway=e.step(o.down,a),o.hang=n.step(o.down,a,Math.sqrt(o.weight/.9))}}function ga(e,n,t,o,a,s,i,r=1.5,c=.86){if(typeof document>"u")return null;const l=document.createElement("canvas");l.width=768,l.height=Math.round(768*c/r);const f=l.getContext("2d"),h=new Ta(l);h.colorSpace=Ca,h.anisotropy=8;function v(){f.fillStyle="#17303a",f.fillRect(0,0,l.width,l.height),f.fillStyle="#f0843a",f.fillRect(0,0,l.width,15),f.fillStyle="#ffdca6",f.font='800 58px "Manrope Variable",sans-serif',f.fillText(s,42,98,684),f.fillStyle="#e9f1ee",f.font='600 33px "Manrope Variable",sans-serif',i.forEach((y,d)=>f.fillText(y,42,160+d*47,690)),h.needsUpdate=!0}v(),document.fonts?.load('600 33px "Manrope Variable"').then(v,()=>{});const p=new le(new Qt(r,c),new Ot({map:h,emissiveMap:h,emissive:16777215,emissiveIntensity:.3}));return p.position.set(n,t,o),p.rotation.set(-.24,a,0,"YXZ"),e.add(p),p}const fo={x:-15,z:-28.5,r:9.6,y:2.75},{lerp:u0}=ie,Lt=J;function h0(e=13){return Array.from({length:e},(n,t)=>4*(60/(2*Math.PI*(12+t)))**2)}const Mt=36,On=8.1;function p0(e,n,t,o){const a=Math.max(1,Math.ceil(o*60)),s=o/a;for(let i=0;i<a;i++){const r=e.s/Mt;e.v+=(5/7*(t*Math.cos(r)-n*Math.sin(r))-.16*e.v)*s,e.s+=e.v*s,Math.abs(e.s)>On-.5&&(e.s=Math.sign(e.s)*(On-.5),e.v*e.s>0&&(e.v*=-.32))}}const bo=11.6;function m0(e,n,t,o){const a=Math.max(1,Math.ceil(o*60)),s=o/a,i=fe(bo/2*t,-1.55,1.55),r=Math.sqrt(2*n/(bo+3.4));for(let c=0;c<a;c++)e.v+=((i-e.x)*r*r-.42*r*e.v)*s,e.x+=e.v*s}function v0(e,n,t){for(const o of[-1,1]){const a=o*(t/2+.62);for(const s of[-1,1])e.tube(W.white,[a,-.2,1+s*1.25],[a,3.42,1],.075),e.cyl(W.steel,a,.03,1+s*1.22,.2,.14,10),e.tube(W.orange,[a,.55,1+s*1.02],[a,.95,1+s*.87],.092);e.tube(W.steel,[a,1.05,.17],[a,1.05,1.83],.04),e.ball(W.lamp,a,3.6,1,.085)}e.box(W.white,0,3.42,1,t+1.6,.15,.17),e.box(W.orange,0,3.33,1,t+1.3,.05,.2);for(let o=0;o<n;o++)e.cyl(W.steel,(o-(n-1)/2)*t/(n-1),3.29,1,.055,.1,8)}function g0(e,n,t,o,a){const s=Oe(e,fo.x,n.height(fo.x,fo.z),fo.z,-17*ce),i=$e(s,t),r=(H,Q,Y,ee)=>{const te=new Lt(H,0,Q).applyAxisAngle(new Lt(0,1,0),s.rotation.y).add(s.position);o.push({x:te.x,z:te.z,r:Y,top:te.y+ee})},c=h0(),l=c.length,f=6.3;v0(i,l,f);for(const H of[-1,1])for(const Q of[-1,1])r(H*(f/2+.62),1+Q*1.1,.22,3);const h=c.map(H=>({length:H,angle:0,rate:0,damping:.011})),v=new Gt(new Dt(.006,.006,1,4).translate(0,-.5,0),new Ze({color:14214118}),l),p=new Gt(new mt(.125,20,14),new vt({metalness:.35,roughness:.28,emissive:16777215,emissiveIntensity:.02}),l),y=new oe;for(let H=0;H<l;H++)p.setColorAt(H,y.setHSL(.06+.47*H/(l-1),.82,.55));p.castShadow=!0,v.frustumCulled=p.frustumCulled=!1,s.add(v,p);const d=-6.9;for(let H=-16;H<=16;H++){const Q=H/16*On,Y=Q/Mt,ee=-Mt*Math.sin(Y),te=.5+Mt*(1-Math.cos(Y));i.at(d,te,ee,[Y,0,0],()=>{i.box(W.bone,0,-.06,0,.62,.09,.53);for(const re of[-1,1])i.box(H%4?W.white:W.orange,re*.41,.06,0,.09,.3,.53),i.box(W.steel,re*.31,0,0,.12,.06,.53,[0,0,re*.7])}),H%4===0?(i.box(W.steel,d,(te-.25)/2-.1,ee,.34,te+.02,.2),r(d,ee,.5,te+.25)):H%2===0&&r(d,ee,.44,te+.25)}for(let H=-12;H<=12;H+=3){const Q=H*ce,Y=-Mt*Math.sin(Q),ee=.5+Mt*(1-Math.cos(Q));i.box(H?W.ice:W.lamp,d+.47,ee+.2,Y,.03,H%6?.16:.3,.05)}for(const H of[-1,1])i.at(d,.5+Mt*(1-Math.cos(On/Mt)),-H*On,[H*.225,0,0],()=>i.box(W.orange,0,.18,0,.95,.62,.12));const x={s:0,v:0},m=new le(new mt(.4,28,18),new vt({vertexColors:!0,roughness:.42,metalness:.1}));{const H=m.geometry.attributes.position,Q=[];for(let Y=0;Y<H.count;Y++){const ee=Math.sin(H.getY(Y)*23+Math.sin(H.getX(Y)*15)*1.3)*.5+.5;y.setRGB(.56,.21,.09).lerp(new oe(.92,.68,.38),ee).toArray(Q,Y*3)}m.geometry.setAttribute("color",new ae(Q,3))}m.castShadow=!0,s.add(m);const u=6.6,w=1.86;for(const H of[-1,1]){const Q=H*bo/2;i.cyl(W.steel,u,.06,Q,.62,.3,20),i.cyl(W.copper,u,.24,Q,.5,.16,20),i.cyl(W.steel,u,3.63,Q,.47,.12,20),i.cyl(W.orange,u,3.74,Q,.36,.12,20);for(let Y=0;Y<4;Y++){const ee=Y*Math.PI/2+.78;i.tube(W.steel,[u+.47*Math.cos(ee),.2,Q+.47*Math.sin(ee)],[u+.47*Math.cos(ee),3.6,Q+.47*Math.sin(ee)],.025)}for(let Y=0;Y<=16;Y++)i.box(Y%4===0?W.lamp:W.bone,u-.44,.45+Y*.18,Q,.03,.017,Y%4===0?.2:.11);i.tube(W.copper,[u,.2,Q],[u,.2,H*.85],.13);for(let Y=1;Y<5;Y++)i.cyl(W.steel,u,.2,Q-H*Y*1.05,.17,.08,12,.17,[Math.PI/2,0,0]);r(u,Q,.6,3.8)}i.cyl(W.steel,u,.75,0,.98,.2,28,.98,[0,0,Math.PI/2]),i.cyl(W.ink,u-.11,.75,0,.86,.02,28,.86,[0,0,Math.PI/2]),i.box(W.steel,u,0,0,.5,.5,1.5),r(u,0,.95,1.7);const P=new ya({color:13627125,transparent:!0,opacity:.17,shininess:120,specular:16777215,depthWrite:!1,side:Se}),C=new ya({color:1484980,emissive:742755,transparent:!0,opacity:.82,shininess:90}),b=[-1,1].map(H=>{const Q=new le(new Dt(.42,.42,3.3,24,1,!0),P);Q.position.set(u,1.95,H*bo/2);const Y=new le(new Dt(.385,.385,1,24).translate(0,.5,0),C);return Y.position.set(u,.32,H*bo/2),s.add(Y,Q),Y}),z=new le(new Dt(.011,.011,1,6),new Ze({color:8387839,transparent:!0,opacity:.75,blending:Ct,depthWrite:!1}));s.add(z);const M=Oe(s,u-.15,.75,0),k=$e(M,t);for(let H=0;H<10;H++)k.at(0,0,0,[H*Math.PI/5,0,0],()=>{k.box(H%5?W.bone:W.orange,0,.42,0,.09,.72,.05),k.box(W.steel,0,.72,.06,.1,.17,.15,[.4,0,0])});k.cyl(W.orange,0,0,0,.15,.14,14,.15,[0,0,Math.PI/2]),k.finish();const g={x:0,v:0},A=new le(new mt(.12,12,8),new Ze);A.position.set(u,1.86,0),i.tube(W.steel,[u,1.6,0],[u,1.78,0],.05),s.add(A);const S=Oe(s,-1.2,.3,-6.6),T=new le(new Dt(.013,.013,1,5).translate(0,.5,0),new Ze({color:14277848}));i.cyl(W.steel,-1.2,.1,-6.6,.55,.4,12,.4),i.cyl(W.orange,-1.2,.36,-6.6,.22,.24,10),r(-1.2,-6.6,.55,.5);const q=Oe(S),_=$e(q,t);for(let H=0;H<12;H++)_.add(H%2?W.white:W.orange,new mt(1.75,3,18,H*Math.PI/6,Math.PI/6),0,1.95,0);_.cyl(W.ink,0,.17,0,.2,.12,12,.34),_.box(W.steel,0,-.12,0,.42,.38,.42),_.ball(W.red,0,-.37,0,.06),_.finish(),S.add(T);const I={dir:new Lt(0,1,0),speed:new Lt,length:15};i.finish(),ga(s,-2.6,.98,4.3,.12,"Маятниковая волна",["Чем слабее тяжесть, тем медленнее","качаются отвесы. Их центр смещён к Орону.","E — запустить снова"]),ga(s,d+1.6,.98,4.9,-.35,"Приливные часы",["Камень катится туда, где «низ».","Шкала — наклон тяжести в градусах.","Полный ход туда и обратно — 1 ч 55 мин."]),ga(s,u-1.7,.98,4.9,.35,"Наклонный горизонт",["Вода в сосудах стоит на одном уровне.","Луч между ними показывает этот уровень.","Прилив вращает колесо в обе стороны."]);const $=$e(s,t);for(const[H,Q]of[[-2.6,4.3],[d+1.6,4.9],[u-1.7,4.9]]){for(const Y of[-.5,.5])$.tube(W.steel,[H+Y,-.2,Q-.1],[H+Y,.95,Q-.07],.033);r(H,Q,.36,1.3)}$.finish();const L=new Ft,D=new Je,F=new Lt(1,0,0),V=new Lt(1,1,1),R=new Lt,U=new Lt(1,1,1),j=new Lt(0,1,0),E=new Lt,B=new Lt;let G=0,O=null,N=0;const X=s.position.clone(),K={wave:h,ball:x,tube:g,balloon:I,launch(){G=2.4,N=0},position:X};G=.01;function Z(H){const Q=O===null?0:Math.min(.075,H.time-O),Y=O===null;O=H.time;const ee=-H.accel.y,te=H.accel.dot(Ke),re=Math.atan2(te,ee);Y&&(x.s=re*Mt,g.x=fe(bo/2*H.slope,-1.55,1.55)),N+=Q,N>125&&G<=0&&K.launch();const ve=re+.36;if(G>0){G-=Q;for(const we of h)we.angle=Y?ve:u0(we.angle,ve,1-Math.exp(-Q*3.2)),we.rate=0}else for(const we of h)va(we,ee,te,Q);h.forEach((we,lt)=>{const gt=(lt-(l-1)/2)*f/(l-1);L.setFromAxisAngle(F,we.angle),v.setMatrixAt(lt,D.compose(R.set(gt,3.26,1),L,U.set(1,we.length,1))),p.setMatrixAt(lt,D.compose(R.set(gt,3.26-we.length*Math.cos(we.angle),1-we.length*Math.sin(we.angle)),L,V))}),v.instanceMatrix.needsUpdate=p.instanceMatrix.needsUpdate=!0,p.material.emissiveIntensity=.02+.12*(1-H.day),p0(x,ee,te,Q);const Ae=x.s/Mt,Pe=Mt-.39;m.position.set(d,.5+Mt-Pe*Math.cos(Ae),-Pe*Math.sin(Ae)),m.rotation.x=-x.s/.4,m0(g,H.weight,H.slope,Q),b[0].scale.y=w+g.x-.32,b[1].scale.y=w-g.x-.32,z.scale.y=Math.hypot(bo,2*g.x),z.position.set(u,w,0),z.rotation.x=Math.PI/2+Math.atan2(2*g.x,bo),M.rotation.x-=g.v*Q*16;const ye=fe(Math.abs(g.v)*2.6,0,1);A.material.color.setRGB(.12+.95*ye,.1+.72*ye,.08+.35*ye),C.emissiveIntensity=.25+.8*(1-H.day),E.copy(H.accel).multiplyScalar(-1.5).addScaledVector(H.windVector,.17).applyAxisAngle(j,-s.rotation.y),Y&&I.dir.copy(E).normalize(),I.speed.addScaledVector(E,Q/I.length*2.2).multiplyScalar(Math.exp(-.34*Q)),I.speed.addScaledVector(I.dir,-I.speed.dot(I.dir)),I.dir.addScaledVector(I.speed,Q).normalize(),T.scale.y=I.length,T.quaternion.setFromUnitVectors(j,I.dir),q.position.copy(I.dir).multiplyScalar(I.length),q.quaternion.setFromUnitVectors(j,B.copy(E).normalize())}return Object.assign(K,{update:Z})}const dn={x:-34,z:6,r:5.2,y:3.1},{smoothstep:ri}=ie,In=[{x:0,z:0,speed:9.4,size:1,period:15},{x:-3.1,z:2.2,speed:6,size:.62,period:9},{x:2.7,z:2.5,speed:4.7,size:.5,period:6.5}];function x0(e,n,t){const{period:o}=In[t],a=ri(e,.4+.05*t,.72),s=ri(Math.sin(n*6.283/o+t*2.1),-.42,.05);return a*s}function b0(e,n,t,o,a){const s=new Bt,{x:i,z:r}=dn,c=n.height(i,r);s.position.set(i,0,r),e.add(s);const l=new vt({vertexColors:!0,roughness:.8}),f=new vt({color:4182216,emissive:678496,emissiveIntensity:.5,roughness:.12,metalness:.1});for(const z of In){z.y=n.height(i+z.x,r+z.z);const M=z.size,k=[[1.9,-.25],[1.75,.05],[1.45,.17],[1.2,.36],[1,.42],[.86,.62],[.62,.8],[.5,.78],[.42,.55]].map(([_,I])=>new Ge(_*M,I*M)),g=new Li(k,30),A=g.attributes.position,S=[];for(let _=0;_<A.count;_++){const I=A.getX(_),$=A.getY(_),L=A.getZ(_),D=Math.sin(I*7.3+z.x)*Math.cos(L*6.1)*.5+Math.sin(I*17-L*13)*.25;A.setXYZ(_,I*(1+D*.09),$*(1+D*.12),L*(1+D*.09));const F=new oe(15326662).lerp(new oe(13597242),fe(.62-$/M*.85+D*.4,0,1));$<.02&&F.lerp(new oe(3840646),.45),S.push(F.r,F.g,F.b)}g.setAttribute("color",new ae(S,3)),g.computeVertexNormals();const T=new le(g,l);T.castShadow=T.receiveShadow=!0,T.position.set(z.x,z.y,z.z);const q=new le(new Ri(.52*M,20).rotateX(-Math.PI/2),f);q.position.set(z.x,z.y+.66*M,z.z),s.add(T,q),o.push({x:i+z.x,z:r+z.z,r:1.05*M,top:z.y+.8*M})}const h=t?700:2200,v=new Float32Array(h*3),p=new Float32Array(h),y=Array.from({length:h},(z,M)=>({vent:M%10<6?0:M%10<8?1:2,age:9,life:0,p:new J,v:new J,delay:Math.random()*2.5})),d=new be;d.setAttribute("position",new ho(v,3)),d.setAttribute("alpha",new ho(p,1));const x={map:{value:a},tint:{value:new oe},screen:{value:400}},m=new Mn(d,new Re({uniforms:x,transparent:!0,depthWrite:!1,vertexShader:`attribute float alpha;varying float a;uniform float screen;
      void main(){a=alpha;vec4 e=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*e;
      gl_PointSize=clamp(screen*projectionMatrix[1][1]*(.12+.34*(1.-min(alpha,1.)))/max(.1,-e.z),1.,60.);}`,fragmentShader:`uniform sampler2D map;uniform vec3 tint;varying float a;
      void main(){float m=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(tint,m*min(1.,a*.8));if(gl_FragColor.a<.01)discard;
      #include <colorspace_fragment>
      }`})),u=new Ge;m.onBeforeRender=z=>{x.screen.value=(z.getRenderTarget()?.height??z.getDrawingBufferSize(u).y)*.5},m.frustumCulled=!1,s.add(m);const w=Array.from({length:t?12:22},(z,M)=>{const k=new Ya(new Za({map:a,transparent:!0,depthWrite:!1}));return s.add(k),{sprite:k,vent:M%5<3?0:M%5===3?1:2,offset:Math.random(),spin:Math.random()*6.3}}),P=new J,C={active:[0,0,0],peak:0};function b(z,M){const k=Math.hypot(z.camera.position.x-i,z.camera.position.z-r)<240;if(s.visible=k,In.forEach((T,q)=>C.active[q]=x0(z.ease,z.time,q)),!k)return;C.peak=0;const g=Math.max(1,Math.ceil(M/.034)),A=M/g;y.forEach((T,q)=>{const _=In[T.vent],I=C.active[T.vent];if(T.age+=M,T.age>T.life){if(T.delay-=M,p[q]=0,T.delay<=0&&(I>.05||Math.random()<.004)){const $=_.speed*Math.sqrt(Math.max(.07,I))*(.62+.38*Math.sqrt(Math.random())),L=Math.random()*6.283,D=Math.random()**2*.085;T.p.set(_.x+Math.sin(L)*.2*_.size,_.y+.7*_.size,_.z+Math.cos(L)*.2*_.size),T.v.set(Math.sin(L)*D*$,$,Math.cos(L)*D*$),T.age=0,T.life=2.05*$/z.weight,T.delay=Math.random()*.5}}else{for(let $=0;$<g;$++)T.v.addScaledVector(z.accel,A).addScaledVector(P.crossVectors(Pt,T.v),2*z.spinRate*A),T.v.x+=(z.windVector.x-T.v.x)*.04*A,T.v.z+=(z.windVector.z-T.v.z)*.04*A,T.p.addScaledVector(T.v,A);p[q]=Math.min(1,.35+T.age*20)*(1-.55*T.age/T.life),C.peak=Math.max(C.peak,T.p.y-c),T.p.y<_.y-.4&&(T.age=T.life+1)}v[q*3]=T.p.x,v[q*3+1]=T.p.y,v[q*3+2]=T.p.z}),d.attributes.position.needsUpdate=d.attributes.alpha.needsUpdate=!0;const S=.2+.8*z.skyLight;x.tint.value.setRGB(.93,.98,1).lerp({r:1,g:.76,b:.56},z.planetGlow*(1-z.day)*.6).multiplyScalar(S);for(const T of w){const q=In[T.vent],_=.25+.75*C.active[T.vent],I=(z.time*.11+T.offset)%1,$=q.size*(.8+I*(4+9*_)*fe(4/z.weight,.8,1.8));T.sprite.position.set(q.x-z.down.x*$+z.windVector.x*I*I*1.7,q.y+$,q.z-z.down.z*$+z.windVector.z*I*I*1.7),T.sprite.scale.setScalar(q.size*(1+I*6.4)),T.sprite.material.opacity=.42*_*Math.sin(Math.PI*Math.sqrt(I)),T.sprite.material.rotation=T.spin+z.time*.1,T.sprite.material.color.copy(x.tint.value)}}return Object.assign(C,{update:b})}const Wn=e=>Math.min(1,Math.max(0,e)),ko=(e,n,t)=>e+(n-e)*t,cs=e=>e*e*(3-2*e),Le=(e,n,t)=>cs(Wn((t-e)/(n-e))),xo=(e,n,t,o)=>Math.sqrt((e-t)**2+(n-o)**2);function lr(e){let n=e|0;return()=>(n=Math.imul(n,1664525)+1013904223|0,(n>>>0)/4294967296)}function cr(e){const n=lr(e),t=Float32Array.from({length:65536},n);return(o,a,s=255)=>{const i=Math.floor(o),r=Math.floor(a),c=cs(o-i),l=cs(a-r),f=(r&s)<<8,h=(r+1&s)<<8,v=i&s,p=i+1&s;return ko(ko(t[f+v],t[f+p],c),ko(t[h+v],t[h+p],c),l)}}function y0(e){const n=cr(e),t=[{x:-3,z:-4,r:4.8,y:1.1},{x:-48,z:-46,r:5.7,y:3.05},{x:64,z:32,r:4.2,y:2.32},{x:17,z:84,r:3.75,y:1.15}],o=[[13,-20,10,2.5],[-68,-57,7,5.5],[54,39,3,3.85],[27,87,3,2.4],[fo.x,fo.z,fo.r,fo.y],[dn.x,dn.z,dn.r,dn.y]],a=[];function s(h,v){for(let p=1;p<v.length;p++){const[y,d]=v[p-1],[x,m]=v[p],u=x-y,w=m-d;a.push({a:y,b:d,dx:u,dz:w,s:1/(u*u+w*w),width:h})}}s(1.02,[[0,12],[0,8],[.45,5],[1,2.5],[3.35,-2],[4.55,-8],[8,-11],[10,-16],[13,-20]]),s(.68,[[4.55,-8],[1,-12],[-8,-14],[-20,-13],[-31,-18],[-39,-21],[-47,-32],[-56,-41],[-59,-49],[-68,-57]]),s(.68,[[0,12],[4,22],[12,31],[22,33],[31,29],[40,29],[47,36],[54,39],[61,40]]),s(.65,[[22,33],[26,45],[19,56],[13,70],[21,76],[23,83],[27,87]]),s(.62,[[13,-20],[24,-31],[36,-31],[40,-41],[42,-52]]),s(.72,[[-8,-14],[-11,-18],[-14,-22]]),s(.72,[[13,-20],[22,-26],[21,-32],[14,-36.6],[9,-36.6]]),s(.62,[[-3,14],[-14,17],[-24,14],[-31,10]]);function i(h,v){if(h<-71||v<-60||h>65||v>92)return 3;h+=(n(h*.25,v*.25)-.5)*.8,v+=(n(2+h*.2,5+v*.2)-.5)*.8;let p=9;for(let y=0;y<a.length;y++){const{a:d,b:x,dx:m,dz:u,s:w,width:P}=a[y],C=h-d,b=v-x,z=Wn((C*m+b*u)*w),M=((C-z*m)**2+(b-z*u)**2)/(P*P);M<p&&(p=M)}return Math.sqrt(p)}function r(h,v){let p=Math.min(xo(h,v,2.6,1)-1.24,xo(h,v,0,8)-1.25);for(const[y,d,x]of o)p=Math.min(p,xo(h,v,y,d)-x);for(const y of t)p=Math.min(p,xo(h,v,y.x,y.z)-y.r);return Math.min(p,(l.near(h,v)?.d??99)-3.1)}function c(h,v){const p=Math.sqrt(h*h+v*v),y=Math.abs(h),d=n(h*.0161+9,v*.0161+8),x=n(h*.134,v*.134),m=n(h*.046+132,v*.046);let u=2+10*d*d+(m-.5)*4+(x-.5)*1.1;if(p>54){const w=v<0?Le(.12,.99,y/p):1,P=Le(54,171,p)*(.35+.4*w),C=Math.abs(n(h*.017+m*.22,v*.015-14)-.5),b=Math.abs(n(h*.047+4,v*.043)-.5),z=Math.max(0,1-C*2.4-b*.67),M=.56+.35*Math.cos(p*.048+d*5.6);u+=P*(4+(.14+M*M)*38*z**1.6+d*8+(x-.5)*3),u+=(26+z*27)*Le(328,464,p)}if(p<115){const w=2.08+.27*(m-.5)+.09*(x-.5);u=ko(w,u,Le(12,38,p));for(const[P,C,b,z]of o){const M=xo(h,v,P,C);u=ko(z,u,Le(b,b+10,M))}for(const P of t){const C=xo(h,v,P.x,P.z);if(C>P.r+8)continue;const b=C-P.r,z=1.63*((C/P.r)**2-1),M=(.29*P.r+(P===t[0]?.325:.46))*Math.sin(Math.min(1,b/1.9)*1.571),k=P.y+(b<0?z:M)+.08*(x-.35);u=ko(k,u,Le(1.55,5.9,b))}}return u=ko(2.76,u,Le(1.22,2.1,xo(h,v,2.6,1))),u+=1.18*Le(3.6,9.75,v)*Le(21,11,v)*Le(10,2,y),u}const l=Ic(c);return{pools:t,path:i,clearance:r,elevation:(h,v)=>l.shape(h,v,c(h,v)),noise:n,route:l}}function w0(e){const n=cr(e^1347),t=256,o=new Uint8Array(t*t*4),a=new Float32Array(t*t),s=(r,c)=>a[(r&255)+(c&255)*256];for(let r=0;r<t;r++)for(let c=0;c<t;c++){const l=n(c/8,r/8,31)*.31+n(c/4,r/4,63)*.26+n(c/2,r/2,127)*.19+n(c,r)*.24,f=n(c/4,r/4,63)+.24*n(c/2,r/2,127),h=Le(.745,.86,f)*(.13+.11*n(c/16,r/16,15));a[c+256*r]=l*.8+.25*Math.abs(n(c/16,r/16,15)-.5)+h+.076}for(let r=0;r<t;r++)for(let c=0;c<t;c++){const l=4*(c+t*r);o[l]=255*Wn(.5+1.28*(s(c-1,r)-s(c+1,r))),o[l+1]=255*Wn(.5+1.28*(s(c,r-1)-s(c,r+1))),o[l+2]=255*Wn(.5+1.84*(s(c,r)-.56)),o[l+3]=255*(n(c/32,r/32,7)*.6+n(c/16,r/16,15)*.26+n(c/8,r/8,31)*.14)}const i=new po(o,t,t);return i.wrapS=i.wrapT=mo,i.magFilter=qt,i.minFilter=to,i.generateMipmaps=i.needsUpdate=!0,i}function M0(e){const n=e?512:1024,t=n/160,o=new Uint8Array(n*n),a=new po(o,n,n,Ir);a.magFilter=qt,a.minFilter=to,a.generateMipmaps=a.needsUpdate=!0;function s(i,r,c,l){const f=i*t+n/2,h=r*t+n/2,v=Math.max(.94,c*t);for(let p=Math.max(1,Math.floor(h-v));p<=h+v&&p<n-1;p++)for(let y=Math.max(1,Math.floor(f-v));y<=f+v&&y<n-1;y++){const d=((y+.5-f)**2+(p+.5-h)**2)/(v*v);d<1&&(o[y+p*n]=Math.max(o[y+p*n],255*l*(1-d)**2))}}return{texture:a,paint:s}}function z0(e,n,t){const o=new Ot({vertexColors:!0});return o.onBeforeCompile=a=>{a.uniforms.grain={value:e},a.uniforms.soilShade={value:t},a.uniforms.wet=n,a.vertexShader=`varying vec3 terrainCoord;
`+a.vertexShader.replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
      vec4 site = vec4(transformed,1.);
      #ifdef USE_INSTANCING
        site = instanceMatrix * site;
      #endif
      terrainCoord = (modelMatrix * site).xyz;`),a.fragmentShader=`varying vec3 terrainCoord; uniform sampler2D grain,soilShade; uniform float wet;
`+a.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 uvRelief = terrainCoord.xz + terrainCoord.y * vec2(.33,-.73);
      vec4 silica = texture2D(grain,uvRelief*.615)-.5;
      vec4 grit = texture2D(grain,uvRelief*.215 + .0017*silica.aa)-.5;
      vec4 lichen = texture2D(grain,uvRelief*.042)-.5;
      vec3 field = texture2D(grain,uvRelief*.0067).rgb - .5;
      float seams = abs(lichen.a+.34*grit.a+.07*silica.r);
      float mineral = smoothstep(.29,.43,silica.b+.27*grit.a);
      float moss = smoothstep(.09,.36,grit.a+.44*lichen.b+.09*silica.b);
      diffuseColor.rgb *= clamp(1. + silica.b*.69 + grit.b*.64 + lichen.b*.51 + field.b*.54,.31,1.74);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.63,.95,.68),moss);
      diffuseColor.rgb += vec3(.126,.086,.051)*mineral;
      #ifdef USE_INSTANCING
        float fault = dot(terrainCoord,vec3(-2.7,13.48,1.36))+lichen.a*3.+grit.a;
        float vein = 1.-smoothstep(.038,.23,abs(sin(fault*.45))+.33*seams);
        diffuseColor.rgb *= .95+.17*sin(fault)+.097*sin(fault*2.);
        diffuseColor.rgb += vec3(.076,.069,.045)*vein;
      #else
        diffuseColor.rgb *= .84+.16*smoothstep(.003,.031,seams);
        diffuseColor.rgb *= 1.-texture2D(soilShade,terrainCoord.xz/160.+.5).r;
      #endif
      diffuseColor.rgb *= 1.-.24*wet;`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      vec2 perturb = silica.rg*.67 + grit.rg*.73 + lichen.rg*.41;
      normal = normalize(normal + mat3(viewMatrix)*vec3(perturb.x,-.39*perturb.y,perturb.y));`).replace("#include <opaque_fragment>",`
      #if NUM_DIR_LIGHTS > 0
        vec3 eye=normalize(vViewPosition);
        vec3 reflection=reflect(-directionalLights[0].direction,normal);
        float sparkle=pow(max(0.,dot(reflection,eye)),32.)*(.074*mineral+.19*wet);
        outgoingLight+=sparkle*directionalLights[0].color;
      #endif
      #ifdef USE_FOG
        float radius=length(vViewPosition);
        float hazeDepth=radius*fogDensity;
        float altitude=smoothstep(28.,75.,terrainCoord.y+12.*field.b);
        float air=1.-exp(-hazeDepth*hazeDepth*(.89-.52*altitude));
        float veil=smoothstep(50.,260.,radius)*(1.-altitude);
        float cloud=smoothstep(.0045,.012,fogDensity);
        vec3 scatter=mix(vec3(.28,.56,.66),vec3(1.),.37*veil+cloud*(1.-.37*veil));
        outgoingLight=mix(outgoingLight,fogColor*scatter,air);
      #endif
      #include <opaque_fragment>`).replace("#include <fog_fragment>","")},o}function k0(e,n,t,o){const{path:a,noise:s,pools:i,elevation:r,route:c}=n,l=new Map,f=new Map,h=(M,k)=>M*100+k,v=(M,k)=>l.get(h(M,k));for(let M=-16;M<=16;M++)for(let k=-16;k<=16;k++){const g=32*k,A=32*M,S=Math.sqrt(g*g+A*A);if(S>564)continue;let T=S<71?32:S<129?16:S<350?8:4;i.some(q=>Math.abs(g-q.x)<q.r+20&&Math.abs(A-q.z)<q.r+20)&&(T=64),T<32&&c.xs.some((q,_)=>Math.abs(q-g)<22&&Math.abs(c.zs[_]-A)<22)&&(T=32),!k&&!M&&(T=128),o&&(T=Math.max(4,T/2)),l.set(h(k,M),{i:k,j:M,x:g-16,z:A-16,n:T,ys:new Float32Array((T+1)**2)})}const p=new oe(3764571),y=new oe(12429164),d=new oe(3168083),x=new oe(3289923),m=new oe(8809832),u=new oe(10074553),w=new oe(11961692),P=new oe(4012344),C=new oe(9273208),b=new oe,z=new oe;for(const{i:M,j:k,x:g,z:A,n:S,ys:T}of l.values()){let F=function(B,G,O){if(B>=S)return;const N=S/B;for(let X=1;X<S;X++){const K=X%N,Z=G+(X-K)*O;T[G+X*O]=ko(T[Z],T[Z+N*O],K/N)}};const q=32/S,_=S+1,I=v(M-1,k)?.n??S,$=v(M+1,k)?.n??S,L=v(M,k-1)?.n??S,D=v(M,k+1)?.n??S;for(let B=0;B<=S;B++)for(let G=0;G<=S;G++)T[B+_*G]=r(g+B*q,A+G*q);F(I,0,_),F($,S,_),F(L,0,1),F(D,_*S,1);const V=h(Math.floor(M/6),Math.floor(k/6));f.has(V)||f.set(V,{pos:[],col:[],indices:[]});const{pos:R,col:U,indices:j}=f.get(V),E=R.length/3;for(let B=0;B<=S;B++)for(let G=0;G<=S;G++){const O=G+B*_,N=g+G*q,X=T[O],K=A+B*q;R.push(N,X,K);const Z=(T[O+(G<S?1:0)]-T[O-(G?1:0)])/((G&&G<S?2:1)*q),H=(T[O+(B<S?_:0)]-T[O-(B?_:0)])/((B&&B<S?2:1)*q),Q=Math.sqrt(Z*Z+H*H),Y=s(N*.061+3,K*.061),ee=s(N*1.33,K*1.33);if(b.copy(p).lerp(y,Le(.28,.86,Y+ee*.17)),b.lerp(d,Le(6,31,X+Y*11)),z.copy(x).lerp(m,s(N*.086+X*.077,K*.082)),b.lerp(z,Math.max(Le(.4,1.14,Q+.2*ee),Le(23,55,X))),b.lerp(u,Le(61,88,X+Y*9)*Le(1.48,.39,Q)),Math.abs(N)<86&&Math.abs(K)<112){const te=a(N,K)+.68*(ee-.5);b.lerp(w,Le(1.44,.61,te));const re=c.near(N,K);re&&re.bridge<.6&&b.lerp(C,Le(3.9,2.5,re.d+ee));for(const ve of i){const Ae=xo(N,K,ve.x,ve.z)-ve.r;b.lerp(w,Le(2.04,.29,Ae+ee*.77)),b.lerp(P,Le(.29,-.14,Ae+.17*(ee-.5)))}}if(b.multiplyScalar(.83+ee*.26),U.push(b.r,b.g,b.b),G<S&&B<S){const te=E+O;j.push(te,te+_,te+1,te+1,te+_,te+_+1)}}}for(const M of f.values()){const k=new be;k.setAttribute("position",new ae(M.pos,3)),k.setAttribute("color",new ae(M.col,3)),k.setIndex(M.indices),k.computeVertexNormals();const g=new le(k,t);g.receiveShadow=!0,e.add(g)}n.height=(M,k)=>{const g=v(Math.floor((M+16)/32),Math.floor((k+16)/32));if(!g)return r(M,k);const{x:A,z:S,n:T,ys:q}=g,_=(M-A)*T/32,I=(k-S)*T/32,$=_|0,L=I|0,D=$+L*(T+1),F=_-$,V=I-L;return F+V<=1?(1-F-V)*q[D]+F*q[D+1]+V*q[D+T+1]:(F+V-1)*q[D+T+2]+(1-F)*q[D+T+1]+(1-V)*q[D+1]}}function S0(e,n,t=!1){const o=y0(n),a={value:0},s=w0(n),i=M0(t);o.shade=i.paint;const r=z0(s,a,i.texture);k0(e,o,r,t);const c=[],l=Wl(e,o,lr(n^32570),c,r,t),f=Dc(e,o,c,s,t);return{pools:o.pools,height:o.height,path:o.path,clearance:o.clearance,route:o.route,colliders:c,update(h){a.value=h.rain,l(h),f(h)},dispose(){s.dispose(),i.texture.dispose()}}}const qs=`
uniform float clock, rise, flow, level, span, response;
uniform vec2 tilt;
uniform vec3 impact;
uniform vec4 displacer;
const float turn=6.2831853;
vec2 radial(float a){return vec2(cos(a),sin(a));}


// A probe parts a stream before it hits the pond. At walking speed the
// stream instead gives the observer room. This is evaluated in lake space,
// from one shared pose, independently of the eye drawing the surface.
vec3 deflect(vec3 p){
  vec3 d=p-displacer.xyz;
  float force=abs(displacer.w)*(1.-smoothstep(.04,.93,length(d)));
  return p+force*vec3(d.x,.48*d.y,d.z);
}

// The three jets pinch together, then uncurl at different heights. The
// outer arms open around a hollow into which the central lens rises.
vec3 river(float arm,float t){
  float k=arm*2.094395;
  float wobble=sin(1.24*clock-8.*t+k);
  float strength=1.-.105*arm;
  float a=flow+k+t*(6.45-.64*arm)+.33*sin(7.6*t+.39*clock+k);
  float d=1.8-1.08*pow(max(.0,sin(clamp(t/.64,.0,1.)*3.14159)),1.47)
         +.52*sin(7.8*t-5.3)*smoothstep(.56,1.,t);
  d+=.18*wobble+.14*cos(k+clock*.51+12.*t);
  vec2 p=span*d*radial(a);
  // Curl the tips back into the crown and break the axial symmetry.
  p+=span*(.24*t*radial(k-.68*clock+5.*t)+.61*smoothstep(.72,1.,t)*radial(a+1.83));
  float h=(7.18*t-.415*sin(6.28*t))*strength+.24*wobble*t;
  h+=.105*t*sin(16.*t-clock*1.45+k);
  h-=.48*smoothstep(.91,1.,t);
  float kick=response*exp(-5.*(impact.y-t)*(impact.y-t));
  h+=kick*.27*sin(12.*t-clock*4.2+arm)*smoothstep(.0,.21,t);
  p+=impact.xz*(.14*kick*t);
  float y=level+dot(p,tilt)*(1.-t)+rise*h-.095*(1.-t)-.39*exp(-23.*t)*rise;
  return deflect(vec3(p.x,y,p.y));
}
vec3 pearl(){
  return deflect(vec3(.27*sin(.91*clock),level+rise*(4.53+.31*sin(clock*1.32)),.27*cos(clock*.8)));
}
`,A0=qs+`
attribute vec2 branch;
varying vec3 world, norm;
varying vec4 ribbon;
void main(){
  float t=position.x, theta=position.y;
  float arm=branch.x, lane=branch.y;
  float phi=turn*t*2.-clock*1.8+arm*2.;
  vec3 center=river(arm,t);
  vec3 along=normalize(river(arm,t+.003)-river(arm,t-.003));
  vec3 axis=normalize(cross(along,normalize(vec3(center.x,.0,center.z))));
  vec3 side=cross(axis,along);
  float twist=.92*sin(t*9.6+clock*.75+arm)+.54*sin(1.24*clock-8.*t+2.09*arm);
  vec3 wide=cos(twist)*side+sin(twist)*axis;
  vec3 thin=cos(twist)*axis-sin(twist)*side;
  float l=abs(lane);
  float pulse=.89+.19*sin(phi*1.8)+.16*cos(2.7*phi+theta*2.);
  float pinch=.87+.17*sin(21.*t-clock*2.9+arm*2.);
  float split=1.-smoothstep(.77,1.,t);
  float taper=mix(.13,1.,split)*(1.-smoothstep(.966,1.,t));
  float breakup=smoothstep(.55,.99,t);
  float width=(.435+.25*exp(-t*17.))*(1.-.16*arm)*pinch*taper;
  width*=1.+breakup*(.56*sin(phi*3.71)+.21*cos(phi*6.71));
  width*=smoothstep(0.,.38,rise)*(.72+.28*rise);
  float thickness=.196*taper*pulse*(1.-.18*arm)*smoothstep(.0,.35,rise);
  if(l>.5){
    center+=lane*(wide*(width+.077+.088*cos(phi))+.17*thin*sin(phi))*
             smoothstep(.0,.28,rise);
    float strand=(.031+.028*cos(29.*t-4.61*clock+lane))*taper*smoothstep(.0,.48,rise);
    width=strand;
    thickness=strand;
  }
  float ca=cos(theta), sa=sin(theta);
  float fluid=1.+.093*sin(41.*t-clock*4.+arm+3.*theta)+.055*cos(88.*t-7.*clock+theta*4.);
  vec3 pos=center+fluid*(wide*ca*width+thin*sa*thickness);
  world=(modelMatrix*vec4(pos,1.)).xyz;
  norm=normalize(ca*wide*max(thickness,.0001)+sa*thin*max(width,.0001));
  float strike=max(.0,displacer.w)*(1.-smoothstep(.085,.71,distance(pos,displacer.xyz)));
  ribbon=vec4(t,ca,strike,lane);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`,fr=`
uniform samplerCube valley;
uniform sampler2D waves;
uniform vec3 sunlight, beamColor, haze, reflectedDir;
uniform float reflectedPower, probeMix, day, night, fogDensity, clock, rise, response;
varying vec3 world, norm;
vec3 environmentAt(vec3 d){
  vec3 sky=mix(haze,vec3(.018,.124,.32)*(.12+day),smoothstep(.0,.7,d.y));
  vec3 ground=vec3(.032,.13,.087)*(.11+day);
  vec3 ambient=mix(ground,sky,smoothstep(-.22,.04,d.y));
  return mix(ambient,textureCube(valley,d).rgb,probeMix);
}
vec3 glass(vec3 n,vec3 v,float curve,float depth,float structure,float gold){
  float nv=clamp(dot(n,v),.0,1.);
  vec3 ray=reflect(-v,n);
  vec3 inside=refract(-v,n,.75019);
  vec3 back=normalize(n+2.*inside*max(.0,-dot(n,inside)));
  vec3 exitRay=refract(inside,-back,1.333);
  vec3 current=mix(inside,exitRay,curve);
  vec3 transmit=environmentAt(normalize(current));
  vec3 reflection=environmentAt(ray);
  float fresnel=.062+.934*pow(1.-nv,3.54);
  float phase=24.*nv+structure*6.+2.5*sin(clock*.84+world.y);
  vec3 film=.5+.5*cos(phase+vec3(.0,2.0944,4.1888));
  vec3 water=mix(vec3(.002,.27,.53),vec3(.008,.94,.81),structure);
  vec3 absorption=exp(-vec3(2.3,.61,.37)*depth);
  vec3 volume=transmit*absorption+water*(1.-absorption)*(.35+.38*day);
  volume+=vec3(.002,.082,.129)*(.68+.19*night+structure);
  vec3 col=mix(volume,reflection,fresnel);
  col+=film*fresnel*.21+vec3(.0,.19,.26)*structure;
  float beam=max(0.,dot(sunlight,ray));
  float planet=max(.0,dot(reflectedDir,ray));
  col+=beamColor*(10.*pow(beam,440.)+.77*pow(beam,24.));
  col+=vec3(1.,.57,.24)*(.26+reflectedPower)*pow(planet,9.);
  vec3 amber=vec3(2.62,.995,.136);
  col+=amber*gold*(.69+.32*night+.28*response);
  col+=(vec3(.18,.89,1.)+.45*film)*pow(1.-nv,5.)*(1.13+.62*structure);
  return col;
}
vec3 mist(vec3 color,float d){
  return mix(haze,color,exp(-d*d*fogDensity*fogDensity));
}
`,P0=fr+`
varying vec4 ribbon;
void main(){
  vec3 view=cameraPosition-world;
  float dist=length(view);
  vec3 v=view/dist;
  float t=ribbon.x,q=ribbon.y,lane=ribbon.w;
  float k=t*5.-clock*.74;
  vec2 uv=vec2(q*.31,k*.67);
  vec4 detail=texture2D(waves,uv);
  vec4 skin=texture2D(waves,vec2(q*.47+.13*detail.r,k*.38+clock*.23));
  vec3 n=normalize(norm+vec3(detail.r-.5,skin.r-.5,detail.g-.5)*.51);
  if(dot(v,n)<0.)n=-n;
  float net=pow(.62*skin.b+.54*detail.b,2.);
  float vein=sin(k*5.4+q*17.+skin.a*3.6+detail.r);
  float fine=smoothstep(.85,1.,vein);
  float thread=smoothstep(.71,.99,abs(q));
  float warm=step(.5,lane)*.63+.84*thread*smoothstep(.39,.89,skin.a);
  warm+=fine*.31*smoothstep(.35,.94,detail.a);
  vec3 color=glass(n,v,.53,1.43-.61*abs(q),clamp(net+.12*detail.a,.0,1.),warm);
  // An internal shadow moves along the thicker core of the sheet. Gold
  // lines travel along the current, separating into beads towards each tip.
  float spine=exp(-3.2*q*q);
  float fold=.6+.4*sin(q*7.3+k*3.7+.58*sin(k*8.2));
  color*=1.-spine*(.16+.29*fold);
  color+=vec3(1.55,.73,.18)*pow(.5+.5*sin(q*73.+k*5.+detail.a*4.5),23.)*
         smoothstep(.12,.88,fold)*smoothstep(.1,.68,skin.b);
  float rim=1.-clamp(dot(n,v),0.,1.);
  color+=vec3(.009,.37,.61)*(1.+.55*night)*(net+.18*fine+.35*rim);
  color+=vec3(.024,.32,.58)*smoothstep(.65,.94,t)*(.48+net);
  color+=vec3(1.94,.86,.26)*ribbon.z*(.34+1.07*net);
  float spray=smoothstep(.61,.98,t)*smoothstep(.25,.67,skin.a+.38*detail.b);
  if(spray>.77&&abs(lane)<.5)discard;
  float veil=.79+.17*rim+.055*net;
  veil*=smoothstep(.27,.98,dist)*(1.-.76*spray);
  if(veil<.03)discard;
  gl_FragColor=vec4(mist(color,dist),veil);
  #include <colorspace_fragment>
}`;function li(e){const n=e?88:152,t=[],o=[],a=[];for(let i=0;i<3;i++)for(let r=0;r<(e?2:3);r++){const c=r?e?4:6:e?10:16;for(let l=0;l<=n;l++)for(let f=0;f<c;f++){const h=t.length/3,v=f<c-1?h+1:h-c+1;t.push(l/n,f*2*Math.PI/c,0),o.push(i,r===2?-1:r),l<n&&a.push(h,v,v+c,h,v+c,h+c)}}const s=new be;return s.setAttribute("position",new ae(t,3)),s.setAttribute("branch",new ae(o,2)),s.setIndex(a),s}const ci=qs+`
attribute vec4 seeds;
attribute float kind;
varying vec3 world, norm;
varying vec4 lens;
void main(){
  float id=seeds.x, base=seeds.y, offset=seeds.z, weight=seeds.w;
  float a=id*turn+flow;
  float phase=clock*(.77+base*.43)+turn*offset;
  vec3 center;
  float size;
  float axis=1.;
  if(kind<.5){
    center=pearl();
    size=(.768+.073*sin(clock*1.67)+.05*response)*smoothstep(.24,.78,rise);
  }else if(kind<1.5){
    // A tilted orbital family. The large lenses complete an orbit in
    // roughly ten seconds, accompanied by smaller, faster satellites.
    a+=clock*(.21+.35*offset);
    float r=(1.16+1.37*base)*span;
    center=pearl()+vec3(r*cos(a),rise*(.75*sin(a+.41)+1.12*offset-.54),r*sin(a));
    size=.047+.196*pow(weight,3.);
    size*=smoothstep(.28,.76,rise);
  }else if(kind<2.5){
    // Detached drops retain the angular momentum of their parent stream.
    float arm=floor(id*3.);
    float t=fract(base+clock*(.089+.053*weight));
    float travel=.28+.72*t;
    center=river(arm,travel);
    float spread=(.12+offset*.44)*(.54+t);
    center.xz+=span*spread*radial(phase+id*38.);
    center.y+=rise*(.19*sin(phase*1.3)+.65*t*t);
    axis=1.2+.45*cos(phase*2.);
    size=(.014+.105*pow(offset,5.))*smoothstep(.0,.14,t)*(1.-smoothstep(.81,1.,t));
    size*=smoothstep(.04,.73,rise);
  }else if(kind<3.5){
    // Ejected spray follows a falling arc and meets the *current* plane.
    float t=fract(base+clock*(.128+.077*weight));
    float arm=floor(id*3.);
    vec3 tip=river(arm,1.);
    float r=length(tip.xz);
    a=atan(tip.z,tip.x)+1.52*t+.41*sin(phase);
    center.xz=span*radial(a)*mix(r/span,.71+1.93*offset,t);
    center.y=mix(tip.y,level+dot(tilt,center.xz),t*t)+rise*(1.16*weight*t*(1.-t)+.24*sin(phase));

    size=(.016+.136*pow(weight,4.))*smoothstep(.0,.077,t)*(1.-smoothstep(.89,1.,t));
    size*=smoothstep(.08,.79,rise);
    axis=1.+.62*t+.14*cos(phase);
  }else{
    // Spray at the foot of each spiral plus a local crown at the last splash.
    float t=fract(base+clock*(.6+.36*offset));
    vec3 foot=river(floor(id*3.),0.);
    vec2 start=foot.xz;
    float force=rise;
    if(weight>.77){
      start=impact.xz;
      force=response;
    }
    center.xz=start+radial(a)*(t*(.41+1.16*offset)+.19);
    center.y=level+dot(center.xz,tilt)+force*4.*t*(1.-t)*(.2+.82*offset);
    size=(.013+.043*base)*sin(t*3.14159)*smoothstep(.01,.59,force);
    axis=1.29;
  }
  vec3 point=position;
  float breathing=sin(phase*1.6+5.3*point.x+3.*point.z)*cos(point.y*5.-phase);
  float warp=1.+.052*breathing+.043*sin(phase+point.z*3.);
  point.y*=axis;
  // Keep the eye clear when the visitor actually wades into the fountain.
  vec3 pos=center+point*(size*warp);
  world=(modelMatrix*vec4(pos,1.)).xyz;
  norm=normalize(vec3(position.x,position.y/axis,position.z)+.057*vec3(breathing,cos(phase+point.x*4.),sin(phase+point.y*5.)));
  lens=vec4(size,weight,kind,phase);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`,fi=fr+`
varying vec4 lens;
void main(){
  vec3 view=cameraPosition-world;
  float dist=length(view);
  vec3 v=view/dist;
  vec3 n=normalize(norm);
  float nv=clamp(dot(n,v),0.,1.);
  float phase=lens.w;
  float size=lens.x;
  float warm=smoothstep(.765,.918,lens.y);
  float rim=pow(1.-nv,1.56);
  float stroke=sin(n.y*32.+n.x*13.+1.2*cos(n.z*17.-clock)+phase);
  float gold=rim*.63+warm*.112;
  float detail=.17;
  if(size>.082){
    vec4 pattern=texture2D(waves,n.xz*.42+n.y*vec2(.11,.17)+clock*.04);
    n=normalize(n+.06*vec3(pattern.r-.5,pattern.g-.5,pattern.a-.5));
    detail=pattern.b;
    gold+=pow(detail,3.)*.35*smoothstep(.45,.96,stroke);
  }
  vec3 color=glass(n,v,.997,.12+size*.36,detail*.74,gold);
  // Interference at the far meniscus and bright twin internal images.
  float arc=exp(-310.*(nv-.38)*(nv-.38));
  float caustic=pow(max(0.,dot(n,normalize(-v*.48+vec3(.21,-1.,.1)))),9.);
  vec3 lightColor=mix(vec3(.08,1.32,1.78),vec3(2.54,1.16,.16),warm);
  color+=lightColor*(.14*arc+.43*caustic+.16*rim);
  color+=lightColor*night*(.068+detail*.34);
  if(lens.z<.5){
    color*=.67+.25*rim;
    float swirl=n.y*15.+3.*sin(n.x*4.-clock*.82)+n.z*6.+1.75*detail;
    float ribbon=pow(.5+.5*sin(swirl),9.);
    color+=mix(vec3(.01,.65,1.5),vec3(2.5,.87,.06),smoothstep(-.32,.75,n.y))*
           ribbon*(.18+detail)*(.47+.51*night);
  }
  float veil=smoothstep(.21,.69,dist);
  if(veil<.03)discard;
  gl_FragColor=vec4(mist(color,dist),veil*(.86+.14*rim));
  #include <colorspace_fragment>
}`;function Ba(e,n){const t=n?new mt(1,e?7:9,e?5:7):new mt(1,e?16:30,e?11:20);let o=89011;const a=()=>((o=Math.imul(o,1664525)+1013904223|0)>>>0)/4294967296,s=new Qn;s.setIndex(t.index),s.setAttribute("position",t.getAttribute("position"));const i=[],r=[];function c(l,f){for(let h=0;h<f;h++)i.push(a(),a(),a(),a()),r.push(l)}return n?(c(2,e?112:264),c(3,e?46:109),c(4,e?74:202)):(c(0,1),c(1,e?14:26)),s.setAttribute("seeds",new Co(new Float32Array(i),4)),s.setAttribute("kind",new Co(new Float32Array(r),1)),s.instanceCount=r.length,s}const T0=qs+`
varying vec3 spark;
uniform float day;
void main(){
  float a=position.x*turn;
  float t=fract(position.z+clock*(.091+.16*position.y));
  float arm=floor(position.x*3.);
  float oscillation=sin(clock*5.4+41.*position.z+19.*position.y);
  float glint=pow(max(0.,oscillation),14.);
  float weight=position.y;
  vec3 p;
  if(weight>.23){
    float along=.13+.87*t;
    p=river(arm,along);
    float swirl=clock*.84+a+position.z*130.;
    float r=(.23+.99*weight*weight)*(.48+t*.74);
    p.xz+=r*radial(swirl);
    p.y+=rise*(.42*sin(t*12.+a)+.38*t*position.z);
  }else{
    p=river(arm,1.);
    float spread=atan(p.z,p.x)+t*1.37;
    float r=length(p.xz)+.88*sin(t*2.8+a);
    p.xz=r*radial(spread);
    p.y=mix(p.y,level+dot(p.xz,tilt),t*t)+rise*t*(1.-t)*2.;
  }
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  float size=(1.1+1.2*position.y+glint*7.7)*projectionMatrix[1][1];
  gl_PointSize=clamp(size*5.3/max(1.,-eye.z),1.,21.);
  spark=mix(vec3(.19,1.76,2.4),vec3(2.65,1.42,.29),smoothstep(.45,.71,position.y));
  spark*=(.39+1.53*glint)*(.7+.29*day)*smoothstep(.0,.14,t)*(1.-smoothstep(.81,1.,t));
  spark*=smoothstep(.54,1.24,-eye.z)*(1.-smoothstep(13.,38.,-eye.z))*smoothstep(.12,.71,rise);
}`,C0=`
varying vec3 spark;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r2=dot(p,p);
  float lens=exp(-r2*9.3)+.21*exp(-r2*3.9);
  lens+=.22*exp(-1.53*r2-26.*abs(p.x*p.y))*(1.-smoothstep(.2,1.,r2));
  gl_FragColor=vec4(spark*lens,1.);
  #include <colorspace_fragment>
}`;function q0(e){const n=[];for(let o=0;o<(e?410:1120);o++)n.push(o*.61803399%1,o*.2681589%1,o*.3796186%1);const t=new be;return t.setAttribute("position",new ae(n,3)),t}function L0(e,n,t,o){const a=new Er(t?80:160,{generateMipmaps:!1}),s=new Fr(.1,1500,a);s.coordinateSystem=n.coordinateSystem,s.updateCoordinateSystem();let i=null,r=0,c=0,l=0;function f(h,v,p){if(i!==h&&(r=0,i=h,l=0,c=v),!h||!e.children.some(y=>y.isDirectionalLight&&y.castShadow&&y.shadow.map))return 0;if(v>=c){const y=n.getRenderTarget(),d=n.shadowMap.autoUpdate;s.position.set(h.x,h.y+3.76,h.z),s.updateMatrixWorld(),o.visible=!1,n.shadowMap.autoUpdate=!1;try{n.setRenderTarget(a,r%6),n.render(e,s.children[r%6])}finally{n.setRenderTarget(y),n.shadowMap.autoUpdate=d,o.visible=!0}r++,c=v+(r<6?0:t?.12:.056)}return r>=6&&(l=Math.min(1,l+p*4)),l}return{valley:{value:a.texture},tick:f}}function R0(e,n,t,o){const a=new Bt;a.name="Великий прилив",e.add(a);const s=L0(e,t,o,a),i=li(o),r=Ba(o,!1),c=Ba(o,!0),l=q0(o);for(const p of[i,r,c,l])p.boundingSphere=new Pa(new J(0,3.9,0),6.4);const f=o?i:li(!0),h=Ba(!0,!1);h.instanceCount=1,f.boundingSphere=h.boundingSphere=i.boundingSphere;const v=n.map((p,y)=>{const{u:d}=p,x=new Bt;x.position.set(p.x,p.y,p.z),a.add(x);const m={valley:s.valley,probeMix:{value:0},flow:d.flow,rise:d.rise,displacer:{value:new lo},response:d.response,impact:d.impact,clock:d.clock,level:d.level,tilt:d.tilt,span:{value:p.r/4.8},waves:d.waves,day:d.day,night:d.night,haze:d.haze,fogDensity:d.fogDensity,sunlight:d.sunlight,beamColor:d.beamColor,reflectedDir:d.reflectedDir,reflectedPower:d.reflectedPower};function u(z,M,k,g){const A=new Re({uniforms:m,vertexShader:M,fragmentShader:k,transparent:!0,depthWrite:!0,side:ji}),S=new le(z,A);return S.renderOrder=g,x.add(S),S}const w=u(i,A0,P0,1),P=u(r,ci,fi,2),C=u(c,ci,fi,3),b=new Mn(l,new Re({uniforms:m,vertexShader:T0,fragmentShader:C0,transparent:!0,blending:Ct,depthWrite:!1}));return b.renderOrder=4,x.add(b),{b:p,group:x,index:y,uniforms:m,jet:w,lenses:P,mist:C,sparks:b}});return function(y,d){const x=ie.clamp(y.surge??0,0,1),m=Math.max(x,.07*ie.smoothstep(y.ease,.8,1));let u=null,w=o?25:37;for(const C of v){const{b,group:z,index:M,uniforms:k,jet:g,lenses:A,mist:S}=C,{u:T}=b,q=y.camera.position.distanceTo(z.position);T.flow.value=j0(y.time,M),T.rise.value=m,m>0&&T.streamStart.value.forEach((D,F)=>{const V=F*2*Math.PI/3,R=y.time,U=T.flow.value+V+.33*Math.sin(.39*R+V),j=k.span.value*(1.8+.18*Math.sin(1.24*R+V)+.14*Math.cos(V+R*.51));D.set(j*Math.cos(U),j*Math.sin(U))}),T.response.value=0;for(const D of T.ripples.value){const F=y.time-D.z;if(F<0||F>2.5)continue;const V=D.x-b.x,R=D.y-b.z;if(V*V+R*R>(b.r+1.5)**2)continue;const U=Math.min(1,D.w*.117)*Math.exp(-F*1.33)*ie.smoothstep(F,0,.083);U<=T.response.value||(T.impact.value.set(V,F,R),T.response.value=U)}if(k.probeMix.value=0,z.visible=(m>.004||T.response.value>.024)&&q<(o?89:148),!z.visible)continue;const _=k.displacer.value,I=y.camera.position;_.set(I.x-b.x,I.y-b.y,I.z-b.z,-.93);const $=y.walker?.probes;if($)for(let D=$.length-1;D>=0;D--){const F=$[D],V=F.mesh.position;if(!(F.wet||F.velocity.lengthSq()<.4||V.y<b.y-.45||V.y>b.y+8.42)&&!((V.x-b.x)**2+(V.z-b.z)**2>17)){_.set(V.x-b.x,V.y-b.y,V.z-b.z,1.31);break}}const L=q>(o?27:44);g.geometry=L?f:i,A.geometry=L?h:r,g.visible=m>.004,A.visible=m>.26,S.visible=q<(o?34:62),C.sparks.visible=m>.12&&q<39,m>.11&&q<w&&(w=q,u=C)}const P=s.tick(u?.b??null,y.time,d);u&&(u.uniforms.probeMix.value=P)}}function j0(e,n){return e*.32+n*1.69+.13*Math.sin(e*.82)}const et=Math.PI*2;function Ls(e){return()=>((e=Math.imul(e,1664525)+1013904223|0)>>>0)/4294967296}function dr(e,n,t){const o=new po(e,n,n);return o.magFilter=qt,o.minFilter=to,o.generateMipmaps=o.needsUpdate=!0,t&&(o.wrapS=o.wrapT=mo),o}function $0(){const n=Ls(5197),t=new Uint8ClampedArray(256*256*4),o=Array.from({length:64},()=>[.14+.72*n(),.14+.72*n()]),a=new Float32Array(256*256);for(let i=0;i<24;i++){const r=n()*et,c=4+i*.93,l=n()*et,f=Math.round(Math.cos(r)*c)*et/256,h=Math.round(Math.sin(r)*c)*et/256;for(let v=0;v<256;v++)for(let p=0;p<256;p++)a[p+256*v]+=Math.sin(f*p+h*v+l)/Math.sqrt(c)}const s=(i,r)=>a[(i&255)+256*(r&255)];for(let i=0;i<256;i++)for(let r=0;r<256;r++){const c=4*(i*256+r),l=r/32+.054*s(r,i),f=i/32+.054*s(i,r);let h=9,v=9;for(let y=Math.floor(f)-1;y<=Math.floor(f)+1;y++)for(let d=Math.floor(l)-1;d<=Math.floor(l)+1;d++){const x=o[(d&7)+(y&7)*8],m=(l-d-x[0])**2+(f-y-x[1])**2;m<h?(v=h,h=m):m<v&&(v=m)}const p=Math.sqrt(v)-Math.sqrt(h);t[c]=128+93*(s(r+1,i)-s(r-1,i)),t[c+1]=128+93*(s(r,i+1)-s(r,i-1)),t[c+2]=193*Math.exp(-p*p*137)+68*Math.exp(-p*p*12),t[c+3]=127+49*s(r,i)+41*(n()-.5)}return dr(new Uint8Array(t.buffer),256,!0)}const ur=`
uniform float clock, wind, rise;
uniform vec2 streamStart[3];
uniform vec4 ripples[6];
float waveHeight(vec2 pos,out vec2 gradient,out float splash){
  // Evaluate the actual wave derivatives here. Screen derivatives of the
  // displaced triangles give discontinuous, faceted reflections at eye level.
  vec3 phase=vec3(dot(pos,vec2(3.4,1.6))-clock*3.18,
                  dot(pos,vec2(-1.7,5.1))+clock*3.84,
                  dot(pos,vec2(7.8,-3.8))-clock*4.87);
  vec3 amplitude=vec3(.009,.004,.0028)*(.8+.088*wind);
  float w=dot(amplitude,sin(phase));
  vec3 g=amplitude*cos(phase);
  gradient=vec2(dot(g,vec3(3.4,-1.7,7.8)),dot(g,vec3(1.6,5.1,-3.8)));
  splash=0.;
  for(int i=0;i<6;i++){
    float t=clock-ripples[i].z;
    if(t<0.||t>5.)continue;
    vec2 dir=pos-ripples[i].xy;
    float d=length(dir)-t*1.8;
    float ring=.009*ripples[i].w*exp(-6.*d*d-1.2*t);
    w+=ring*sin(d*14.);
    gradient+=dir/max(.03,length(dir))*ring*(14.*cos(d*14.)-12.*d*sin(d*14.));
    splash+=ring*27.;
  }
  if(rise>.0){
    vec2 local=pos-modelMatrix[3].xz;
    for(int i=0;i<3;i++){
      vec2 q=local-streamStart[i];
      float r=length(q);
      float a=17.*r-7.*clock;
      float scale=rise*exp(-1.12*r*r);
      float offset=scale*(.037*sin(a)+.071);
      w+=offset;
      gradient+=q/max(.043,r)*(scale*.629*cos(a)-2.24*r*offset);
      splash+=scale*(.45+.34*cos(a));
    }
  }
  return w;
}`,di=[5797241,5539979,4932942,11628624,9667956,13289642,7955297,3821403].map(e=>new oe(e)),hr=new Ci(1,1);hr.computeVertexNormals();function D0(e,n,t,o,a,s){const i=Ls(12911+a*413),r=s?192:384,c=(t.r+1.6)*2,l=c/r,f=new Uint8ClampedArray(r*r*4),h=new Float32Array(r*r);for(let m=0;m<r;m++)for(let u=0;u<r;u++){const w=(u+.5)*l-c/2,P=(m+.5)*l-c/2,C=n.height(t.x+w,t.z+P)-t.y,b=u+r*m,z=b*4,M=1+.13*Math.sin(w*16+Math.sin(P*6)*.8+P*11)+.24*(i()-.5),k=.5+.25*(Math.sin(2.2*w-1.8*P)+Math.sin(3.7*P+w));f[z]=(122-59*k)*M,f[z+1]=(98-24*k)*M,f[z+2]=(63-15*k)*M,f[z+3]=(2+C)*51,h[b]=C}const v=[];function p(m,u,w){const P=m+t.x,C=u+t.z;if(n.path(P,C)<1.18||Math.hypot(P-2.6,C-1)<1.65)return;const b=n.height(P,C)-t.y,z=(.35+.52*i())*w,M=di[Math.floor(i()*di.length)].clone().multiplyScalar(.71+i()*.54),k=i()*et,g=Math.sin(k),A=Math.cos(k),S=w*(.53+.43*i());b>-1.4&&w>(s?.067:.034)&&v.push({x:m,y:b,z:u,r:w,height:z,w:S,a:k,col:M});const T=m/l+r/2-.5,q=u/l+r/2-.5,_=w*1.23/l;for(let I=Math.max(0,Math.ceil(q-_));I<=q+_&&I<r;I++)for(let $=Math.max(0,Math.ceil(T-_));$<=T+_&&$<r;$++){const L=($-T)*l,D=(I-q)*l,F=(A*L-g*D)/w,V=(g*L+A*D)/S,R=F*F+V*V,U=I*r+$,j=U*4;if(R>1){R<1.44&&h[U]<b+z*.6&&(f[j]*=.64,f[j+1]*=.64,f[j+2]*=.64);continue}const E=Math.sqrt(1-R),B=b+z*E;if(B<h[U])continue;h[U]=B;const G=255*(.34+.57*E-.21*L/w-.14*D/w);f[j]=G*M.r,f[j+1]=G*M.g,f[j+2]=G*M.b,f[j+3]=(2+B)*51}}for(let m=0;m<(s?22:35);m++){const u=i()*et,w=t.r+i()*1.65-1.13,P=.1+i()**2*.31,C=Math.sin(u)*w,b=Math.cos(u)*w;p(C,b,P);for(let z=0;z<13;z++){const M=i()*et,k=P*(1+i()*2.8);p(C+Math.sin(M)*k,b+Math.cos(M)*k,P*(.12+.54*i()**2))}}for(let m=0;m<(s?7:10);m++){const u=m*2.4+i()*.31,w=t.r+i()*.81-.51;for(let P=0;P<8;P++){const C=u+.35*i(),b=w-.48*i();p(Math.sin(C)*b,Math.cos(C)*b,.13+i()**1.6*.36)}}for(let m=0;m<(s?370:970);m++){const u=i()*et,w=(t.r+1.25)*Math.sqrt(i());p(Math.sin(u)*w,Math.cos(u)*w,.018+i()**3*.089)}const y=new Ot;y.onBeforeCompile=m=>{m.uniforms.waterTilt=o.tilt,m.uniforms.grainMap=o.waves,m.uniforms.waterLevel=o.level,m.uniforms.pulse=o.rise,m.uniforms.clock=o.clock,m.uniforms.night=o.night,m.uniforms.sunlight=o.sunlight,m.uniforms.star=o.beamColor,m.vertexShader=`varying vec3 localPoint;
`+m.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
localPoint=(instanceMatrix*vec4(transformed,1.)).xyz;`),m.fragmentShader=`uniform vec3 sunlight,star; uniform float pulse,clock,night; varying vec3 localPoint; uniform vec2 waterTilt; uniform float waterLevel; uniform sampler2D grainMap;
`+m.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float height=localPoint.y-waterLevel-dot(localPoint.xz,waterTilt);
      vec2 uvRock=localPoint.xz+localPoint.y*vec2(.094,-.38);
      float grit=texture2D(grainMap,uvRock*2.17).a-.5;
      float patina=texture2D(grainMap,uvRock*.38).a-.5;
      diffuseColor.rgb*=(.54+.46*smoothstep(.0,.22,height))*(1.+.56*grit+.6*patina);`).replace("#include <opaque_fragment>",`
      float wetFilm=1.-smoothstep(.04,.47,height+.11*patina);
      vec3 v=normalize(vViewPosition);
      vec3 lightRay=mat3(viewMatrix)*sunlight;
      vec3 spec=reflect(-v,normal);
      float shine=pow(max(.0,dot(spec,lightRay)),59.);
      vec3 toward=normalize(mat3(viewMatrix)*(vec3(.0,waterLevel+2.78,.0)-localPoint));
      float wave=texture2D(grainMap,uvRock*.42-vec2(.043,.061)*clock).b;
      float scatter=max(0.,dot(toward,normal));
      outgoingLight+=wetFilm*(star*shine*.64+vec3(.002,.018,.021)*(1.-night));
      outgoingLight+=vec3(.005,.33,.45)*pulse*(.24+.76*wetFilm)*scatter*(.54+1.37*wave);
      outgoingLight+=vec3(.008,.49,.71)*pow(max(.0,dot(spec,toward)),7.)*wetFilm*(pulse+.194*night);
      #include <opaque_fragment>`)};const d=new Gt(hr,y,v.length);d.position.set(t.x,t.y,t.z),d.receiveShadow=!0,d.castShadow=!s;const x=new vs;return v.forEach(({x:m,y:u,z:w,r:P,height:C,w:b,a:z,col:M},k)=>{x.position.set(m,u,w),x.rotation.y=z,x.scale.set(P,C,b),x.updateMatrix(),d.setMatrixAt(k,x.matrix),d.setColorAt(k,M)}),e.add(d),V0(e,n,t,o,a,s),dr(new Uint8Array(f.buffer),r,!1)}function V0(e,n,t,o,a,s){const i=Ls(6551+331*a),r=[],c=[],l=[],f=[],h=(M,k,g,A,S,T=0)=>(c.push(A.r,A.g,A.b),l.push(S,T),r.push(M,k,g)/3-1),v=new oe([16732050,16740155,11495167,16732307][a]),p=new oe(16771530),y=new oe(16759844),d=new oe(1070170),x=new oe(4957289),m=new oe(12181367);function u(M,k,g,A,S,T,q,_,I,$,L,D){const F=s?4:7,V=Math.sin(A),R=Math.cos(A);for(let U=0;U<=F;U++){const j=U/F,E=Math.sin(Math.PI*j),B=T*(.027+E**.79),G=I.clone().lerp($,j),O=M+V*S*j,N=g+R*S*j,X=k+q*j+_*E;for(let K=-1;K<=1;K++){const Z=h(O+R*K*B,X+(K===0?-.21*B:0),N-V*K*B,G.clone().multiplyScalar(K?1:.72),L,D*(.28+.72*j));U&&K>-1&&f.push(Z-4,Z-1,Z-3,Z-3,Z-1,Z)}}}function w(M,k,g){const A=s?18:32,S=i()*et,T=h(M,.017,k,d,1);for(let q=0;q<=A;q++){const _=S+.1+q*(et-.2)/A,I=Math.cos(_),$=Math.sin(_),L=g*(1+.051*Math.sin(5*_)+.029*Math.sin(11*_)),D=.026+.018*Math.sin(3*_)*(g/.25),F=x.clone().lerp(m,q%3===0?.43:.04),V=h(M+I*L*.86,D,k+$*L*.86,F,1);h(M+I*L,D+.009,k+$*L,x,1),h(M+I*L*1.012,D+.018,k+$*L*1.012,m,1,.24),q&&f.push(T,V,V-3,V-3,V,V+1,V+1,V-2,V-3,V-2,V+1,V+2,V+2,V-1,V-2)}}function P(M,k,g){w(M,k,.195*g);for(let A=0;A<3;A++){const S=(s?9:13)-A*3;for(let T=0;T<S;T++){const q=et*T/S+A*.91;u(M,.03,k,q,(.17-.053*A)*g,.042*g,(.063+.051*A)*g,-.023*g,A===2?y:v,A===2?p:p.clone().lerp(v,.28),1,A===2?1.45:.65)}}}for(let M=0;M<3;M++){const k=.76+a*1.4+et*M/3+i()*.3,g=t.r*(.52+.09*i()),A=g*Math.sin(k),S=g*Math.cos(k);P(A,S,.81+i()*.45);for(let T=0;T<(s?3:6);T++){const q=k+et*T/6,_=.41+.28*i();w(A+Math.sin(q)*_,S+Math.cos(q)*_,.108+.143*i())}}for(let M=0;M<(s?8:14);M++){const k=et*M/(s?8:14)+.39*i(),g=t.r+.69*i()-.34,A=g*Math.sin(k),S=g*Math.cos(k);if(n.path(t.x+A,t.z+S)<1.41)continue;const T=.25+.51*i();for(let q=0;q<(s?8:17);q++){const _=i()*et,I=A+.46*(i()-.5),$=S+.46*(i()-.5),L=n.height(t.x+I,t.z+$)-t.y-.047,D=(.68+.5*i())*T;u(I,L,$,_,D*(.19+.47*i()),.046*D,D,.23*D,d,q%3?x:m,0,0),q%5===0&&(u(I,L,$,_,D*.21,.009,D*1.22,.018,d,x,0,0),u(I+Math.sin(_)*D*.21,L+D*1.22,$+Math.cos(_)*D*.21,_,.024,.018,.081,.01,v,y,0,1.15))}}const C=new be;C.setAttribute("position",new ae(r,3)),C.setAttribute("color",new ae(c,3)),C.setAttribute("motion",new ae(l,2)),C.setIndex(f),C.computeVertexNormals(),C.computeBoundingSphere(),C.boundingSphere.radius+=1.5;const b=new Ot({vertexColors:!0,side:Se});b.onBeforeCompile=M=>{Object.assign(M.uniforms,{waterTilt:o.tilt,waterLevel:o.level,clock:o.clock,wind:o.wind,ripples:o.ripples,night:o.night,streamStart:o.streamStart,rise:o.rise}),M.vertexShader=`attribute vec2 motion;
      uniform vec2 waterTilt;
      uniform float waterLevel,night;
      ${ur}
      varying float petalLight;
      `+M.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
      vec2 p=position.xz+modelMatrix[3].xz;
      if(motion.x>.5){
        vec2 gradient;
        float splash;
        transformed.y+=waterLevel+dot(waterTilt,position.xz)+waveHeight(p,gradient,splash);
      }
      petalLight=motion.y*(.16+night*(.8+.17*cos(clock*1.41+p.y))+rise*(.78+.57*sin(4.*clock+2.*p.y))); `),M.fragmentShader=`varying float petalLight;
`+M.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
totalEmissiveRadiance+=diffuseColor.rgb*petalLight;`)};const z=new le(C,b);z.position.set(t.x,t.y,t.z),z.receiveShadow=!0,s||(z.castShadow=!0,z.customDepthMaterial=new xs({depthPacking:bs,side:Se}),z.customDepthMaterial.onBeforeCompile=b.onBeforeCompile),e.add(z)}function _0(e,n,t=45){const o=[];let a=0;for(let c=0;c<t;c++)for(let l=0;l<t;l++){const f=(2*(c+.5)/t-1)*(e.r+1.6),h=(2*(l+.5)/t-1)*(e.r+1.6);if(Math.hypot(f,h)>e.r+1.6)continue;const v=n(e.x+f,e.z+h)-e.y;o.push(f*Ke.x+h*Ke.z,v),a+=Math.max(0,-v)}let s=100,i=0;const r={...e,slope:0,offset:0,volume:a,level(c,l){return e.y+r.offset+r.slope*((c-e.x)*Ke.x+(l-e.z)*Ke.z)},integral(c,l){let f=0;for(let h=0;h<o.length;h+=2)f+=Math.max(0,l+c*o[h]-o[h+1]);return f},update(c,l,f){c=fe(c,-.22,.22),s===100&&(r.slope=c);const h=1.84/e.r,v=l*h*Math.tanh(h*1.2);if(i+=((c-r.slope)*v-i*.8*Math.sqrt(v))*f,r.slope=fe(r.slope+f*i,-.225,.225),Math.abs(s-r.slope)<5e-5)return;s=r.slope;let p=-3,y=1;for(let d=0;d<17;d++){const x=(p+y)*.5;r.integral(s,x)>a?y=x:p=x}r.offset=(p+y)*.5}};return r}const I0=`
#include <common>
#ifndef ECONOMY
#include <shadowmap_pars_vertex>
#endif
attribute float bed;
uniform vec2 tilt;
uniform float level;
${ur}
uniform mat4 reflection;
varying vec4 proj;
varying vec3 world;
varying vec2 gradient;
varying float depth;
varying float splash;
void main(){
  vec3 p=position;
  float h=level+dot(p.xz,tilt);
  vec2 pos=p.xz+modelMatrix[3].xz;
  float w=waveHeight(pos,gradient,splash);
  p.y=h+w;
  world=(modelMatrix*vec4(p,1.)).xyz;
  depth=world.y-bed;
  #ifndef ECONOMY
  vec4 worldPosition=vec4(world,1.);
  vec3 transformedNormal=mat3(viewMatrix)*normalize(vec3(-tilt.x,1.,-tilt.y));
  #include <shadowmap_vertex>
  #endif
  proj=reflection*vec4(world,1.);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`,E0=`
#include <common>
#ifndef ECONOMY
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow;
#include <shadowmask_pars_fragment>
#else
float getShadowMask(){return 1.;}
#endif
varying vec4 proj;
varying vec3 world;
varying vec2 gradient;
varying float depth;
varying float splash;
uniform sampler2D mirror, floorMap, waves;
uniform vec3 sunlight, haze, beamColor, reflectedDir, lake;
uniform float reflectedPower, invWidth, night, fogDensity;
uniform float rise, response, flow;
uniform vec3 impact;
uniform vec2 streamStart[3];
uniform vec2 tilt;
uniform float clock, wind, reflected, day, rain;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
vec4 floorAt(vec2 p){ return texture2D(floorMap,.5+p*invWidth); }
// Small schooling swimmers. Test the refracted ray against each body in its
// own frame, and intersect the fins at their actual depth below the surface.
// Both eyes and all pixels share the same poses computed on the simulation step.
uniform vec4 swimmer[SCHOOL], swimming[SCHOOL];
vec3 shoal(vec3 water,vec3 origin,vec3 ray,float limit,float caustic){
  for(int i=0;i<SCHOOL;i++){
    vec4 fish=swimmer[i];
    vec3 q=origin-fish.xyz;
    float along=-dot(q,ray);
    vec3 closest=q+along*ray;
    if(along<0.||along>limit||dot(closest,closest)>3.8*fish.w*fish.w)continue;
    vec4 f=swimming[i];
    mat2 turn=mat2(f.x,-f.y,f.y,f.x);
    q.xz=turn*q.xz;
    q/=fish.w;
    vec3 d=ray;
    d.xz=turn*ray.xz;
    vec2 fin=q.xz-d.xz*(q.y/d.y);
    // Long forked tail bends with the last third of the spine.
    float tail=-fin.x-.69;
    float sideways=abs(fin.y-tail*f.z*.45);
    float wing=abs(fin.y);
    bool caudal=tail>0.&&sideways<.059+tail*.41&&tail<.65+sideways*.95;
    bool pectoral=wing>.13&&wing<.54&&abs(fin.x+.84*wing-.32)<(.56-wing)*.41;
    vec3 tint=mix(vec3(1.,.17,.015),vec3(1.,.66,.038),f.w);
    vec3 albedo=tint;
    float opacity=(caudal||pectoral)?.76:0.;
    vec3 scale=vec3(1.,2.56,4.);
    vec3 a=q*scale, b=d*scale;
    float B=dot(a,b), A=dot(b,b);
    float det=B*B-A*(dot(a,a)-1.);
    if(det>0.){
      vec3 hit=q+d*((-B-sqrt(det))/A);
      vec3 normal=normalize(hit*scale*scale);
      float stripe=.5+.5*sin(11.*hit.x+2.1*cos(hit.z*11.)+float(i)*1.9);
      float shine=pow(max(dot(normal,-d),0.),6.);
      albedo=mix(tint,vec3(1.,.89,.58),smoothstep(.73,.94,stripe)*.87);
      albedo*=.44+.72*normal.y+.62*shine;
      float eye=distance(vec2(hit.x,abs(hit.z)),vec2(.68,.16));
      if(eye<.083)albedo*=eye<.061?.055:1.45;
      opacity=1.;
    }
    if(opacity>0.){
      vec3 lit=albedo*(.38+1.08*day+caustic*.34)+tint*night*.54;
      vec3 absorb=exp(-vec3(1.32,.67,.53)*along);
      water=mix(water,lit,absorb*opacity);
      limit=along;
    }
  }
  return water;
}
void main(){
  if(depth < -.055)discard;
  vec2 p=world.xz, local=p-lake.xz;
  float t=clock;
  vec3 eye=cameraPosition-world;
  float dist=length(eye);
  vec3 v=eye/dist;
  float chop=.093+.01*wind;
  vec4 cap=texture2D(waves,p*vec2(.384,.58)-t*vec2(.117,.069));
  vec4 crossSea=texture2D(waves,p.yx*vec2(.81,.39)+t*vec2(-.17,.093));
  vec2 dr=(cap.xy-.5+(crossSea.yx-.5)*.68)*chop;
#ifndef ECONOMY
  dr+=(texture2D(waves,p*1.63-t*vec2(.26,.124)).xy-.5)*chop*.28;
#endif
  // Expanding rings from individual drops.
  if(rain>.01){
    vec2 cell=p*3.5;
    float age=fract(t*1.65+hash(floor(cell))*8.);
    vec2 fromDrop=fract(cell)-.5;
    float wave=length(fromDrop)-age*.45;
    dr+=rain*.11*normalize(fromDrop+vec2(.0001))*sin(wave*52.)*exp(-wave*wave*190.)*(1.-age);
  }
  vec2 slope=tilt+gradient+dr;
  vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
  float NoV=clamp(dot(v,n),0.,1.);
  vec3 sky=mix(haze,vec3(.12,.37,.67)*(.06+.94*day),.56);
  if(reflected>.5){
    vec2 uv=proj.xy/proj.w*.5+.5;
    vec2 shift=(viewMatrix*vec4(slope.x-tilt.x,0.,slope.y-tilt.y,0.)).xy;
    shift+=vec2(0.,dot(slope-tilt,v.xz)*1.34);
    uv+=shift*vec2(.20,-.23);
    sky=texture2D(mirror,clamp(uv,.002,.998)).rgb;
  }

  // Trace the refracted ray into the surveyed bed. Local relief is less
  // smooth than the parabolic bowl, so relax the final height iterations.
  vec3 ray=refract(-v,n,.7502);
  vec2 tangent=ray.xz/max(.18,-ray.y);
  float h=world.y-lake.y;
  float column=max(depth,0.);
  vec4 bed=floorAt(local+column*tangent);
  column=max(0.,h+2.-bed.a*5.);
  bed=floorAt(local+column*tangent);
#ifndef ECONOMY
  for(int i=0;i<3;i++){
    column=mix(column,max(0.,h+2.-bed.a*5.),.62);
    bed=floorAt(local+column*tangent);
  }
#endif
  vec2 point=p+column*tangent;
  float optical=column/max(.18,-ray.y);
  vec2 lightUV=(point+sunlight.xz*column*.57)*.37;
  vec4 a=texture2D(waves,lightUV+t*vec2(-.045,.032)+(cap.rg-.5)*.037);
  vec4 b=texture2D(waves,lightUV.yx*1.24+t*vec2(.054,.016)+(crossSea.rg-.5)*.028);
  float caustic=pow(max(0.,a.b*.95+b.b*.83),2.25)*.87;
  float visibility=getShadowMask();
  vec3 sunlit=beamColor*(.14+.86*visibility)*(.24+.76*max(0.,sunlight.y));
  vec3 bottom=bed.rgb*(vec3(.019,.036,.078)+vec3(.34,.53,.58)*day
    +sunlit*(.82+caustic*2.8)+vec3(.78,.59,.45)*reflectedPower);
  // Red light attenuates fastest. Near the waterline the warm silt and
  // pebbles are visible through just a few centimetres of clear water.
  vec3 transmit=exp(-vec3(2.27,.83,.58)*optical);
  vec3 lagoon=mix(vec3(.013,.35,.33),vec3(.002,.07,.165),smoothstep(0.,2.15,optical));
  lagoon*=vec3(.036,.065,.12)+day*vec3(.84,.94,1.05)+sunlit*.29;
  vec3 col=mix(lagoon,bottom,transmit);
  if(dist<24.&&depth>.092)col=shoal(col,world-lake,ray,optical,caustic);
  float fresnel=.059+.94*pow(1.-NoV,4.);
  float reflection=.18+.09*smoothstep(.3,1.4,optical);
  col=mix(col,sky,mix(fresnel,1.,reflection)*smoothstep(.002,.135,depth));

  // Direct solar glitter and the much broader image of the gas giant.
  vec3 rayOut=reflect(-v,n);
  float spec=max(0.,dot(rayOut,sunlight));
  float glint=pow(spec,1420.)*8.2+pow(spec,135.)*.43+pow(spec,28.)*.087;
  col+=beamColor*glint*visibility;
  col+=vec3(1.,.67,.42)*reflectedPower*pow(max(0.,dot(rayOut,reflectedDir)),24.)*.7;

  float lace=cap.a*.54+crossSea.a*.46;
  float fringe=texture2D(waves,p*.094+t*vec2(-.012,.023)).a;
  float wash=depth-.028*sin(t*2.4+dot(p,vec2(2.8,-1.3)))-.09*(lace-.5);
  float foam=(1.-smoothstep(.015,.125,wash))*smoothstep(.16,.76,lace);
  foam+=smoothstep(.55,.8,lace)*(1.-smoothstep(.03,.36,wash))*.74;
  foam*=.29+.78*smoothstep(.26,.72,fringe);
  foam+=min(1.,splash)*smoothstep(.51,.85,lace)*.53;
  col=mix(col,vec3(.83,.94,.91)*(.025+.75*day+.27*sunlit),clamp(foam*.86,0.,.94));

  // Luminous plankton responds to shoreline shear, rain and the wake of
  // the swimmer. The night cycle is independent of the planet's fill light.
  float energy=exp(-2.9*max(depth,0.))*(.33+.82*cap.b)+splash+.24*rain;
  float sparks=smoothstep(.75,.98,cap.a)*.8+smoothstep(.69,.95,crossSea.a)*.7;
  vec3 glow=mix(vec3(.006,.41,1.),vec3(.016,1.,.78),a.a);
  col+=glow*night*(energy*(.15+sparks*4.2)+.41*foam+.074*caustic);
  // A three-armed luminous vortex marks the jet roots on the sloping water.
  if(rise>.0){
    float d=length(local);
    float pangle=atan(local.y,local.x)-flow;
    float interference=sin(d*12.-clock*4.7+sin(pangle*2.+t));
    float angle=pangle*3.+d*3.7-6.6+.21*interference;
    float churn=0.;
    for(int i=0;i<3;i++){
      float offset=length(local-streamStart[i]);
      float crest=pow(.5+.5*sin(offset*22.-clock*6.+cap.a*2.),4.);
      churn+=exp(-offset*offset*2.6)*(.23+crest);
    }
    float wave=.5+.5*cos(angle+.32*lace);
    float wake=exp(-.29*d*d);
    float filament=pow(wave,14.)+.54*pow(.5+.5*cos(2.*angle),28.);
    col+=rise*vec3(.021,1.32,1.78)*(wake*(.17+filament)+.19*caustic);
    col+=rise*churn*mix(vec3(.08,1.4,1.68),vec3(2.3,1.69,.58),smoothstep(.38,.91,crossSea.a));
    col+=rise*vec3(1.8,.72,.18)*pow(wave,68.)*wake;
    col+=rise*vec3(.07,1.07,1.65)*pow(.5+.5*interference,8.)*exp(-.56*d);
    float impactDistance=length(local-impact.xz)-impact.y*2.27;
    col+=response*vec3(2.3,1.14,.5)*exp(-impactDistance*impactDistance*17.);
    col+=rise*vec3(.04,.64,.92)*foam*(.52+cap.b);
  }
  col=mix(haze,col,exp(-dist*dist*fogDensity*fogDensity));
  gl_FragColor=vec4(col,smoothstep(.001,.225,depth+.065*(lace-.5)+.076*(fringe-.5)));
  #include <colorspace_fragment>
}`;function F0(e,n){const{swimmer:t,swimming:o}=e.u;for(let a=0;a<t.value.length;a++){const s=a<4?.32:-.39,i=s*n+.33*a+(a>=4?1.36:0)+e.x*.07,r=1.41*n+a*3.7,c=e.r*(a<4?.395:.257)+.19*Math.sin(r)+.065*(a%3),l=.19*1.41*Math.cos(r),f=c*Math.cos(i),h=c*Math.sin(i)*.83,v=l*Math.cos(i)-s*h/.83,p=(l*Math.sin(i)+s*f)*.83,y=Math.hypot(v,p),d=e.level(f+e.x,h+e.z)-e.y-.31-.082*Math.sin(a+.91*n);t.value[a].set(f,d,h,.124+.037*(a%3)),o.value[a].set(v/y,p/y,Math.sin(n*11+a*3.1),a%4/3)}}function U0(e,n,t,o){const a=!o&&t.extensions.has("EXT_color_buffer_float"),s=new Xo(o?384:960,o?256:640,{type:a?Hn:Ti}),i=new wn,r=new Je,c=Array.from({length:6},()=>new lo(0,0,-10,0)),l=new Bt;e.add(l);const f=$0(),h=o?4:7,v=n.pools.map((S,T)=>{const q=_0(S,n.height),_=new be,I=[],$=[],L=[],D=o?60:110,F=(S.r+1.6)*2/D;for(let U=0;U<=D;U++)for(let j=0;j<=D;j++){const E=(j-D/2)*F,B=(U-D/2)*F;I.push(E,0,B),$.push(n.height(E+S.x,B+S.z));let G=j+U*(D+1);j<D&&U<D&&Math.hypot(E,B)<S.r+1.5&&L.push(G,G+D+1,G+1,G+1,G+D+1,G+D+2)}_.setAttribute("position",new ae(I,3)),_.setAttribute("bed",new ae($,1)),_.setIndex(L);const V={reflection:{value:r},mirror:{value:s.texture},tilt:{value:new Ge},wind:{value:1},level:{value:0},clock:{value:0},reflected:{value:0},day:{value:1},rain:{value:0},beamColor:{value:new oe},reflectedDir:{value:new J},reflectedPower:{value:0},sunlight:{value:new J},haze:{value:new oe},ripples:{value:c}};V.lake={value:new J(S.x,S.y,S.z)},V.invWidth={value:.5/(S.r+1.6)},V.night={value:0},V.fogDensity={value:.006},V.waves={value:f},V.swimmer={value:Array.from({length:h},()=>new lo)},V.swimming={value:Array.from({length:h},()=>new lo)},V.streamStart={value:Array.from({length:3},()=>new Ge)},V.rise={value:0},V.flow={value:0},V.response={value:0},V.impact={value:new J},V.floorMap={value:D0(e,n,q,V,T,o)},o||Object.assign(V,Pi.clone(Ur.lights));const R=new le(_,new Re({defines:o?{ECONOMY:1,SCHOOL:h}:{SCHOOL:h},lights:!o,uniforms:V,vertexShader:I0,fragmentShader:E0,side:Se,transparent:!0,forceSinglePass:!0}));return R.receiveShadow=!o,R.position.set(S.x,S.y,S.z),R.renderOrder=-1,l.add(R),Object.assign(q,{mesh:R,u:V})}),p=R0(e,v,t,o),y=new J,d=new J,x=new J,m=new Ai,u=new J,w=new Ft;let P=0,C=null,b;function z(S,T){const q=S.camera;let _=o?25:43;b=null;for(const I of v){I.update(S.slope,S.weight,T);const{u:$}=I;$.tilt.value.set(Ke.x*I.slope,Ke.z*I.slope),$.level.value=I.offset,$.clock.value=S.time,$.wind.value=S.wind,$.day.value=S.skyLight,$.night.value=(1-S.day)**2*(1-.48*S.planetGlow),$.fogDensity.value=e.fog.density,$.beamColor.value.copy(S.starTint).multiplyScalar(S.direct*S.exposure*S.sunlight),$.reflectedDir.value.copy(S.reflectedDir),$.reflectedPower.value=S.planetLight*S.exposure*S.sunlight,$.rain.value=S.rain,$.sunlight.value.copy(S.sun),$.haze.value.copy(S.fogColor),$.reflected.value=0;const L=Math.hypot(q.position.x-I.x,q.position.z-I.z);L<34&&F0(I,S.time),L<_&&(_=L,b=I)}p(S,T)}function M(S,T=!1){if(!b)return;const q=b;q.u.reflected.value=0,d.copy(Ke).multiplyScalar(-q.slope),d.y=1,d.normalize(),y.set(q.x,q.y+q.offset,q.z),m.setFromNormalAndCoplanarPoint(d,y);const _=m.distanceToPoint(S.position);if(_<.03)return;q.u.reflected.value=1,P++;const I=u.distanceToSquared(S.position)<.033&&Math.abs(w.dot(S.quaternion))>.9993;if(!T&&P%(o?4:2)&&C===q&&I)return;u.copy(S.position),w.copy(S.quaternion),C=T?null:q,i.copy(S),i.layers.set(0),i.position.addScaledVector(d,-2*_),i.up.set(0,1,0).applyQuaternion(S.quaternion).reflect(d),i.lookAt(S.getWorldDirection(x).reflect(d).add(i.position)),i.updateMatrixWorld(),m.applyMatrix4(i.matrixWorldInverse);const $=new lo(...m.normal.toArray(),m.constant),L=i.projectionMatrix.elements;L[8]*=-1;const D=new lo((Math.sign($.x)+L[8])/L[0],(Math.sign($.y)+L[9])/L[5],-1,(1+L[10])/L[14]);$.multiplyScalar(2/$.dot(D)),L[2]=$.x,L[6]=$.y,L[10]=$.z+1,L[14]=$.w,r.multiplyMatrices(i.projectionMatrix,i.matrixWorldInverse);const F=t.shadowMap.autoUpdate,V=t.getRenderTarget();l.visible=!1;try{t.shadowMap.autoUpdate=P===1,t.setRenderTarget(s),t.render(e,i)}finally{t.setRenderTarget(V),t.shadowMap.autoUpdate=F,l.visible=!0}}function k(S,T){for(const q of v)if(Math.hypot(S-q.x,T-q.z)<q.r+1.45)return q.level(S,T);return-1/0}let g=0;function A(S,T,q,_=5){c[g++%c.length].set(S,T,q,_)}return{update:z,reflect:M,basins:v,levelAt:k,splash:A}}function B0(e){let n=27281;const t=new ms(Uint8Array.from({length:32**3*4},()=>(n=Math.imul(n,1664525)+1013904223>>>0)>>>24),32,32,32);t.minFilter=t.magFilter=qt,t.wrapS=t.wrapT=t.wrapR=mo,t.needsUpdate=!0;const o=new Re({uniforms:{t:{value:0},sway:{value:new Ge},heat:{value:1},air:{value:1},eddies:{value:t}},blending:Ct,depthWrite:!1,transparent:!0,side:ji,vertexShader:`
      varying vec3 pos,eye;
      uniform float air;
      uniform vec2 sway;
      void main(){
        pos=position;
        vec3 p=position;
        p.y*=air;
        p.xz+=p.y*sway;
        eye=cameraPosition-modelMatrix[3].xyz;
        eye.xz-=sway*eye.y;
        eye.y/=air;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,fragmentShader:`
      precision highp sampler3D;
      varying vec3 pos,eye;
      uniform sampler3D eddies;
      uniform float heat,t;
      const int n=${e?13:24};
      void main(){
        vec3 d=normalize(pos-eye);
        vec3 exitT=(vec3(0.,.5,0.)+sign(d)*vec3(.73,.5,.73)-pos)/(d+vec3(.000001));
        float ds=min(exitT.x,min(exitT.y,exitT.z))/float(n);
        vec3 p=pos+.5*ds*d;
        vec3 flame=vec3(0.);
        for(int i=0;i<n;i++){
          float h=p.y;
          vec3 q=(p-vec3(0.,t*.76,0.))*vec3(.12,.10,.12);
          vec3 curl=texture(eddies,q).rgb-.5;
          vec3 scint=texture(eddies,2.47*q+curl*.035+vec3(.12,t*.036,0.)).rgb-.5;
          vec2 offset=(curl.xz+scint.xz*.45)*(.26+.29*h);
          float core=length(p.xz+offset);
          float envelope=.337*(1.-h)+.264*curl.y+.18*scint.y;
          float temp=smoothstep(-.065,.14,envelope-core)*(1.-smoothstep(.55,1.,h))*smoothstep(.0,.14,h);
          float hot=smoothstep(-.095,.155,envelope-core+.065*curl.z)*smoothstep(.02,.18,h);
          vec3 fuel=mix(vec3(1.85,.118,.006),vec3(3.36,2.81,1.0),hot);
          fuel+=vec3(.58,.32,.085)*(1.-smoothstep(.04,.20,h));
          flame+=ds*temp*fuel*5.13;
          p+=ds*d;
        }
        gl_FragColor=vec4(flame*heat,1.);
        #include <colorspace_fragment>
      }`}),a=new le(new To(1.46,1,1.46).translate(0,.5,0),o);return a.frustumCulled=!1,a}const ui=Math.PI*2,G0=J;function O0(){const e=document.createElement("canvas");e.width=e.height=96;const n=e.getContext("2d"),t=n.createRadialGradient(48,48,1,48,48,47);for(const[a,s]of[[0,1],[.18,.84],[.4,.36],[.65,.105],[1,0]])t.addColorStop(a,"rgba(255,255,255,"+s+")");return n.fillStyle=t,n.fillRect(0,0,96,96),new Ta(e)}function W0(e,n,t,o){const i=n.height(2.6,1),r=new Bt;e.add(r),r.position.set(2.6,i,1);const c=[];function l(b,z){const M=b.getAttribute("position"),k=new oe(z);b.setAttribute("color",new ae(Array.from({length:M.count},()=>k.toArray()).flat(),3)),c.push(b)}for(let b=0;b<14;b++){const z=b/14*ui,M=Math.sin(z)*.7,k=Math.cos(z)*.7,g=new ba(.184+Math.cos(b*4.8)*.023);g.scale(1.21,.9,1).rotateY(z).translate(M,n.height(2.6+M,1+k)-i+.065,k),l(g,[6775387,9930359,6640202][b%3])}for(let b=0;b<8;b++){const z=ui*b/8,M=new Dt(.058,.089,.69,8).toNonIndexed();M.rotateX(-.8).translate(0,.26,.255).rotateY(z),l(M,[6895139,3481113][b%2])}for(let b=0;b<74;b++){const z=b*.6439%1,M=.52*Math.sqrt(z),k=b*2.4,g=new ba(.042+.016*Math.cos(b*101));g.scale(1.76,.66,1).rotateY(k).translate(M*Math.cos(k),.104+.03*Math.sin(b),M*Math.sin(k)),l(g,[2494220,9580809,16672802,4989719][b%4])}const f=new vt({vertexColors:!0,roughness:.92});f.onBeforeCompile=b=>{b.vertexShader=`varying vec3 rockPos;
`+b.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
rockPos=position;`),b.fragmentShader=`varying vec3 rockPos;
`+b.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      vec3 p=rockPos;
      vec3 v=p*vec3(114.,31.,117.);
      float fissure=abs(sin(v.x+v.z+sin(v.y*1.3))+sin(v.z*1.1-v.y)+sin(v.x*1.21+v.z*3.1));
      float live=(1.-smoothstep(.12,.65,fissure))*(1.-smoothstep(.34,.5,length(p.xz)))*(1.-smoothstep(.11,.56,p.y));
      diffuseColor.rgb*=.59+.18*fissure;
      totalEmissiveRadiance+=vec3(2.62,.31,.02)*live;`)};const h=new le(ks(c),f);h.castShadow=h.receiveShadow=!0,r.add(h);const v=new gs(16736779,7,6,1.65);v.position.y=.63,r.add(v);const p=new le(new Ri(.56,32),new Ze({color:11609860}));p.rotation.x=-Math.PI/2,p.position.y=.055,r.add(p);const y=104,d=new be,x=new Float32Array(y*3);d.setAttribute("position",new ho(x,3));const m=new Mn(d,new $i({map:t,color:new oe(4.7,1.48,.21),size:.057,transparent:!0,depthWrite:!1,blending:Ct}));m.frustumCulled=!1,r.add(m);const u=B0(o),w=u.material;u.position.y=.075,r.add(u);const P=new Ya(new Za({map:t,color:16741902,blending:Ct,depthWrite:!1,transparent:!0,opacity:.4}));P.scale.set(2.6,2.7,1),P.position.y=.61,r.add(P);const C=Array.from({length:11},()=>{const b=new Ya(new Za({map:t,color:13092287,depthWrite:!1,transparent:!0}));return r.add(b),b});return function(z){const{time:M,down:k,weight:g,rain:A}=z,S=z.windVector,T=(1.08+.12*Math.sin(15*M)+.074*Math.sin(21*M))*(1-A*.5),q=w.uniforms.sway.value.set(-k.x+S.x*.08,-k.z+S.z*.08),_=ie.clamp(1.47*Math.sqrt(4/g),1.08,2.08)*(1-A*.3);v.intensity=T*9.3,P.material.opacity=.19*T,w.uniforms.t.value=M,w.uniforms.heat.value=T,w.uniforms.air.value=_;for(let I=0;I<y;I++){const $=M*1.45+I*33,L=(I*.712+M*(.37+.23*Math.cos(I*91)))%1,D=L*(1.9+.97*Math.sin(I*41))*T;x[I*3]=q.x*D+Math.sin($)*(.22+L*.21),x[I*3+1]=.24+D,x[I*3+2]=q.y*D+Math.cos($)*.25}d.attributes.position.needsUpdate=!0,C.forEach((I,$)=>{const L=($/11+M*.23)%1,D=.7+L*4.3;I.position.set(D*q.x+.28*Math.sin(2*M+$)+D*D*S.x*.045,D,D*q.y+D*D*S.z*.045+.16*Math.cos(M+$)),I.scale.setScalar(.57+L*1.93),I.material.opacity=.14*Math.sin(Math.PI*L),I.material.rotation=$+M*.25})}}function N0(e,n,t){const o=t?700:1700,a=new Float32Array(o*6),s=new be;s.setAttribute("position",new ho(a,3));const i=new Br(s,new Di({color:13493759,transparent:!0,depthWrite:!1}));i.frustumCulled=!1;const r=Float32Array.from({length:o*3},()=>Math.random()),c=new Float32Array(540),l=new be;l.setAttribute("position",new ho(c,3));const f=new Mn(l,new $i({map:n,color:16768914,transparent:!0,depthWrite:!1,size:.044,blending:Ct}));f.frustumCulled=!1,e.add(i,f);const h=(x,m,u)=>x-u*Math.floor((x-m)/u+.5),v=new G0;let p=0,y=0,d=0;return function(m,u){const w=m.camera.position,P=m.time;if(i.visible=m.rain>.01,v.x+=u*(m.windVector.x*.6+m.down.x*11),v.y+=u*m.down.y*Math.sqrt(m.weight*33),v.z+=u*(m.windVector.z*.6+m.down.z*11),p+=u*((m.ease??.5)-.42)*1.5,y+=u*(.2+m.windVector.x*.12),d+=u*(.1+m.windVector.z*.12),i.visible){for(let C=0;C<o;C++){const b=C*6,z=C*3;if(a[b]=h(r[z]*25+v.x,w.x,25),a[b+1]=h(r[z+1]*16+v.y,w.y,16),a[b+2]=h(r[z+2]*25+v.z,w.z,25),m.riding&&Math.hypot(a[b]-w.x,a[b+2]-w.z)<4.2){a.fill(0,b,b+6);continue}a[b+3]=a[b]+m.windVector.x*.013+m.down.x*.25,a[b+4]=a[b+1]+m.down.y*Math.sqrt(m.weight)*.13,a[b+5]=a[b+2]+m.windVector.z*.013+m.down.z*.25}i.material.opacity=.37*m.rain,s.attributes.position.needsUpdate=!0}for(let C=0;C<c.length;C+=3)c[C]=h(r[C]*20+y+Math.cos(P+C)*.15,w.x,20),c[C+1]=h(r[C+1]*9+p*(.6+.8*r[C+2])+Math.sin(C+P*.87)*.42,w.y,9),c[C+2]=h(r[C+2]*20+d,w.z,20);f.material.opacity=(.94-.27*m.day)*(1-m.rain),f.material.size=.067-.035*m.day,l.attributes.position.needsUpdate=!0}}function H0(e,n,t){const o=O0(),a=W0(e,n,o,t),s=N0(e,o,t);return Object.assign(function(r,c){a(r),s(r,c)},{map:o})}const Yt={veilor:["Вейлор",4,39,"Подойдите не спеша. Вейлор повернёт к вам голову, прежде чем отойти от стада. При лёгкой фазе его шаг становится медленнее."],plash:["Плескун",0,18,"Ищите длинные уши среди прибрежных трав. Плескун замирает, прислушивается, а затем уходит от воды длинными прыжками."],sailwing:["Парусокрыл",0,135,"Птицы идут клином над долиной. Проследите, как взмах переходит в скольжение, а в дождь стая спускается ниже."],glimmer:["Искрянка",0,14,"Мелкие бабочки собираются у цветущих берегов. В полёте их крылья вспыхивают бирюзовым. В дождь они держатся у земли."],manta:["Небесный скат",0,200,"Размах плавников взрослого ската достигает 18 метров. В лёгкой фазе он поднимается выше и реже взмахивает крыльями. В темноте по его усам пробегают волны света."],fan:["Веерник",0,23,"Складчатые листья с золотой каймой раскрыты веером. Понаблюдайте, как их изгиб меняется вместе с ветром и приливом."],helix:["Спиральник",4,30,"Яркие соцветия обвивают стебель по спирали. Встаньте сбоку и сравните наклон верхушки при разных фазах."],lantern:["Фонарное дерево",8,52,"Под светлой кроной висят полупрозрачные плоды. Ночью они освещают траву у корней тёплым янтарным светом."],plumb:["Плакун",10,46,"Плоды висят на длинных нитях и показывают направление «вниз». Нажмите T и посмотрите, как вся крона качнётся в другую сторону. В лёгкой фазе нити качаются медленнее."],buoy:["Шаровик",12,24,"Пузыри наполнены лёгким газом. Они тянутся строго против тяжести, а ветер отклоняет их сильнее, чем плоды плакуна."],bell:["Лунный колокольчик",9,22,"В сумерках синие чашечки раскрываются. Внутри хорошо видны тонкие светящиеся нити. Попробуйте сравнить цветок днём и ночью."]},ct=e=>document.querySelector(e),hi=e=>"vr_worlds.eyra.photo.v1."+e,pi=e=>`./atlas/${e}.jpg`,Ga=Object.keys(Yt),X0=`
  <aside id="journal" class="panel" aria-label="Полевой журнал" hidden>
    <div class="panel-title"><h2>Полевой журнал</h2><button class="x" aria-label="Закрыть" data-action="close">${se("close",23)}</button></div>
    <div class="tabs"><button data-book="atlas">Виды Сферы</button><button data-book="photos" id="photoTab">Мои снимки</button></div>
    <div id="entries"></div>
    <button class="wide" data-action="lens">${se("camera",16)} Открыть камеру</button>
    <p>Выберите вид, чтобы найти его и понаблюдать. Для каждого вида и пейзажа журнал хранит последний снимок в этом браузере.</p>
  </aside>`,Y0=`
  <div id="viewfinder" hidden>
    <div class="focusMark"></div>
    <div id="observed"></div>
    <div id="lensBar">
      <button data-action="lens" aria-label="Закрыть камеру">${se("close",20)}</button>
      <button data-action="less" aria-label="Отдалить">−</button><span id="magnification"></span>
      <button data-action="more" aria-label="Приблизить">+</button>
      <button data-action="snap" aria-label="Сделать снимок" title="Сделать снимок (Enter)">${se("camera",23)}</button>
      <button data-action="journal" title="Полевой журнал (J)" aria-label="К журналу">${se("journal",20)}</button>
    </div>
  </div>`,mi=new J,vi=new J;function Oa(e,n,t,o){const{position:a,radius:s}=t;if(o>Yt[t.id][2])return!1;if(o>.1){const i=(a.x-n.x)/o,r=(a.z-n.z)/o,c=(a.y-n.y)/o;for(let l=.35;l<o-s*.4;l+=.45)if(e.terrain.height(n.x+l*i,n.z+l*r)>n.y+l*c+.05)return!1;for(const l of e.colliders){const f=(l.x-n.x)*i+(l.z-n.z)*r;if(!(f<.3||f>o-s||l.top<n.y+c*f)&&(l.x-n.x-i*f)**2+(l.z-n.z-r*f)**2<l.r**2)return!1}}return!0}function Z0(e,n,t){const{canvas:o,walker:a,camera:s}=e,i=[...e.wildlife.subjects,...e.botany.subjects,...e.hanging.subjects],r={};for(const k of[...Ga,"landscape"])try{const g=JSON.parse(localStorage.getItem(hi(k)));g?.src?.startsWith("data:image/jpeg;base64,")&&(r[k]=g)}catch{}const c=ct("#entries");let l=!1,f=null,h=!1,v=null,p=0;function y(k="atlas",g=""){ct("#photoTab").textContent="Мои снимки · "+Object.keys(r).length;for(const A of document.querySelectorAll("[data-book]"))A.classList.toggle("selected",A.dataset.book===k);if(c.replaceChildren(),ct("#journal").scrollTop=0,k==="photos"){Object.keys(r).length||(c.innerHTML='<div class="emptyAlbum">'+se("camera",36)+"<p>Здесь появятся фотографии из ваших прогулок по долине.</p></div>");for(const A of Object.keys(r).sort((S,T)=>r[T].time-r[S].time)){const S=document.createElement("div"),T=Yt[A]?.[0]||"Пейзаж";S.className="albumRow",S.innerHTML=`<img alt="${T}"><span>${T}<small></small></span><a aria-label="Скачать снимок" download="sfera-${A}.jpg">${se("download",18)}</a>`,S.querySelector("img").src=S.querySelector("a").href=r[A].src,S.querySelector("small").textContent=r[A].note,c.append(S)}return}if(g){const[A,S,,T]=Yt[g];c.innerHTML=`<div class="profile">
        <img alt="${A}" src="${pi(g)}">
        <h2>${A}</h2>
        <span>${se("pin",15)} ${ot[S][0]}</span>
        <p>${T}</p>
        <button data-observe="${g}" class="wide accent">${se("locate",17)} Наблюдать в природе</button>
        <button data-book="atlas" class="wide">Все виды</button>
        </div>`;return}for(const[A,S]of[["Животные",Ga.slice(0,5)],["Растения",Ga.slice(5)]]){const T=document.createElement("section");T.innerHTML=`<h3>${A}</h3><div class="entriesGrid">${S.map(q=>`
        <button data-specimen="${q}"><img alt="" src="${pi(q)}"><span>${Yt[q][0]}</span>${r[q]?se("camera",15):""}</button>`).join("")}</div>`,c.append(T)}}function d(k){s.zoom=fe(k,1,8),s.updateProjectionMatrix(),ct("#magnification").textContent="×"+s.zoom.toFixed(1).replace(".",",")}function x(){l&&(l=!1,f=null,v=null,h=!1,ct("#ui").classList.remove("shooting"),ct("#viewfinder").hidden=!0,d(1))}function m(k=null){if(n(),ct("#ui").classList.remove("hidden"),ct("#ui").classList.add("shooting"),ct("#viewfinder").hidden=!1,l=!0,f=k,v=k,p=0,k){const g=k.position.distanceTo(a.pos);d(g/k.radius*Math.tan(s.fov*ce*.5)*(k.id==="glimmer"?.61:k.id==="manta"?.47:.41)*Math.min(1,s.aspect))}else d(1.7)}function u(){f=null}function w(k){a.teleport(Yt[k][1]);const g=a.pos.clone();g.y+=1.67;let A=1/0,S;for(const T of i){if(T.id!==k)continue;const q=g.distanceTo(T.position);if(q<T.radius*1.35||!Oa(e,g,T,q))continue;const _=Math.atan2(T.position.x-g.x,g.z-T.position.z);let I=q/T.radius*(1.55-.55*Math.cos(_-a.yaw));k==="fan"&&q<5.5&&(I*=3),k==="sailwing"&&(I*=1.1-(T.position.y-g.y)/q*.8,(T.position.y-g.y)/q<.38&&(I*=2.7)),I<A&&(S=T,A=I)}m(S),S||t("Осмотритесь · "+ot[Yt[k][1]][0])}function P(){const k=s.position;if(f&&Oa(e,k,f,k.distanceTo(f.position)))return f;let g=1/0,A=null;s.getWorldDirection(mi);for(const S of i){const T=k.distanceTo(S.position);if(T>Yt[S.id][2]||T<.08)continue;const q=vi.subVectors(S.position,k).dot(mi)/T;if(q<=.75)continue;const I=Math.sqrt(Math.max(0,1-q*q))*T/(S.radius+.03*T/s.zoom)+8e-4*T;I>1||I>=g||!Oa(e,k,S,T)||(g=I,A=S)}return A}function C(){const k=document.createElement("canvas"),g=Math.min(1,960/Math.max(o.width,o.height));k.width=Math.round(o.width*g),k.height=Math.round(o.height*g),k.getContext("2d").drawImage(o,0,0,k.width,k.height);const A=v?.id||"landscape",S=ct("#area").textContent+" · "+ct("#weight").textContent+" м/с²",T={src:k.toDataURL("image/jpeg",.84),note:S,time:Date.now()};r[A]=T;let q=!0;try{localStorage.setItem(hi(A),JSON.stringify(T))}catch{q=!1}ct("#viewfinder").animate([{background:"#fffc"},{background:"transparent"}],{duration:240}),t((Yt[A]?.[0]||"Пейзаж")+(q?" · Снимок в журнале":" · Снимок до закрытия страницы"))}function b(k){const{action:g,specimen:A,book:S,observe:T}=k.dataset;S&&y(S),A&&y("atlas",A),T&&w(T),g==="lens"&&(l?x():m()),g==="snap"&&(h=!0),g==="more"&&d(s.zoom*1.33),g==="less"&&d(s.zoom/1.33)}function z(){if(!(!l||!f)){if(a.moving){u();return}a.aim(vi.subVectors(f.position,s.position)),a.orient()}}function M(k){if(l){if(k.time>=p||h){p=k.time+.07,v=P();const g=ct("#observed");if(v){const A=s.position.distanceTo(v.position);g.textContent=Yt[v.id][0]+"  ·  "+A.toFixed(1).replace(".",",")+" м"}else g.textContent="Пейзаж"}h&&(h=!1,C())}}return o.addEventListener("wheel",k=>{l&&(k.preventDefault(),d(s.zoom*Math.exp(-k.deltaY*.0016)))},{passive:!1}),{click:b,show:y,stop:x,update:M,beforeDraw:z,unfollow:u,get active(){return l},toggle(){l?x():m()},snap(){h=!0}}}const K0=`<button id="miniOrbit" data-action="orbit" title="Небесная механика (O)" aria-label="Небесная механика">
  <canvas width="500" height="276"></canvas>${se("expand",14)}</button>`,pr='<div class="choices times"><button data-sky="346">Рассвет</button><button data-sky="68">День</button><button data-sky="150">Закат</button><button data-sky="242">Ночь</button></div>',J0=`
  <aside id="orbit" class="panel" aria-label="Небесная механика" hidden>
    <div class="panel-title"><h2>Небесная механика</h2><button class="x" aria-label="Закрыть" data-action="close">${se("close",23)}</button></div>
    <div class="orbitStage"><canvas width="750" height="414"></canvas>
      <small id="orbitalStatus"></small></div>
    <div class="orbitsKey"><span>●</span> Наблюдатель на экваторе · Вид с полюса</div>
    <div class="transport"><button data-time="-600" title="На 10 минут назад">−10 мин</button>
      <button id="orbitPlay" class="accent" data-action="clock"></button>
      <button data-time="600" title="На 10 минут вперёд">+10 мин</button></div>
    <label class="range"><span>Орбитальное время</span><output id="timeRead">0 мин</output>
      <input id="timeline" type="range" min="-180" max="180" step=".25" value="0" aria-label="Сдвиг времени в минутах"></label>
    <section><h3>Свет на горизонтальной площадке</h3>
      <div class="meters"><div><span>Прямой свет</span><b id="starPower"></b><span>Вт/м²</span></div>
      <div><span>Свет Орона</span><b id="planetPower"></b><span>Вт/м²</span></div></div>
      <div class="soft">
        <div>Высота звезды <b id="starAltitude"></b></div>
        <div>Высота Орона <b id="giantAltitude"></b></div>
        <div>Освещено на диске Орона <b id="litPortion"></b></div>
        <div>Период обращения Сферы <b id="orbitPeriod"></b></div>
      </div>
    </section>
    <section><h3>Время суток</h3>${pr}</section>
    <div class="choices pointAt">
      <button data-aim="sun">${se("sun",16)} К звезде</button><button data-aim="planet">${se("moon",16)} К Орону</button>
    </div>
    <p>На схеме звезда и Сфера увеличены. Параллельные лучи показывают проекцию света на плоскость орбиты. Облака и поглощение в атмосфере снижают потоки у поверхности.</p>
    <p>Перемотка движет оба светила. Кнопки времени суток поворачивают Сферу, сохраняя положение Орона на небе.</p>
    <button class="wide" data-action="settings">Настроить свет и орбиту ${se("next",14)}</button>
  </aside>`;function Q0(e){const n=e.stellar+ws;return{orbit:e.phase-n,observer:1.5*Math.PI-n}}function gi(e,n,t){const o=e.getContext("2d"),a=e.width/250;o.setTransform(a,0,0,a,0,0),o.clearRect(0,0,250,138);const{orbit:s,observer:i}=Q0(n.clock),r=154,c=69,l=51,f=r+l*Math.cos(s),h=c-l*Math.sin(s),v=fe(l*n.o.Rp/n.o.a,12,32),p=7,y="#96f7ec";function d(A,S,T,q,_,I=1){o.beginPath(),o.strokeStyle=_,o.lineWidth=I,o.moveTo(A,S),o.lineTo(T,q),o.stroke()}function x(A,S,T,q,_,I=1){d(A,S,T,q,_,I);const $=Math.atan2(q-S,T-A);for(const L of[-1,1])d(T,q,T-4.6*Math.cos($+.51*L),q-4.6*Math.sin($+.51*L),_,I)}function m(A,S,T,q,_,I=1){o.beginPath(),o.arc(A,S,T,0,co),q&&(o.fillStyle=q,o.fill()),_&&(o.lineWidth=I,o.strokeStyle=_,o.stroke())}function u(A,S,T,q){const _=o.createRadialGradient(A,S,0,A,S,T);_.addColorStop(0,q),_.addColorStop(1,"transparent"),m(A,S,T,_)}function w(A,S,T,q,_="center"){o.textAlign=_,o.fillStyle=q,o.font="650 "+(t?9.5:11.5)+'px "Manrope Variable", sans-serif',o.shadowColor="#020810",o.shadowBlur=5*a,o.fillText(A,S,T),o.shadowBlur=0}o.lineCap="round",m(r,c,l,null,"#ebfbff7d",.85),o.setLineDash([1,4]),m(r,c,l+4,null,"#e2ffff45",.8),d(r,c,f,h,"#dcffffa6"),o.setLineDash([]);for(const A of[-1,0,1]){const S=A*11;x(56,c+S,89,c+S,"#ffcd758f",.95),d(89,c+S,r-6,c+S,"#ffcd753d",.8)}u(33,c,37,"#ff9314c9"),m(33,c,15,null,"#ffd4734d",.85),m(33,c,11,"#ffce62","#fff1b6"),m(33,c,8,"#fff2b5"),w("Звезда",33,c+29,"#ffe4a5");const P=-s+.45,C=r+l*Math.cos(P),b=c+l*Math.sin(P);x(C+Math.sin(P)*7,b-Math.cos(P)*7,C,b,y,1.15),o.save(),m(r,c,v,"#e49965"),o.clip();for(const[A,S,T]of[[-.7,.16,"#f9d590"],[-.5,.29,"#fcac6c"],[-.23,.13,"#ae5c47"],[-.03,.16,"#ffe2aa"],[.2,.15,"#bd5f3c"],[.41,.28,"#ffe0a0"],[.76,.11,"#ffd48c"]])o.beginPath(),o.strokeStyle=T,o.lineWidth=v*S,o.moveTo(r-v,c+v*A),o.quadraticCurveTo(r,c+(A+.25)*v,r+v,c+A*v),o.stroke();const z=o.createLinearGradient(r-v,c,r+v,c);z.addColorStop(0,"#fff1b07a"),z.addColorStop(.32,"#341a260d"),z.addColorStop(.61,"#10192cbb"),z.addColorStop(1,"#091423dd"),m(r,c,v,z),o.restore(),m(r,c,v,null,"#ffd995c9",.8),w("Орон",r,c+(h>c+26?-v-5:v+12),"white"),u(f,h,19,"#50dccaa0"),m(f,h,p,"#368c9c",y,1.1),o.beginPath(),o.arc(f,h,p-.5,Math.PI/2,Math.PI*1.5),o.fillStyle=y,o.fill();const M=f+Math.cos(i)*p,k=h-Math.sin(i)*p;d(f,h,M,k,"white",1),m(M,k,2.35,"#fff","#0d464e");const g=f>=r;w("Сфера",f+(g?11:-11),h+3,y,g?"left":"right")}const ft=e=>document.querySelector(e),Vo=(e,n=1)=>e.toFixed(n).replace(".",",");function e1(e,n,t){const o=ft("#miniOrbit canvas"),a=ft("#orbit canvas"),s=ft("#timeline"),i=ft("#timeRead");let r=0,c="";function l(p){e.started=!0,e.paused=!0,zs(e.clock,e.o,p*60)}function f(){r=0,s.value=0,s.style.setProperty("--fill","50%"),i.textContent="± 3 ч"}f(),s.oninput=()=>{const p=Number(s.value);l(p-r),r=p,s.style.setProperty("--fill",50+p/3.6+"%"),i.textContent=(p>0?"+":"")+Vo(p,2)+" мин"},s.onchange=f;function h(p){const{time:y,aim:d}=p.dataset;if(y&&(l(Number(y)),f()),d){const x=e.state[d];e.walker.aim(x),n(),x.y<0&&t(d==="sun"?"Звезда за горизонтом":"Орон за горизонтом")}}function v(p){const y=!ft("#orbit").hidden,d=[e.clock.phase,e.clock.stellar,e.o.a,e.o.Rp,document.fonts.status].join(",");if(d!==c&&(gi(o,e,!1),c=d),!y)return;gi(a,e,!0);const x=e.started&&!e.paused&&e.params.rate>0,m=ft("#orbitPlay"),u=x?"Пауза":"Запустить";m.textContent!==u&&(m.innerHTML=se(x?"pause":"start",13)+u),ft("#orbitalStatus").textContent=p.visibleStar<.995&&p.sun.y>0?"Затмение":x?"×"+e.params.rate:"Пауза",ft("#starPower").textContent=Vo(p.starIrradiance,1),ft("#planetPower").textContent=Vo(p.planetIrradiance,2),ft("#starAltitude").textContent=Vo(p.altitude/ce)+"°",ft("#giantAltitude").textContent=Vo(Math.asin(p.planet.y)/ce)+"°",ft("#litPortion").textContent=Vo(100*p.illuminated)+"%",ft("#orbitPeriod").textContent=Vo(co/e.o.n/3600,2)+" ч"}return{click:h,update:v}}const Fe=(e,n=1)=>e.toFixed(n).replace(".",","),Wa=(e,n)=>`<div class="tabs" data-switch="${e}">${n.map(([t,o])=>`<button data-value="${t}">${o}</button>`).join("")}</div>`,mr={rate:["Скорость неба",0,240,1,"×",0],phase:["Положение гиганта",0,360,1,"°",0],stellar:["Поворот Сферы",0,360,1,"°",0],albedo:["Альбедо Орона",0,.95,.01,"%",0],declination:["Склонение звезды",-75,75,1,"°",0],sunlight:["Светимость звезды",.5,1.5,.05,"×",2],power:["Приливная сила",0,1.5,.01,"×",2],tilt:["Наклон камеры",0,1,.05,"%",0],moonRadius:["Радиус Сферы",2600,7500,50," км",0],moonDensity:["Плотность Сферы",3,6,.05," г/см³",2],planetRadius:["Радиус гиганта",45e3,11e4,500," км",0],planetDensity:["Плотность гиганта",1.3,6,.05," г/см³",2],roche:["Радиус орбиты",.96,1.6,.01," Rᵣ",2],spin:["Центробежное ускорение",0,53,.1,"% g₀",1]},at=e=>{const[n,t,o,a]=mr[e];return`<label class="range"><span>${n}</span><output id="${e}Read"></output><input aria-label="${n}" type="range" min="${t}" max="${o}" step="${a}" data-range="${e}"></label>`},ua=e=>`<div class="panel-title"><h2>${e}</h2><button aria-label="Закрыть" class="x" data-action="close">${se("close",23)}</button></div>`,t1=[["W A S D","Идти"],["Shift","Бежать"],["Пробел","Прыгнуть"],["F","Бросить шар"],["E","Поезд, приборы"],["T","Сменить фазу"],["P","Пауза орбиты"],["O","Небесная механика"],["X","Великий прилив"],["V","Левитация воды"],["K","Полёт со скатом"],["J","Полевой журнал"],["B","Фотокамера"],["M","Карта и переходы"],["G","Настройки мира"],["H","Скрыть интерфейс"],["R","Вернуться к озеру"],["Esc","Освободить курсор"]],so=(e,n)=>`<section><h3>${e}</h3>${n}</section>`;function o1(e){return`
  <aside class="panel" id="vr" aria-label="Sony PS VR2" hidden>
    ${ua("Sony PS VR2")}
    <p>Подключите шлем к ПК, запустите SteamVR в режиме OpenXR и откройте мир в Chrome или Edge.</p>
    <h3>Разрешение на глаз</h3>
    <div class="tabs">${[100,125,80].map(n=>`<button data-vr-scale="${n}">${n}%</button>`).join("")}</div>
    <p id="vr-size"></p>
    <button id="vr-enter" class="wide accent">Войти в VR</button>
    <button id="vr-orbit" class="wide">${se("orbiting",17)} Выйти на орбиту в VR</button>
    <p id="vr-status" role="status"></p>
    <div class="shortcuts">
      <div>Ходьба по направлению взгляда <kbd>Левый стик</kbd></div>
      <div>Поворот на 30° <kbd>Правый стик</kbd></div>
      <div>Навести луч и отпустить <kbd>L2 / R2</kbd></div>
      <div>Бросить шар · Сменить фазу <kbd>L1 · R1</kbd></div>
      <div>Прыгнуть · Вернуться к озеру <kbd>× · ○</kbd></div>
      <div>Поезд или маятники · Пауза орбиты <kbd>□ · △</kbd></div>
      <div>Левитация воды · Разрешение <kbd>L3 · R3</kbd></div>
      <div>На орбите · Пауза и спуск <kbd>× · ○</kbd></div>
    </div>
  </aside>
  <aside id="settings" class="panel" hidden aria-label="Настройки мира">
    ${ua("Настройки мира")}
    ${Wa("tab",[["world","Среда"],["physics","Гравитация"],["system","Планеты"]])}
    <div data-tab="world">
      ${so("Погода",Wa("weather",[["auto","Авто"],["clear","Ясно"],["mist","Туман"],["rain","Ливень"]])+'<div class="soft" id="airData"></div>')}
      ${so("Звезда и время",`
        ${pr}
        <button class="wide" data-action="aurora">${se("stars",16)} Ночь полярного сияния</button>
        <button class="wide" data-action="oronlight">${se("moon",16)} Ночь под светом Орона</button>
        ${at("stellar")}${at("sunlight")}${at("rate")}
        <button data-action="clock" id="clock" class="wide"></button>
      `)}
      ${so("Рельеф",`<form id="seedForm"><label for="seed">Код мира</label><input id="seed" value="${e.params.seed}" maxlength="9" inputmode="numeric" required pattern="[0-9]{1,9}"><button class="dice" type="button" aria-label="Случайный код" data-action="dice">${se("dice",18)}</button><button class="accent">Создать</button></form>`)}
      ${so("Графика",Wa("quality",[["low","Экономная"],["high","Детальная"],["ultra","Ультра"]])+"<p>Ультра сохраняет до 4K и повышает детализацию теней. Для слабой видеокарты выберите экономный режим.</p>")}
      <button id="stats-toggle" class="wide">Показать статистику · F3</button>
    </div>
    <div data-tab="physics" hidden>
      <div id="liveValues"></div>
      <svg id="graph" viewBox="0 0 330 80" aria-label="Вес по фазам"><path id="curve"/><path id="progress"/><circle id="cursor" r="4"/></svg>
      ${so("Приливная фаза",`
        <div class="choices"><button data-phase="heavy">Тяжёлая</button><button data-phase="oblique">Наклон</button><button data-phase="light">Лёгкая</button></div>
        ${at("phase")}${at("power")}${at("tilt")}
        <div class="soft" id="prediction"></div>
      `)}
      <p>При ручной смене фазы останавливается только движение светил. Вода продолжает колебаться. Бросьте шар и посмотрите, куда его унесёт.</p>
      <button class="wide" data-action="clock" id="clock2"></button>
    </div>
    <div data-tab="system" hidden>
      ${so("Планета · Сфера",at("moonRadius")+at("moonDensity")+at("spin"))}
      ${so("Газовый гигант · Орон",at("planetRadius")+at("planetDensity")+at("roche")+at("albedo")+at("declination"))}
      <div class="soft" id="orbitData"></div>
      <p>Rᵣ — классический предел Роша. При изменении плотности или радиуса гиганта пересчитывается и радиус орбиты. Вращение задаётся долей собственного тяготения на экваторе.</p>
    </div>
    <div class="foot"><button data-action="reset">${se("reset",16)} Сбросить параметры</button><button data-action="help">О модели ${se("next",14)}</button></div>
  </aside>
  <aside id="map" class="panel" hidden aria-label="Карта долины">
    ${ua("Карта долины")}
    <div class="choices portals">
      <button data-action="island">${se("flight",16)} Парящие сады</button>
      <button data-action="space">${se("orbiting",16)} На орбиту</button>
    </div>
    <div class="relief">
      <canvas id="relief" width="664" height="664"></canvas>
      ${ot.map(([n,t,o],a)=>`<button aria-label="${n}" title="${n}" style="left:${50+t/2.22}%;top:${50+o/2.22}%" data-site="${a}">${a+1}</button>`).join("")}
    </div>
    <button class="wide accent" data-action="train">${se("train",17)} Сесть в приливный поезд</button>
    <h3 class="spaced">Панорама с вершины</h3>
    <div class="choices summits"><button data-summit="346">${se("sun",16)} На рассвете</button><button data-summit="150">${se("sunset",16)} На закате</button></div>
    <h3>Переместиться</h3>
    <div id="destinations">${ot.map(([n],t)=>`<button data-site="${t}"><b>${String(t+1).padStart(2,"0")}</b> ${n}<span></span></button>`).join("")}</div>
  </aside>
  <aside id="help" class="panel" hidden aria-label="Путеводитель">
    ${ua("Путеводитель")}
    <p>Вы на Сфере, планете у газового гиганта Орона. Маленькая жёлтая звезда согревает долину. У озера горит костёр, за тропой видны жилые модули.</p>
    <p class="desktop">Зажмите мышь и ведите, чтобы осмотреться. Щелчок по пейзажу закрепит курсор. Можно поворачиваться стрелками.</p>
    <p class="touch">Левый джойстик отвечает за движение. Ведите пальцем по пейзажу, чтобы оглядеться. Справа расположены кнопки броска и прыжка.</p>
    <p>Коснитесь схемы в углу, чтобы перемотать орбиту. Наблюдайте, как меняются освещённая часть Орона и свет у поверхности. Для затмения установите склонение звезды 0° и совместите диски.</p>
    <p><b>Великий прилив</b> — полёт от поверхности озера к орбитальной станции. Выбирайте главы на шкале или клавишами 1–5. Потяните мышью, чтобы оглядеться. Двойной щелчок возвращает ракурс. Пробел останавливает время, H убирает приборы, Esc возвращает к прогулке.</p>
    <p>Нажмите V у озера или на левый стик в VR. Вода взлетит, а над ущельем развернётся водопад. На карте есть переход к площадке парящих садов. Подъём скал и воды — фантастические эффекты, показания гравиметра рассчитаны для обычного прилива.</p>
    <p>«Полёт со скатом» показывает один оборот Сферы за 78 секунд. Нажмите K или Esc, чтобы вернуться к прежнему месту и времени. В шлеме наблюдайте за скатом с земли.</p>
    <p>В полевом журнале собраны места обитания животных и растений. Откройте камеру, наведите её на вид и сделайте снимок. Фотографии остаются в этом браузере.</p>
    <div class="shortcuts desktop">${t1.map(([n,t])=>`<div><span>${t}</span><kbd>${n}</kbd></div>`).join("")}</div>
    ${so("Что делает прилив",`
    <p><b>Поезд.</b> Кольцо обходит долину чуть больше чем за две минуты и делает четыре остановки. На ровном пути наклонная тяжесть работает как уклон до 200 тысячных. Поэтому между рельсами лежит зубчатая рейка. Против прилива мотор тянет, по приливу возвращает энергию. Кузова и поручни висят и сами находят «низ».</p>
    <p><b>Погода.</b> Под Ороном и на противоположной стороне Сферы воздух легче. Башни облаков растут, вслед за лёгкой фазой приходит ливень. Перед ней над долиной катится длинный облачный вал. Дождь падает вдоль местной вертикали.</p>
    <p><b>Гейзеры.</b> Когда столб воды весит меньше, перегретая вода под ним вскипает. Гейзеры бьют в лёгкой фазе и засыпают в тяжёлой.</p>
    <p><b>Растения.</b> Плакун опускает плоды на нитях, шаровик поднимает пузыри с лёгким газом. Вместе они показывают вертикаль. Нажмите T рядом с ними.</p>
    <p><b>Приливный сад.</b> Маятниковая волна, часы с катящимся камнем и сообщающиеся сосуды работают без моторов.</p>
    <p><b>Кольца Орона.</b> Внутри предела Роша обломки не могут собраться в спутник. Их тени лежат на облаках гиганта.</p>`)}
    ${so("Почему меняется вес",`
    <p>Сфера вращается быстрее, чем обращается вокруг Орона. Гигант притягивает вас и центр Сферы с разной силой. Под гигантом легче всего, когда он у горизонта — тяжелее всего.</p>
    <p>Местный «низ» складывается из тяготения Сферы, центробежного ускорения и разности притяжений Орона. Стрелка прибора показывает отклонение от вертикали в плоскости орбиты.</p>
    <p>На старте вес меняется в 1,5 раза. Для сравнения прыгните в лёгкой и тяжёлой фазах. Рядом с восточным водоёмом подвешен отвес. Сравните его с поверхностью воды.</p>
    <p>Сфера расположена на классическом пределе Роша для жидкости. Её неразрушимость и сохранение быстрого вращения — фантастические допущения. Здесь смоделирован участок экватора радиусом 430 м.</p>
    <p>Вода сохраняет объём и догоняет новое направление тяжести с запаздыванием. Для крайних настроек уклон ограничен 22%, чтобы вода оставалась в чаше.</p>
    <p>Пока вы не начали движение, небо сохраняет начальное положение. После первого шага время на орбите ускорено в 36 раз. Прыжки, броски и вода идут в реальном времени.</p>`)}
    <button data-action="physics" class="wide">Сравнить фазы ${se("next",16)}</button>
  </aside>`}const Ie=e=>document.querySelector(e),n1=(e,n)=>{const t=Ie(e);t.textContent!==n&&(t.textContent=n)};function a1(e,n,t){const{params:o,clock:a,walker:s}=e,i={tab:"world",quality:e.ultra?"ultra":e.low?"low":"high"};function r(u,w){document.querySelectorAll('[data-switch="'+u+'"] button').forEach(P=>P.classList.toggle("selected",P.dataset.value===w)),u==="tab"&&(i.tab=w,document.querySelectorAll("[data-tab]").forEach(P=>{P.hidden=P.dataset.tab!==w}),Ie("#settings").scrollTop=0)}function c(){e.configure();const{o:u,range:w}=e,P=Array.from({length:181},(C,b)=>{const z=Ka(u,co*b/180,o.power).weight;return[5+320*b/180,68-54*(z-w.min)/(w.max-w.min||1)]});Ie("#curve").setAttribute("d","M"+P.map(C=>C.join(",")).join(" L")),Ie("#orbitData").innerHTML=`<div>До центра Орона <b>${Math.round(u.a/1e3).toLocaleString("ru")} км</b></div>
      <div>Период орбиты <b>${Fe(co/u.n/3600,2)} ч</b></div><div>Период вращения <b>${u.w?Fe(co/u.w/3600,2)+" ч":"∞"}</b></div>
      <div>Собственная тяжесть g₀ <b>${Fe(u.g,2)} м/с²</b></div><div>Диапазон веса <b>×${Fe(w.max/w.min,2)}</b></div>`}const l=[...document.querySelectorAll("[data-range]")];function f(u,w,P){const[,C,b,,z,M]=mr[w];u.style.setProperty("--fill",(P-C)/(b-C)*100+"%"),n1("#"+w+"Read",Fe(["tilt","albedo"].includes(w)?P*100:P,M)+z)}function h(){for(const u of l){const w=u.dataset.range,P=w in a?wo(a[w])/ce:o[w];u.value=P,f(u,w,P)}for(const u of["tab","quality","weather"])r(u,i[u]??o[u]);c()}h();function v(u){if(Ie("#settings").hidden)return;if(i.tab==="world"){const z=e.o.w-e.o.n,M=wo(99*ce+Gi-34*ce-a.phase)%Math.PI,k=o.weather!=="auto"?"задана вручную":u.rain>.05?"идёт сейчас":o.power<.3||z<=0?"нет приливов":"через "+Math.round(M/z/60)+" мин";Ie("#airData").innerHTML=`<div>Давление <b>${Math.round(u.pressure)} гПа</b></div><div>Высота атмосферы RT/g <b>${Fe(u.scaleHeight/1e3)} км</b></div><div>Приливный ветер <b>${Fe(Math.abs(u.breeze*.55-u.gust*7))} м/с</b></div><div>Приливный ливень <b>${k}</b></div>`}const{range:w}=e,P=!e.started||e.paused||!o.rate?"Запустить орбиту":"Остановить орбиту";for(const z of[Ie("#clock"),Ie("#clock2")])z.textContent!==P&&(z.innerHTML=se(P[0]==="З"?"start":"pause",15)+P);for(const z of l){const M=z.dataset.range;!(M in a)||z.matches(":active")||(z.value=wo(a[M])/ce,f(z,M,Number(z.value)))}if(i.tab!=="physics")return;const C=5+320*wo(a.phase)/co,b=68-54*(u.weight-w.min)/(w.max-w.min||1);Ie("#cursor").setAttribute("cx",C),Ie("#cursor").setAttribute("cy",b),Ie("#progress").setAttribute("d",`M${C} 4V76`),Ie("#liveValues").innerHTML=`<span><b>${Fe(u.weight,2)}</b> м/с²</span><span>Наклон <b>${Fe(Math.abs(u.angle)/ce)}°</b></span>`,Ie("#prediction").innerHTML=`<div>Лёгкая фаза <b>${Fe(w.min,2)} м/с²</b></div><div>Тяжёлая фаза <b>${Fe(w.max,2)} м/с²</b></div><div>Отношение весов <b>×${Fe(w.max/w.min,2)}</b></div><div>Прыжок с ровной суши <b>${Fe(4.15**2/(-2*u.accel.y),2)} м</b></div>`}function p(u){u==="map"?(qc(Ie("#relief"),e),document.querySelectorAll("#destinations span").forEach((w,P)=>{const[,C,b]=ot[P],z=Math.hypot(C-s.pos.x,b-s.pos.z);w.textContent=z<2?"Здесь":Math.round(z)+" м"})):u==="physics"?r("tab","physics"):u==="settings"&&r("tab","world")}function y(u){a.phase=wo(u==="oblique"?51*ce:e.range[u]),e.paused=!0,e.started=!0;const w=Ka(e.o,a.phase,o.power).weight,P={light:"Лёгкая фаза",heavy:"Тяжёлая фаза",oblique:"Наклон отвеса"}[u];t(P+" · "+Fe(w,2)+" м/с² · Орбита на паузе")}function d(){const u=e.started&&!e.paused&&o.rate>0;o.rate===0&&(o.rate=36,h()),e.started=!0,e.paused=u,t(u?"Орбита на паузе":"Скорость орбиты ×"+o.rate)}for(const u of l)u.oninput=()=>{const w=u.dataset.range,P=Number(u.value);f(u,w,P),w in a?(a[w]=P*ce,e.paused=!0,e.started=!0):(o[w]=P,w==="rate"&&(e.started=!0,e.paused=P===0),["sunlight","rate","tilt"].includes(w)||c())};function x(u,w){const P=new URL(location.href);P.searchParams.set("seed",u),P.searchParams.set("quality",w);try{sessionStorage.setItem("vr_worlds.eyra.transfer",JSON.stringify({url:P.href,p:o,clock:a,started:e.started,paused:e.paused}))}catch{}location.assign(P.href)}Ie("#seedForm").onsubmit=u=>{u.preventDefault(),x(Number(Ie("#seed").value),i.quality)};function m(u){const{action:w,sky:P,value:C,site:b}=u.dataset;if(u.dataset.phase&&y(u.dataset.phase),w==="clock"&&d(),w==="train"&&(e.rail.board(s),e.started=!0,n(),t("Приливный поезд · E на остановке, чтобы выйти")),w==="aurora"&&(Object.assign(a,{stellar:244*ce,phase:25*ce}),o.weather="clear",r("weather","clear"),e.started=!0,e.paused=!0,n(),t("Полярное сияние · Орбита на паузе")),w==="oronlight"){let z=0,M=null;for(let k=0;k<48;k++)for(let g=0;g<8;g++){const A={...a,stellar:k*co/48,phase:(26+g*3)*ce},S=Ja({...o,weather:"clear"},e.o,A);S.sun.y<-.3&&S.planetIrradiance>z&&(z=S.planetIrradiance,M=A)}if(!M){t("При этом склонении звезды полной ночи нет");return}a.stellar=M.stellar,a.phase=M.phase,e.started=!0,e.paused=!0,n(),t("Свет Орона · "+Math.round(z)+" Вт/м²")}if(w==="dice"&&(Ie("#seed").value=Math.floor(Math.random()*999999)),w==="reset"&&(Object.assign(o,oa,{seed:o.seed}),Object.assign(a,Ms()),e.started=!1,e.paused=!1,h(),t("Восстановлены исходные параметры")),u.dataset.summit){const z=u.dataset.summit==="346",M=Number(u.dataset.summit)*ce,k=Ja(o,e.o,{...a,stellar:M}),g=ir(e,k.sun);if(!g){t("Не удалось найти свободную вершину");return}e.summit={...g,name:z?"Вершина рассвета":"Вершина заката"},a.stellar=M,e.started=!0,e.paused=!0,s.teleport(0),s.pos.set(g.x,g.y,g.z),s.aim(k.sun,k.angle*o.tilt),s.yaw+=(z?16:-12)*ce*Math.min(1,e.camera.aspect),s.pitch+=.008,n(),t(e.summit.name)}if(b!==void 0&&(s.teleport(Number(b)),n(),t(ot[b][0])),P!==void 0&&(a.stellar=Number(P)*ce,e.started=!0,e.paused=!0),C!==void 0){const z=u.parentElement.dataset.switch;z==="weather"&&(o.weather=C),z==="quality"&&C!==i.quality&&x(o.seed,C),r(z,C)}}return{click:m,show:p,update:v,phase:y,toggle:d}}const io=e=>document.querySelector(e),wt=(e,n)=>{e.textContent!==n&&(e.textContent=n)},_o=(e,n,t=e)=>`<button class="tool" data-action="${e}" aria-label="${n}" title="${n}">${se(t)}</button>`;function s1(){let e="";for(let n=0;n<72;n++){const t=n%6===0;e+=`<path transform="rotate(${n*5} 45 45)" d="M45 4v${t?6:2.7}" opacity="${t?.84:.45}"/>`}return`<svg class="dial" viewBox="0 0 90 90" fill="none" stroke="currentColor">
    <circle cx="45" cy="45" r="44" fill="#16262c66" stroke="#ffffff5e"/>
    ${e}
    <path d="M27 45h36M45 28v33" stroke-dasharray="2 3" opacity=".6"/>
    <circle cx="45" cy="45" r="31" stroke="#ffffff33"/>
    <g id="needle" fill="var(--gold)" stroke="var(--gold)">
      <path d="M45 17v55" stroke-width="1.65"/><path d="M45 77l-5-11 5 2 5-2z"/>
      <circle cx="45" cy="45" r="4" fill="#242a26" stroke-width="2"/>
    </g>
  </svg>`}function i1(){const e=["С","СВ","В","ЮВ","Ю","ЮЗ","З","СЗ"];let n="";for(let t=-10;t<=82;t++){const o=(t+72)%72,a=o%9===0?e[o/9]:"";n+=`<span style="left:${t*17}px" class="${a?"major":o%3===0?"minor":""}">${a}</span>`}return`<div id="compass"><div id="ruler">${n}</div><i></i></div>`}function r1(e){const{walker:n,canvas:t,params:o}=e,a=io("#ui");(matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0)&&document.body.classList.add("mobile"),a.innerHTML=`
    <div class="shade"></div>
    <div id="overlay">
      <header>
        <a id="worlds" href="${io("#back").getAttribute("href")}" aria-label="Миры" title="К выбору миров">${se("next",16)}<span>Миры</span></a>
        <button data-action="help" class="brand" aria-label="Сфера · Путеводитель">
          <img width="53" height="53" src="./eyra.svg" alt="">
          <span>СФЕРА<small>ДОЛИНА ВЕТРОВ</small></span>
        </button>
        <button data-action="map" class="location" aria-label="Открыть карту">
          <span id="area">Озеро Рассвета</span>
          <small><span id="weatherIcon">${se("sun",15)}</span><span id="temp"></span><i></i>${se("wind",15)}<span id="wind"></span></small>
        </button>
      </header>
      ${i1()}<div class="observatory">${K0}
        <div class="premiere">
          <button id="begin" data-action="demo" title="Смотреть полёт от озера до орбиты (X)">${se("start",14)} Великий прилив</button>
          <button id="surge" data-action="tide" aria-label="Поднять или опустить воду" aria-pressed="${e.highTide}" title="Левитация воды (V)">${se("surge")}</button>
        </div>
        <button data-action="fly" id="soar" title="Полёт со скатом (K)">${se("flight",21)} Полёт со скатом</button>
      </div>
      <nav>
        <button class="tool" id="vr-open" aria-label="VR · Sony PS VR2" title="Sony PS VR2" data-action="vr" aria-controls="vr">VR</button>
        ${_o("audio","Звук","mute")}${_o("journal","Полевой журнал (J)")}${_o("map","Карта (M)")}${_o("settings","Настройки мира (G)")}${_o("help","Путеводитель (?)")}
      </nav>
      <button class="instrument" data-action="physics" aria-label="Гравитация и приливные фазы">
        ${s1()}
        <span class="readout">
          <span class="phase"><i></i><span id="phaseName"></span>${se("next",12)}</span>
          <span class="force"><b id="weight"></b><span>м/с²</span></span>
          <span class="angle">Наклон <span id="angle"></span></span>
        </span>
      </button>
      <div class="hints desktop">
        <span><kbd>WASD</kbd> Идти</span><span>${se("mouse",18)} Обзор</span><span><kbd>Пробел</kbd> Прыжок</span><span><kbd>F</kbd> Бросок</span><span><kbd>T</kbd> Фаза</span>
      </div>
      <div class="touch" id="stick"><div></div></div>
      <div class="touch" id="actions">${_o("throw","Бросить шар")}${_o("jump","Прыжок")}</div>
      <div id="reticle"></div>
      <div id="trainHud" hidden>
        <span class="phase">${se("train",15)}<span id="trainStop"></span></span>
        <div><b id="trainSpeed"></b> км/ч<i></i>Прилив <b id="trainGrade"></b> ‰<i></i><span id="trainMode"></span> <b id="trainPower"></b> кВт</div>
      </div>
      <button data-action="use" id="prompt" hidden><kbd class="desktop">E</kbd><span></span></button>
      <button data-action="clock" id="paused" hidden>${se("start",13)} Орбита на паузе</button>
    </div>
    ${o1(e)}${J0}${X0}${Y0}
    <button id="endFlight" data-action="fly">${se("close",18)} Завершить полёт</button>
    <div id="toast" role="status"></div>`;let i=null,r="",c,l=!1,f=null,h=null,v="";const p=Object.fromEntries(["temp","wind","weatherIcon","weight","angle","phaseName","area","ruler","needle","paused","toast","prompt","trainHud","trainStop","trainSpeed","trainGrade","trainMode","trainPower"].map($=>[$,io("#"+$)]));function y($){e.vr?.notice($),clearTimeout(c),p.toast.textContent=$,p.toast.classList.add("active"),c=setTimeout(()=>p.toast.classList.remove("active"),2200)}function d(){f=null,h=null,n.keys.clear(),n.stick.x=n.stick.y=0,io("#stick div").style.transform="",t.classList.remove("looking")}function x(){r&&(io("#"+r).hidden=!0),r="",a.classList.remove("show-panel"),document.querySelectorAll("nav button").forEach($=>$.classList.remove("active")),document.activeElement instanceof HTMLElement&&document.activeElement.blur()}const m=Z0(e,x,y),u=e1(e,x,y),w=a1(e,x,y);function P($){const L=$==="physics"?"settings":$,D=L===r;x(),d(),m.stop(),!(D&&$!=="physics")&&(document.pointerLockElement&&document.exitPointerLock(),a.classList.remove("hidden"),r=L,io("#"+L).hidden=!1,a.classList.add("show-panel"),io('nav [data-action="'+L+'"]')?.classList.add("active"),$==="journal"&&m.show(),w.show($))}function C(){const $=io('[data-action="audio"]'),L=e.audio.toggle();$.innerHTML=se(L?"sound":"mute"),$.classList.toggle("playing",L),$.setAttribute("aria-pressed",L),y(L?"Звук включён":"Звук выключен")}function b($){if($==="demo"||$==="space"){x(),d(),m.stop(),document.pointerLockElement&&document.exitPointerLock(),a.classList.remove("hidden"),e.voyage.start($==="space"?"orbit":"demo");return}if($==="island"&&(x(),e.onIsland(),y("Парящие сады")),$==="tide"&&(e.setTide(!e.highTide),y(e.highTide?"Вода поднимается":"Вода возвращается в озеро")),$==="fly"&&(x(),d(),m.stop(),document.pointerLockElement&&document.exitPointerLock(),a.classList.remove("hidden"),e.flight.toggle()),$==="jump"&&(n.jump=!0,e.started=!0),$==="throw"&&(n.toss(),e.started=!0),$==="use"&&i?.act(),$==="close"&&x(),$==="audio"&&C(),$==="phase"){const{min:L,max:D}=e.range;w.phase(e.state.weight>(L+D)/2?"light":"heavy")}$==="pause"&&w.toggle(),$==="home"&&(e.restart(),y("Озеро Рассвета")),["map","settings","help","physics","orbit","journal","vr"].includes($)&&P($)}const z=["jump","throw","use","phase","pause","home"];let M=-1,k=0;function g($){h===null&&(n.stick.x=n.stick.y=0);let L;try{L=navigator.getGamepads?.().find(R=>R?.connected&&R.mapping!=="xr-standard")}catch{}if(!L){M=-1,k=0;return}L.index!==M&&(M=L.index,k=0);let D=0;for(let R=0;R<z.length;R++)L.buttons[R]?.pressed&&(D|=1<<R);const F=D&~k;if(k=D,r||m.active||h!==null||document.hidden||!document.hasFocus())return;const V=R=>{const U=L.axes[R]||0;return Math.sign(U)*fe((Math.abs(U)-.16)/.84,0,1)};if(n.stick.x=V(0),n.stick.y=V(1),(n.stick.x||n.stick.y)&&(e.started=!0),n.look(V(2)*$*2.25,V(3)*$*1.65),e.state)for(let R=0;R<z.length;R++)F&1<<R&&b(z[R])}a.addEventListener("click",$=>{const L=$.target.closest("button");L&&(b(L.dataset.action),m.click(L),u.click(L),w.click(L),L.blur())});const A=["KeyW","KeyA","KeyS","KeyD","ArrowLeft","ArrowRight","ArrowUp","ArrowDown","ShiftLeft","ShiftRight"];window.addEventListener("keydown",$=>{if($.metaKey||$.altKey||$.ctrlKey||e.vr?.session)return;if(e.flight.active){(["Escape","KeyK","Space","Enter"].includes($.code)||A.includes($.code))&&($.preventDefault(),$.repeat||b("fly"));return}if($.code==="Escape"){document.pointerLockElement===t&&document.exitPointerLock(),x(),m.stop(),a.classList.remove("hidden");return}if($.target.matches("input")||$.target.matches("button")&&["Space","Enter"].includes($.code)||$.repeat)return;const L=$.code;if(L==="KeyX"){b("demo");return}if(L==="KeyV"){b("tide");return}if(L==="KeyK"){b("fly");return}if(L==="KeyJ"&&P("journal"),L==="KeyB"){x(),m.toggle();return}if(m.active){if(L==="Enter"){m.snap();return}if(A.includes(L)&&m.unfollow(),(L==="KeyR"||L==="KeyH")&&m.stop(),L==="KeyF"||L==="Space"||L==="KeyT")return}L==="KeyO"&&P("orbit"),L==="KeyM"&&P("map"),L==="KeyG"&&P("settings"),L==="Slash"&&P("help"),L==="KeyH"&&(x(),a.classList.toggle("hidden")),L==="KeyP"&&w.toggle(),L==="KeyT"&&b("phase"),!(r&&r!=="settings")&&(L==="KeyR"&&b("home"),L==="KeyF"&&b("throw"),L==="KeyE"&&(i?b("use"):e.rail.riding&&y("Выйти можно на остановке")),L==="Space"&&($.preventDefault(),b("jump")),A.includes(L)&&($.preventDefault(),n.keys.add(L),e.started=!0))}),window.addEventListener("keyup",$=>n.keys.delete($.code)),window.addEventListener("blur",d);const S=()=>Math.min(.005,2.05/innerHeight)/e.camera.zoom;t.addEventListener("pointerdown",$=>{if(!(e.vr?.session||e.flight.active||e.voyage.active)){if($.button===2&&document.pointerLockElement===t){document.exitPointerLock();return}if(r){x();return}document.pointerLockElement||f||$.button!==0||(f={id:$.pointerId,x:$.clientX,y:$.clientY,dist:0},t.setPointerCapture($.pointerId),t.classList.add("looking"))}}),t.addEventListener("contextmenu",$=>$.preventDefault()),t.addEventListener("pointermove",$=>{if(document.pointerLockElement||f?.id!==$.pointerId)return;const L=$.clientX-f.x,D=$.clientY-f.y;f.x=$.clientX,f.y=$.clientY,f.dist+=Math.hypot(L,D),f.dist>3&&m.unfollow(),n.look(L*S(),D*S())}),t.addEventListener("pointercancel",d),t.addEventListener("pointerup",$=>{if(f?.id!==$.pointerId)return;const L=f.dist<5;if(f=null,t.classList.remove("looking"),!m.active&&L&&$.pointerType==="mouse"&&t.requestPointerLock)try{t.requestPointerLock()?.catch(()=>y("Для обзора зажмите мышь"))}catch{y("Для обзора зажмите мышь")}}),document.addEventListener("pointerlockchange",()=>{document.pointerLockElement&&!l&&(y("Esc — освободить курсор"),l=!0),d()}),document.addEventListener("mousemove",$=>{document.pointerLockElement===t&&(Math.abs($.movementX)+Math.abs($.movementY)>1&&m.unfollow(),n.look($.movementX*.0021/e.camera.zoom,$.movementY*.0021/e.camera.zoom))});const T=io("#stick"),q=$=>{if(h!==$.pointerId)return;const L=T.getBoundingClientRect(),D=$.clientX-L.left-L.width/2,F=$.clientY-L.top-L.height/2,V=L.width*.335,R=1/Math.max(V,Math.hypot(D,F));n.stick.x=D*R,n.stick.y=F*R,T.firstElementChild.style.transform=`translate(${D*R*V}px,${F*R*V}px)`,e.started=!0};T.onpointerdown=$=>{h=$.pointerId,T.setPointerCapture(h),q($)},T.onpointermove=q,T.onlostpointercapture=()=>{h=null,n.stick.x=n.stick.y=0,T.firstElementChild.style.transform=""};let _=-1;function I($){m.update($);const L=wo(n.yaw)/ce;if(p.ruler.style.transform="translateX("+-17*L/5+"px)",$.time-_<.085)return;const{rail:D}=e,F=e.park.position,V=i?.label;if(i=D.prompt(n)??(!D.riding&&Math.hypot(n.pos.x-F.x,n.pos.z-F.z)<8?{label:"Запустить маятники",act(){e.park.launch()}}:null),i&&i.label!==V&&e.vr?.notice("□  "+i.label),p.prompt.hidden=!i,i&&wt(p.prompt.lastElementChild,i.label),p.trainHud.hidden=!D.riding,D.riding){const N=D.drive,X=D.kilowatts();wt(p.trainStop,N.at?N.at.name+" · "+Math.ceil(N.dwell)+" с":"→ "+D.route.stations[N.stop].name),wt(p.trainSpeed,String(Math.round(N.v*3.6))),wt(p.trainGrade,(N.along>0?"+":"−")+Math.round(Math.abs(N.along)/$.weight*1e3)),wt(p.trainMode,X<-1?"Возврат":"Тяга"),wt(p.trainPower,String(Math.round(Math.abs(X))))}_=$.time,p.needle.style.transform="rotate("+-$.angle/ce+"deg)";const{min:R,max:U}=e.range,j=($.weight-R)/(U-R||1);wt(p.phaseName,U-R<.001?"Постоянный вес":j>.64?"Тяжёлая фаза":j<.36?"Лёгкая фаза":"Смена фаз"),wt(p.weight,Fe($.weight,2)),wt(p.angle,Fe(Math.abs($.angle)/ce)+"°");const E=$.rain>.2?"rain":$.mist>.6?"mist":$.sun.y>0?"sun":"moon";E!==v&&(v=E,p.weatherIcon.innerHTML=se(E,15)),wt(p.temp,Math.round($.temp)+" °C"),wt(p.wind,Fe($.wind)+" м/с"),p.paused.hidden=!(e.started&&(e.paused||!o.rate));let B=D.riding?"Приливный поезд":"Долина ветров",G=D.riding?0:22;for(const[N,X,K]of ot){const Z=Math.hypot(n.pos.x-X,n.pos.z-K);Z<G&&(B=N,G=Z)}const O=e.summit;O&&Math.hypot(n.pos.x-O.x,n.pos.z-O.z)<24&&(B=O.name),Math.hypot(n.pos.x+50,n.pos.z+117)<5&&n.pos.y>=$.islandY&&(B="Парящие сады"),wt(p.area,B),w.update($),u.update($)}return{notify:y,update:I,beforeDraw:m.beforeDraw,act:b,close:x,release:d,gamepad:g}}const ze=(e,n)=>e+Math.random()*(n-e),Na=e=>e[Math.floor(Math.random()*e.length)],en=(e,n,t)=>Math.max(n,Math.min(t,e));function l1(e){const n=e.createGain();n.gain.value=0;const t=e.createGain();t.gain.value=0,n.gain.value=1,n.connect(t).connect(e.destination);const o=e.createBuffer(2,Math.ceil(e.sampleRate*4.8),e.sampleRate),a=e.createBuffer(2,o.length,e.sampleRate);for(let D=0;D<2;D++){const F=o.getChannelData(D),V=a.getChannelData(D);let R=0,U=0;for(let E=0;E<o.length;E++)F[E]=ze(-1,1),R=.997*R+.075*F[E],U=.98*U+.19*F[E],V[E]=R*.31+U*.23+F[E]*.085;const j=V[V.length-1]-V[0];for(let E=0;E<128;E++)V[E]+=j*(1-E/128)}function s(D,F,V){const R=e.createBiquadFilter();return R.type=D,R.frequency.value=F,R.Q.value=V,R}function i(D,F){const V=e.createStereoPanner();return V.pan.value=en(F,-1,1),V.connect(D),V}const r=e.createGain();r.connect(n);for(const D of[-1,1]){const F=e.createDelay(.5),V=e.createGain();F.delayTime.value=.289+.082*D,V.gain.value=.18,r.connect(F).connect(s("lowpass",1920,.3)).connect(V).connect(i(n,D*.52))}function c(D,F,V,R,U,j=n){const E=e.createBufferSource(),B=s(F,V,R),G=e.createGain(),O=i(j,0);return G.gain.value=0,E.buffer=D,E.loop=!0,E.playbackRate.value=U,E.connect(B).connect(G).connect(O),E.start(0,ze(0,D.duration)),{level:G.gain,hz:B.frequency,pan:O.pan}}const l=c(a,"lowpass",440,.4,.84),f=c(o,"bandpass",700,6,.92),h=c(o,"bandpass",3250,.67,.82),v=c(a,"bandpass",264,.54,1.15),p=c(a,"bandpass",150,.7,.7),y=c(o,"bandpass",1500,.5,.9),d=c(o,"bandpass",1350,.72,.75),x=c(a,"lowpass",350,.78,1.28),m=c(a,"bandpass",85,1.71,.71,t),u=c(o,"bandpass",1370,4,.89,t);let w=0,P=1.24,C=2.85,b=0,z=0,M=-1,k=1,g=0,A=4;function S(D,F,V,R,U){const j=e.createGain();return j.gain.setValueAtTime(0,F),j.gain.linearRampToValueAtTime(D,F+V),j.gain.exponentialRampToValueAtTime(1e-5,F+R),j.connect(U),j}function T(D,F,V,R,U,j,E=.012){const B=e.createOscillator();B.frequency.setValueAtTime(V,F),B.frequency.exponentialRampToValueAtTime(R,F+j*.72),B.connect(S(U,F,E,j,D)),B.start(F),B.stop(F+j+.02)}function q(D,F,V,R,U,j,E,B=.004){const G=e.createBufferSource(),O=s("bandpass",F,R);O.frequency.setValueAtTime(F,D),O.frequency.exponentialRampToValueAtTime(V,D+j),G.buffer=o,G.connect(O).connect(S(U,D,B,j,i(n,E))),G.start(D,ze(0,Math.max(0,o.duration-j)),j)}function _(D,F,V){const R=ze(-.91,.91),U=i(r,R);if(Math.random()<F){const j=Na([830,1108,1245,1479,1661])*ze(.95,1.05);for(const[E,B,G]of[[0,.85,1.42],[.154,1.37,1.2],[.23,1.27,.91]])T(U,D+E,j*B,j*G,V*.021,.161,.042),T(U,D+E,j*B*2.01,j*G*2.01,V*.003,.14,.041);Math.random()<.51&&T(i(r,-R),D+.83,j*1.19,j*.74,V*.009,.34,.059)}else{const j=Na([164.8,220,246.9,329.6]);T(U,D,j*.79,j,V*.044,1.9,.35),T(U,D,j*1.57,j*2.04,V*.014,1.8,.33),T(U,D+1.18,j*1.36,j,V*.024,1.25,.19);for(let E=0;E<6;E++)T(i(r,-R),D+E*.085,2800,2480,V*.0035,.072)}}function I(D,F,V){const R=i(r,F),j=Na([329.63,440,493.88,659.25,739.99])*en(1+(A-4)*.009,.91,1.12);for(const[E,B]of[[1,.022],[1.002,.013],[2.71,.006],[4.13,.003]])T(R,D,j*E,j*E,B*V,4.6/E,.009)}function $(D){const F=e.currentTime;if(F-M<.05)return;M=F;const V=D.camera.position,R=D.camera.matrixWorld.elements;if(n.gain.setTargetAtTime(D.space?0:1,F,.19),m.level.setTargetAtTime(D.space?.28:0,F,.23),m.hz.setTargetAtTime(69+9*Math.sin(F*.61),F,.16),u.level.setTargetAtTime(D.space?.033:0,F,.29),u.hz.setTargetAtTime(527+85*Math.sin(F*.94),F,.13),D.space)return;const U=Math.hypot(V.x+61,V.z+101,.64*(V.y-D.islandY+10)),j=1/(1+(U/19)**2),B=1/(1+(Math.hypot(V.x+3,V.z+4)/8)**2)*D.surge;x.level.setTargetAtTime(.41*j+.26*B,F,.13),x.hz.setTargetAtTime(148+174*B+210*j,F,.14),d.level.setTargetAtTime(.138*j+.078*B,F,.19),d.pan.setTargetAtTime(en(((-61-V.x)*R[0]+(-101-V.z)*R[2])/Math.max(U,.1),-1,1)*j,F,.16);const G=2.6-V.x,O=1-V.z,N=Math.hypot(G,O),X=1/(1+.11*N*N),K=(G*R[0]+O*R[2])/Math.max(.5,N);g=D.rain,A=D.weight??4;const Z=.76+.16*Math.sin(.78*F)+.08*Math.sin(2.91*F),H=en(D.wind/9,0,1.3)*Z;l.level.setTargetAtTime(.096+H*.23,F,.21),l.hz.setTargetAtTime(310+H*774,F,.18),f.level.setTargetAtTime(.036+.126*H,F,.15),f.hz.setTargetAtTime(360+174*H+39*Math.sin(.39*F),F,.2),f.pan.setTargetAtTime(.55*Math.sin(F*.41),F,.18),h.level.setTargetAtTime(.097*g,F,.14),v.level.setTargetAtTime(.41*X,F,.072),v.pan.setTargetAtTime(K,F,.055);const Q=en((D.trainSpeed??0)/9,0,1)/(1+((D.riding?3:D.trainNear??1e3)/11)**2);if(p.level.setTargetAtTime(1.15*Q,F,.12),p.hz.setTargetAtTime(95+12*(D.trainSpeed??0),F,.2),Q>.02&&F>=w){w=F+11/Math.max(1,D.trainSpeed);for(const ee of[0,.12])T(n,F+ee,170,82,.1*Q,.09,.003)}const Y=(D.geyser??0)/(1+(Math.hypot(V.x+34,V.z-6)/9)**2);if(y.level.setTargetAtTime(.42*Y,F,.2),F>=z&&X>.017&&(z=F+ze(.065,.33),q(F,ze(1400,4720),343,1.6,.65*X,ze(.022,.128),K,.001)),F>=b&&g>.03){b=F+ze(.042,.23);const ee=ze(-1,1);q(F,4200,930,.72,.145*g,.05,ee,.002),T(i(n,ee),F,540,ze(1090,1940),.014*g,.073,.002)}if(F>=P&&(P=F+ze(4.2,10),_(F,D.day,(1-.94*g)*ze(.68,1.14))),F>=C){C=F+ze(10,20);const ee=ze(-.82,.82);I(F,ee,.71),Math.random()<.59&&I(F+ze(.24,.7),ee,.48)}}function L(D,F=0){const V=e.currentTime;if(D==="thunder"){const R=V+Math.min(2.5,F),U=1/(1+F*.8);q(R,190,52,.5,1.5*U,3.4,ze(-.6,.6),.05),q(R+.25,110,42,.6,1.2*U,4.2,ze(-.6,.6),.3),F<.7&&q(R,2400,300,.6,.35*U,.5,0,.004);return}if(D==="horn"||D==="bell"||D==="brake"){const R=1/(1+(F/26)**2);if(R<.03)return;if(D==="horn")for(const[U,j]of[[0,.42],[.55,.9]])for(const E of[293.7,370,440])T(r,V+U,E,E*.995,.05*R,j,.05);if(D==="bell")for(let U=0;U<7;U++)T(r,V+U*.52,U%2?988:1175,U%2?985:1172,.045*R,.62,.004);D==="brake"&&q(V,2600,900,3,.12*R,1.6,0,.3);return}if(D==="step"){k=-k;const R=en(.74+A*.072,.66,1.38);q(V,225,86,.48,.57*R,.17,k*.18),q(V+.01,ze(850,1920),3180,.55,.11+.046*g,.21,k*.21,.022),T(n,V,113,55,.082*R,.14,.01)}else if(D==="jump")q(V,272,873,.85,.38,.35,0,.052),T(n,V,110,54,.095,.22);else if(D==="throw")q(V,436,2651,1.2,.32,.31,.34,.092);else if(D==="splash"){q(V,351,1682,.64,.66,.48,0,.024);for(let R=0;R<14;R++){const U=V+ze(.014,.29),j=ze(-.61,.61);T(i(n,j),U,ze(282,835),ze(978,2220),.033,.12,.006),q(U,3220,1220,.75,.21,.14,j)}}}return{mix:t,update:$,event:L}}function c1(){let e,n,t=!1,o;return{toggle(){if(!e){const a=window.AudioContext||window.webkitAudioContext;if(!a)return!1;e=new a,n=l1(e)}return t=!t,clearTimeout(o),t&&e.resume(),n.mix.gain.setTargetAtTime(t?.72:0,e.currentTime,.048),t||(o=setTimeout(()=>e.suspend(),350)),t},update(a){t&&n.update(a)},event(a,s){t&&n.event(a,s)}}}function f1(){let e=128367;const n=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,t=64,o=t*t*t,a=new Uint8ClampedArray(2*o),s=new Float32Array(o);for(let l=4;l<=32;l*=2){const f=l-1,h=Float32Array.from({length:l*l*l},()=>n()-.5),v=3.2/l;for(let p=0;p<t;p++){const y=p*l/t,d=Math.floor(y),x=y-d,m=x*x*(3-2*x),u=d*l,w=(d+1&f)*l;for(let P=0;P<t;P++){const C=P*l/t,b=Math.floor(C),z=C-b,M=z*z*(3-2*z),k=b+1&f,g=(u+b)*l,A=(u+k)*l,S=(w+b)*l,T=(w+k)*l;for(let q=0;q<t;q++){const _=q*l/t,I=Math.floor(_),$=_-I,L=$*$*(3-2*$),D=I+1&f,F=(h[g+I]*(1-L)+h[g+D]*L)*(1-M)+(h[A+I]*(1-L)+h[A+D]*L)*M,V=(h[S+I]*(1-L)+h[S+D]*L)*(1-M)+(h[T+I]*(1-L)+h[T+D]*L)*M;s[(p*t+P)*t+q]+=v*(F*(1-m)+V*m)}}}}const i=8,r=Float32Array.from({length:i*i*i*3},()=>.07+.86*n());for(let l=0;l<o;l++){const f=l%t*i/t,h=Math.floor(l/t)%t*i/t,v=Math.floor(l/t/t)*i/t;let p=1;for(let y=Math.floor(v)-1;y<=Math.floor(v)+1;y++){const d=(y&7)*8;for(let x=Math.floor(h)-1;x<=Math.floor(h)+1;x++){const m=(d+(x&7))*8;for(let u=Math.floor(f)-1;u<=Math.floor(f)+1;u++){const w=3*(m+(u&7)),P=f-u-r[w],C=h-x-r[w+1],b=v-y-r[w+2];p=Math.min(p,P*P+C*C+b*b)}}}a[l*2]=255*Math.exp(-p*2.25),a[l*2+1]=255*(.5+s[l])}const c=new ms(new Uint8Array(a.buffer),t,t,t);return c.format=Gr,c.wrapS=c.wrapT=c.wrapR=mo,c.minFilter=to,c.magFilter=qt,c.generateMipmaps=!0,c.needsUpdate=!0,c}const d1=`
  attribute vec4 centre; // xyz + opacity
  attribute vec4 radii;  // half axes + persistent noise offset
  varying vec3 world;
  flat varying vec4 cell, shape;
  void main(){
    cell=centre;shape=radii;
    world=centre.xyz+position*radii.xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`,u1=`
  uniform highp sampler3D volume;
  uniform mat4 projectionMatrix;
  uniform vec3 air, topLight, lightDir, skyLight, slope, kernel;
  uniform float density, forwardLight, wet, altitude, flash;
  varying vec3 world;
  flat varying vec4 cell, shape;

  float baseField(vec3 q){
    vec3 p=q;
    p.xz+=q.y*slope.xz;
    // A broad, level anvil base feeding a narrower updraft.
    float footprint=dot(p.xz,p.xz);
    float base=1.-footprint*1.38-4.9*(p.y+.24)*(p.y+.24);
    p.x+=.15*sin(shape.w*51.)-.09*p.y;
    float tower=.92-2.28*dot(p.xz,p.xz)-2.4*(p.y-.16)*(p.y-.16);
    vec3 shoulder=p+vec3(.41,-.11,-.23);
    tower=max(tower,.79-4.7*dot(shoulder,shoulder));
    float core=max(base,tower);
    // Softer variations on the anvil, crisper on the rising side.
    core+=.078*sin(9.*p.x+2.*p.z+shape.w*5.)*cos(7.*p.y+3.*p.z);
    vec3 uv=q*vec3(.76,.425,.64)+shape.w;
    vec2 j=textureLod(volume,uv+kernel,0.).rg;
    float cloud=core-.56+.76*(j.r-.5)+1.41*(j.g-.5);
    // The boundary must have zero density before it reaches a proxy face.
    float f=max(max(abs(q.x),abs(q.z)),abs(q.y));
    return cloud-5.*max(0.,f-.78);
  }

  void main(){
    vec3 eye=cameraPosition;
    vec3 ray=normalize(world-eye);
    vec3 local=(eye-cell.xyz)/shape.xyz;
    vec3 stepRay=ray/shape.xyz;
    // Clip the eye ray to the volume, including the case of flying inside it.
    vec3 nearFace=min((-1.-local)/stepRay,(1.-local)/stepRay);
    float entry=max(0.,max(nearFace.x,max(nearFace.y,nearFace.z)));
    float exitDistance=length(world-eye);
    if(entry>=exitDistance)discard;
    float ds=(exitDistance-entry)/float(SAMPLES);
    vec3 delta=stepRay*ds;
    vec3 light=normalize(lightDir/shape.xyz);
    float phase=max(0.,dot(lightDir,ray));
    float silver=forwardLight*(.53*pow(phase,6.)+1.96*pow(phase,24.));
    // Jitter in volume space. Both eyes see the same strata, and a turn of
    // the head cannot drag a screen-space dither pattern across a cloud.
    float jitter=textureLod(volume,(local+stepRay*entry)*.7,0.).g;
    vec3 q=local+stepRay*(entry+ds*(.405+.19*jitter));
    vec3 sum=vec3(0.);
    float trans=1.,hit=exitDistance;
    for(int i=0;i<SAMPLES;i++,q+=delta){
      float rho=baseField(q);
      if(rho<-.23)continue;
      vec3 uv=q*vec3(1.72,1.03,1.31)+3.72*shape.w;
      vec2 details=textureLod(volume,uv-kernel*1.73,0.).rg;
      rho+=.42*(details.r-.52)+.37*(details.g-.48);
      #ifndef LITE
        rho+=.17*(textureLod(volume,uv*2.65+kernel,0.).r-.53);
      #endif
      rho=smoothstep(-.085,.52,rho);
      if(rho<=.001)continue;
      float alpha=1.-exp(-rho*ds*density);
      if(trans>.975)hit=entry+ds*(float(i)+.5);
      // Beer extinction in the direction of the dominant illuminant. The
      // progressively longer steps gather both nearby and cast shadows.
      float depth=max(.0,baseField(q+.081*light)+.11*(details.r+.55*details.g));
      depth+=1.54*max(.0,baseField(q+.295*light));
      #ifndef LITE
        depth+=1.57*max(.0,baseField(q+.575*light));
      #endif
      float direct=exp(-3.86*depth);
      float powder=1.-exp(-2.9*rho);
      float height=smoothstep(-.74,.73,q.y);
      vec3 ambient=skyLight*mix(.245,1.12,height)*(.76+.24*powder);
      vec3 scatter=topLight*vec3(1.14,.91,.71)*(.3+silver*.84);
      vec3 sun=topLight*(direct*(.63+.56*powder)+.22*exp(-.91*depth));
      sun+=scatter*exp(-9.5*depth)*(.5+.5*powder);
      sum+=trans*alpha*(ambient+sun);
      trans*=1.-alpha;
      if(trans<.016)break;
    }
    float opacity=1.-trans;
    if(opacity<.006)discard;
    vec3 color=sum/opacity;
    float haze=1.-exp(-hit*mix(.00055,.0021,wet)*(1.-.61*altitude));
    color=mix(color,air,haze)+vec3(.91,.93,1.)*flash*.35;
    gl_FragColor=vec4(color,opacity*cell.w);
    // The first optically significant sample sets depth for intersecting
    // ridges, rather than the far face of the bounding box.
    vec4 clip=projectionMatrix*viewMatrix*vec4(eye+ray*hit,1.);
    gl_FragDepth=clamp(.5+.5*clip.z/clip.w,.0,1.);
    #include <colorspace_fragment>
  }`,xi=[[-42,550,216,135,194,118],[-56,416,157,94,182,94],[-32,724,272,168,272,128],[-75,665,186,145,244,129],[-68,492,163,141,212,102],[-59,491,78,104,203,85],[-94,696,167,228,197,57],[-137,519,164,188,209,84],[-106,477,135,179,146,58],[-129,698,260,225,227,123],[-153,578,186,137,155,73],[166,439,153,109,188,104],[135,650,213,156,234,105],[116,442,124,111,132,59],[87,633,165,263,297,177],[65,540,165,162,191,98],[59,402,115,100,139,58],[53,714,138,172,223,96],[27,582,181,110,95,44],[-7,501,138,115,105,37],[-21,407,81,81,183,56],[38,612,113,127,122,41]];function h1(e,n){const t=xi.length,o=new To(2,2,2),a=new Qn;a.setAttribute("position",o.attributes.position),a.index=o.index;const s=x=>{const m=new Co(new Float32Array(4*t),4);return a.setAttribute(x,m),m.setUsage(qo)},i=s("centre"),r=s("radii"),c={volume:{value:f1()},air:{value:new oe},skyLight:{value:new oe},topLight:{value:new oe},lightDir:{value:new J},slope:{value:new J},kernel:{value:new J},altitude:{value:0},density:{value:0},wet:{value:0},flash:{value:0},forwardLight:{value:0}},l=new Re({uniforms:c,vertexShader:d1,fragmentShader:u1,transparent:!0,depthWrite:!1,side:ps,defines:n?{LITE:1,SAMPLES:14}:{SAMPLES:32}}),f=new le(a,l);f.frustumCulled=!1,f.renderOrder=-4,e.add(f);const h=xi.map(([x,m,u,w,P,C],b)=>({x:m*Math.sin(x*Math.PI/180),z:-m*Math.cos(x*Math.PI/180),size:[u,C,w],y:P,seed:(b+1)*.618034%1,centre:new J,distance:0}));let v=0,p=0;const y=new oe(1,.416,.128),d=new oe(.031,.049,.107);return function(m,u){if(f.visible=!m.vacuum,!f.visible)return;const w=m.camera.position,P=c,C=ie.smoothstep(w.y,40,260),b=ie.clamp(4.1/m.weight,.79,1.55);v+=m.windVector.x*u*.14,p+=m.windVector.z*u*.14;for(const k of h){const g=k.x+42*Math.sin(v*.018+k.seed)-25,A=k.z+29*Math.sin(p*.026-k.seed)+14,S=k.size[1]*(.93+.07*b);k.centre.set(g,k.y+S*(b-1)*.54,A),k.distance=k.centre.distanceToSquared(w)}h.sort((k,g)=>g.distance-k.distance),h.forEach((k,g)=>{const{x:A,y:S,z:T}=k.centre,q=ie.clamp(.91+m.cloud*.08-m.mist*.34,0,1);i.setXYZW(g,A,S,T,q),r.setXYZW(g,k.size[0],k.size[1]*b,k.size[2],k.seed)}),a.instanceCount=t,i.needsUpdate=r.needsUpdate=!0;const z=1-m.day,M=z*m.planetGlow;P.air.value.copy(m.fogColor).lerp(d,.072*(1-m.dusk)),P.wet.value=Math.max(m.mist,m.rain),P.altitude.value=C,P.density.value=.042+.014*m.cloud,P.kernel.value.set(-v*.008,61e-5*m.time,-p*.009),P.slope.value.copy(m.down).multiplyScalar(.55),P.skyLight.value.setRGB(.3,.47,.73).multiplyScalar(.82).lerp(d,z),P.skyLight.value.lerp(y,.13*m.dusk),P.topLight.value.copy(m.starTint).lerp(y,m.dusk).multiplyScalar((1.42*m.direct+1.31*m.dusk)*m.sunlight),P.topLight.value.r+=.56*M,P.topLight.value.g+=.3*M,P.topLight.value.b+=.16*M,P.lightDir.value.copy(m.direct+m.dusk>M*.65?m.sun:m.reflectedDir),P.forwardLight.value=.67+.31*m.dusk,P.flash.value=m.flash}}const st=J,{smoothstep:Io,lerp:p1}=ie,tn=900,on=92;function vr(e){let n=e|0;return()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296}const m1=()=>({sunDir:{value:new st},planetDir:{value:new st},sunColor:{value:new oe},planetColor:{value:new oe},ambient:{value:new oe},haze:{value:new oe},flash:{value:0},flashAt:{value:new st},storm:{value:0},clock:{value:0}});function v1(){const e=vr(13942),n=256,t=16,o=Float32Array.from({length:t*t*2},()=>.06+.88*e()),a=new Uint8ClampedArray(n*n*4),s=new Float32Array(n*n);for(let c=0;c<n;c++)for(let l=0;l<n;l++){const f=l*t/n,h=c*t/n,v=Math.floor(f),p=Math.floor(h);let y=2;for(let d=p-1;d<=p+1;d++)for(let x=v-1;x<=v+1;x++){const m=2*((x&t-1)+(d&t-1)*t),u=x+o[m]-f,w=d+o[m+1]-h;y=Math.min(y,u*u+w*w)}s[l+c*n]=Math.exp(-y*3.4)}const i=(c,l)=>s[(c&n-1)+(l&n-1)*n];for(let c=0;c<n;c++)for(let l=0;l<n;l++){const f=4*(l+c*n);a[f]=255*i(l,c),a[f+1]=127+395*(i(l-1,c)-i(l+1,c)),a[f+2]=127+395*(i(l,c-1)-i(l,c+1)),a[f+3]=255}const r=new po(new Uint8Array(a.buffer),n,n);return r.wrapS=r.wrapT=mo,r.minFilter=to,r.magFilter=qt,r.generateMipmaps=!0,r.needsUpdate=!0,r}const g1=`
  attribute vec4 puff; // centre, radius
  attribute vec4 tone; // opacity, height in the cloud, seed, spin
  varying vec2 q; varying vec4 t; varying vec3 world,right,up;
  void main(){
    q=position.xy*2.;t=tone;
    // Orthonormal tangents on the upper hemisphere. Unlike the axes of the
    // display, these do not rotate when the viewer rolls their head in VR.
    vec3 v=normalize(puff.xyz-cameraPosition);
    float inv=1./max(.001,1.+v.y);
    vec3 x=vec3(1.-v.x*v.x*inv,-v.x,-v.x*v.z*inv);
    vec3 y=vec3(-v.x*v.z*inv,-v.z,1.-v.z*v.z*inv);
    world=puff.xyz+(x*q.x+y*q.y)*puff.w;
    float a=tone.w,c=cos(a),s=sin(a);
    right=x*c-y*s;
    up=x*s+y*c;
    q=mat2(c,s,-s,c)*q;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`,x1=`
  varying vec2 q; varying vec4 t; varying vec3 world,right,up;
  uniform vec3 sunDir,planetDir,sunColor,planetColor,ambient,haze,flashAt;
  uniform sampler2D cells;
  uniform float flash,storm,clock;
  void main(){
    float r=length(q);
    if(r>1.)discard;
    vec2 uv=q*.108+vec2(.32,.83)*t.z;
    vec3 coarse=texture2D(cells,uv+.001*clock).rgb-.5;
    vec3 mid=texture2D(cells,uv*2.43-.0017*clock+.015*coarse.gb).rgb-.5;
    vec3 small=texture2D(cells,uv*6.53+.016*mid.gb).rgb-.5;
    float n=.52*coarse.r+.32*mid.r+.16*small.r;
    float edge=(1.-smoothstep(.3,.95,r-.69*n))*(1.-smoothstep(.83,1.,r));
    float alpha=(1.-exp(-edge*2.67))*t.x;
    if(alpha<.004)discard;
    // Light small billows and the parent tower with the same incident beam.
    vec3 eye=normalize(cameraPosition-world);
    vec2 slope=q+.64*coarse.gb+.41*mid.gb+.24*small.gb;
    vec3 normal=normalize(eye*sqrt(max(.07,1.-r*r))+right*slope.x+up*slope.y);
    float sun=.5+.5*dot(normal,sunDir),oron=.5+.5*dot(normal,planetDir);
    float through=pow(max(0.,-dot(eye,sunDir)),7.)*(1.-edge*.82);
    float lantern=pow(max(0.,-dot(eye,planetDir)),3.)*(1.-.75*edge);
    float lift=smoothstep(-.14,.81,t.y+normal.y*.49+.24*n);
    float shade=mix(.32,1.17,lift)*mix(1.,.58,storm*(1.-t.y*.6));
    vec3 colour=(sunColor*(sun*sun*1.14+through*2.21)+planetColor*(oron*oron+lantern*1.5)+ambient)*shade;
    colour+=sunColor*.36*sun*(1.-edge)*(1.-.7*storm);
    float bolt=flash*exp(-length(world-flashAt)*.011);
    colour+=vec3(.75,.82,1.)*(bolt*1.6+flash*.12)*(.7+.6*n);
    float d=length(world.xz-cameraPosition.xz);
    colour=mix(colour,haze,smoothstep(150.,480.,d)*.5);
    gl_FragColor=vec4(colour,alpha);
    #include <colorspace_fragment>
  }`,b1=`
  varying vec2 v; varying float fade,seedling;
  uniform vec3 haze,ambient,planetColor,sunColor; uniform float clock,fallRate;
  float hash(float p){return fract(sin(p*127.1)*4378.5);}
  float stripe(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash(i),hash(i+1.),f);}
  void main(){
    float y=v.y;
    float n=.5*stripe(v.x*17.+seedling*9.)+.32*stripe(v.x*51.+seedling*21.)+.18*stripe(v.x*130.);
    float veil=.72+.28*stripe(y*7.+clock*fallRate+stripe(v.x*17.)*5.);
    float a=smoothstep(0.,.28,v.x)*(1.-smoothstep(.72,1.,v.x))*(1.-smoothstep(.86,1.,y))*smoothstep(-.02,.2,y);
    a*=(.24+.9*n)*veil*fade;
    vec3 c=mix(haze,ambient+planetColor*.5+sunColor*.16,.5)*.86;
    gl_FragColor=vec4(c,clamp(a,0.,.62));
    #include <colorspace_fragment>
  }`;function y1(e,n,t){const o=h1(e,n),a=vr(8817),s=n?10:17,i=n?13:22,r=Array.from({length:s},(E,B)=>{const G=B*2.39996,O=95+330*Math.sqrt((B+.5)/s),N=.75+a()*.65;return{x:Math.sin(G)*O,z:Math.cos(G)*O,size:N,threshold:(B*.618+.13)%1,seed:a(),life:0,wet:0,top:0,puffs:Array.from({length:i},(X,K)=>{const Z=K<i*.45?a()*.14:a()**.8,H=(1-Z*.72)*Math.sqrt(a()),Q=a()*6.283;return{x:Math.sin(Q)*H*46*N,z:Math.cos(Q)*H*34*N,h:Z,r:(15+a()*13)*N*(1-.32*Z),seed:a()}})}}),c=Array.from({length:n?44:84},(E,B)=>({u:((B+.5)/(n?44:84)-.5)*900+a()*8,seed:a(),angle:a()*6.283,r:13+a()*7})),l=s*i+c.length,f=new Qt(1,1),h=new Qn;h.index=f.index,h.setAttribute("position",f.attributes.position);const v=new Co(new Float32Array(l*4),4),p=new Co(new Float32Array(l*4),4);v.setUsage(qo),p.setUsage(qo),h.setAttribute("puff",v),h.setAttribute("tone",p);const y=m1(),d=new le(h,new Re({uniforms:{...y,cells:{value:v1()}},vertexShader:g1,fragmentShader:x1,transparent:!0,depthWrite:!1}));d.frustumCulled=!1,d.renderOrder=-2,e.add(d);const x=r.map(E=>{const B=new Qt(1,1,1,1),G={...y,foot:{value:new st},head:{value:new st},across:{value:new st},strength:{value:0},seed:{value:E.seed},fallRate:{value:1}},O=new le(B,new Re({uniforms:G,transparent:!0,depthWrite:!1,side:Se,vertexShader:`uniform vec3 foot,head,across;uniform float strength,seed;varying vec2 v;varying float fade,seedling;
        void main(){v=uv;seedling=seed;vec3 p=mix(foot,head,uv.y)+across*(uv.x-.5)*mix(1.12,.9,uv.y);
        fade=strength;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:b1}));return O.frustumCulled=!1,O.visible=!1,O.renderOrder=-3,e.add(O),{mesh:O,u:G}}),m=new be,u=110,w=new Float32Array(u*18);m.setAttribute("position",new ho(w,3));const P=new Ze({color:15133951,transparent:!0,blending:Ct,depthWrite:!1,side:Se,fog:!1}),C=new le(m,P);C.frustumCulled=!1,C.visible=!1,C.renderOrder=-1,e.add(C);let b=4,z=-99,M=1;const k=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches,g=new st,A=new st,S=new st,T=new st,q=new st,_=new st,I=new st,$=new oe;function L(E,B,G){let O=0;const N=(K,Z,H)=>{if(O>=u)return;T.subVectors(K,G),S.subVectors(Z,K).cross(T).normalize().multiplyScalar(H),[[K,1],[Z,1],[Z,-1],[Z,-1],[K,-1],[K,1]].forEach(([Y,ee],te)=>w.set([Y.x+S.x*ee,Y.y+S.y*ee,Y.z+S.z*ee],O*18+te*3)),O++},X=(K,Z,H,Q,Y)=>{const ee=K.clone(),te=new st;for(let re=1;re<=H;re++){const ve=re/H,Ae=(1-ve)*K.distanceTo(Z)*.1+1;if(te.lerpVectors(K,Z,ve),re<H&&(te.x+=(Math.random()-.5)*Ae,te.y+=(Math.random()-.5)*Ae*.5,te.z+=(Math.random()-.5)*Ae),N(ee,te,Q*(1-.45*ve)),Y&&Math.random()<.27){const Pe=te.clone().addScaledVector(q.subVectors(Z,K),.28);Pe.x+=(Math.random()-.5)*42,Pe.z+=(Math.random()-.5)*42,X(te.clone(),Pe,6,Q*.45,0)}ee.copy(te)}};_.set(B.cx,on+12,B.cz),I.copy(_).addScaledVector(A,(on+10)/Math.max(.4,-A.y)).setY(0),X(_,I,24,.3+T.subVectors(_,G).length()*.0017,1),w.fill(0,O*18),m.attributes.position.needsUpdate=!0,y.flashAt.value.copy(_),z=E.time,M=k?.2:.65+Math.random()*.35,t?.("thunder",Math.hypot(B.cx-G.x,B.cz-G.z)/330)}const D=[];let F=0,V=0,R=!0;const U={bolts:0,flash:0};function j(E,B){if(o(E,B),E.vacuum){d.visible=C.visible=!1;for(const Y of x)Y.mesh.visible=!1;return}const G=E.camera.position,O=y;F+=E.windVector.x*B*.9,V+=E.windVector.z*B*.9,O.clock.value=E.time,O.sunDir.value.copy(E.sun),O.planetDir.value.copy(E.reflectedDir);const N=(E.direct*.95+E.dusk*.85)*Math.min(1.25,E.sunlight);O.sunColor.value.copy(E.starTint).multiplyScalar(N),E.dusk>0&&O.sunColor.value.lerp($.setRGB(1,E.rising?.52:.36,E.rising?.33:.25).multiplyScalar(N),E.dusk*.7),O.planetColor.value.setRGB(1,.66,.42).multiplyScalar(.62*E.planetGlow*(1-E.day*.8)),O.ambient.value.setRGB(.4,.49,.6).multiplyScalar(E.day).add($.setRGB(.022,.03,.06)).add($.setRGB(.2,.075,.13).multiplyScalar(E.dusk)),O.haze.value.copy(E.fogColor),O.storm.value=E.rain,g.copy(E.down).negate(),A.copy(E.down).multiplyScalar(4.6*Math.sqrt(E.weight)).addScaledVector(E.windVector,.33).normalize();const X=fe(4/E.weight,.6,2.2);D.length=0,r.forEach((Y,ee)=>{const te=ie.euclideanModulo(Y.x+F-G.x+tn/2,tn)-tn/2,re=ie.euclideanModulo(Y.z+V-G.z+tn/2,tn)-tn/2,ve=Math.hypot(te,re),Ae=fe((E.cloud-.1)*1.12,0,1),Pe=Io(Ae-Y.threshold*.86,0,.24)*(E.weatherMode==="mist"?.25:1);Y.life=R?Pe:ie.damp(Y.life,Pe,.9,B);const ye=Y.life*(1-Io(ve,350,445));Y.cx=te+G.x,Y.cz=re+G.z;const we=Io(E.front??0,.62,.86);Y.wet=Y.life*(1-Io(ve,330,430))*Io(ve,45,120)*Math.max(E.rain,E.weatherMode==="auto"?we:0);const lt=X*(.4+1.05*Y.life*(.35+.65*Ae))*84*Y.size;Y.top=on+lt;const{mesh:gt,u:oo}=x[ee];if(gt.visible=Y.wet>.02,gt.visible&&(oo.strength.value=Y.wet*(.62+.38*Math.sin(Y.seed*40+E.time*.05)),oo.head.value.set(Y.cx,on+6,Y.cz),oo.foot.value.copy(oo.head.value).addScaledVector(A,(on+10)/Math.max(.35,-A.y)),oo.across.value.set(-re,0,te).normalize().multiplyScalar(68*Y.size),oo.fallRate.value=.55*Math.sqrt(E.weight)),!(ye<.01))for(const Wt of Y.puffs){const Cr=Wt.h*lt;q.set(Y.cx+Wt.x,on+(Wt.x*E.down.x+Wt.z*E.down.z)*.6,Y.cz+Wt.z).addScaledVector(g,Cr),D.push([q.x,q.y,q.z,Wt.r*(.55+.45*Y.life)*(1+.22*(X-1)),ye*p1(.72,.9,E.rain),Wt.h,Wt.seed,Wt.seed*6.28+E.time*.006*(Wt.seed-.5)])}});const K=E.weatherMode==="clear"?.8:1,Z=Math.abs(E.bore??9);if(Z<1.12&&K){const Y=-E.bore*430,ee=(1-Io(Z,.72,1.1))*fe(E.power??1,0,1)*K;for(const te of c){const re=te.angle+E.time*.42,ve=Math.sin(te.u*.013+te.seed)*7,Ae=Math.cos(re)*11,Pe=Math.sin(re)*8,ye=1-Io(Math.abs(te.u),290,440);ye<.02||D.push([Ke.x*(Y+ve+Ae)+Pt.x*te.u,70+Pe,Ke.z*(Y+ve+Ae)+Pt.z*te.u,te.r*1.14,ee*ye*.9,.45+.045*Pe,te.seed,re])}}D.sort((Y,ee)=>(ee[0]-G.x)**2+(ee[1]-G.y)**2+(ee[2]-G.z)**2-(Y[0]-G.x)**2-(Y[1]-G.y)**2-(Y[2]-G.z)**2);for(let Y=0;Y<D.length;Y++){const ee=D[Y];v.setXYZW(Y,ee[0],ee[1],ee[2],ee[3]),p.setXYZW(Y,ee[4],ee[5],ee[6],ee[7])}if(h.instanceCount=D.length,d.visible=D.length>0,v.needsUpdate=p.needsUpdate=!0,E.rain>.5&&E.time>b){const Y=r.filter(ee=>ee.life>.5&&Math.hypot(ee.cx-G.x,ee.cz-G.z)>110&&Math.hypot(ee.cx-G.x,ee.cz-G.z)<360);Y.length&&!R&&(L(E,Y[Math.floor(Math.random()*Y.length)],G),U.bolts++),b=E.time+5+Math.random()*9}const H=E.time-z,Q=H<1.2?M*(Math.exp(-H*7)+(H>.17?.5*Math.exp(-(H-.17)*6):0)):0;U.flash=Q,O.flash.value=Q,C.visible=Q>.03,P.opacity=Math.min(1,Q*1.7),R=!1}return Object.assign(U,{update:j,cells:r})}const Me=J,bi=oe,Po=2.39996323,gr=Math.PI*2,So=(e,n,t)=>new Me(Math.sin(e)*n,t,Math.cos(e)*n);function w1(e,n){const t=new Ko,o=[],a=[];let s=null;const i=t.vertex.bind(t);t.vertex=(...c)=>{const l=i(...c),f=s;return o.push(...f?[f.p.x,f.p.y,f.p.z,f.sign]:[0,0,0,0]),a.push(...f?[f.length,f.seed]:[1,0]),l},e(t,(c,l,f,h,v)=>{s={p:c,sign:l,length:f,seed:h},v(),s=null},n);const r=t.make();return r.setAttribute("anchor",new ae(o,4)),r.setAttribute("thread",new ae(a,2)),r}function M1(e,n,t){const a=new Me(.1,3.9,0);e.stem(new Me(0,-.3,0),new Me(-.55,1.9,.1),a,.2,.1,7031395,t?5:9,t?5:8,.1);for(let i=0;i<5;i++)e.stem(new Me(0,.25,0),So(i*Po,.4,.05),So(i*Po,.75,-.2),.1,.03,7031395,3,4);const s=t?5:7;for(let i=0;i<s;i++){const r=i*Po,c=1.25+.55*(i*.618%1),l=So(r,c,3.95-.12*i).add(new Me(.1,0,0)),f=So(r,c*.62,5.2-.1*i).add(new Me(.1,0,0));e.stem(a,f,l,.085,.02,7031395,t?4:7,5,.14);const h=new ea(a,f,l);for(let v=0;v<(t?3:4);v++){const p=.5+v*.166,y=h.getPoint(p),d=1.05+1.75*((i*7+v*3)*.618%1),x=(i*13+v*5)*.37;for(let m=0;m<2;m++)e.leaf(y,r+m*Math.PI+v,.5,.2,.22,.1,1858133,11001994,.16,2,.3);n(y,1,d,x,()=>{const m=y.clone().setY(y.y-d);e.stem(y,y.clone().lerp(m,.5),m,.009,.006,12178330,1,3);for(const w of[.4,.68])e.stem(y.clone().lerp(m,w),y.clone().lerp(m,w+.02),y.clone().lerp(m,w+.05),.028,.004,16765562,1,4,0,.35);const u=.075+.02*(x%1);e.stem(m.clone().add(new Me(0,.03,0)),m.clone().add(new Me(0,-.05,0)),m.clone().add(new Me(0,-.13,0)),u*.35,u,16748394,3,7,0,.75),e.stem(m.clone().add(new Me(0,-.13,0)),m.clone().add(new Me(0,-.2,0)),m.clone().add(new Me(0,-.27,0)),u,u*.22,16767370,3,7,0,1)})}}}function z1(e,n,t){const o=new Me(0,-.05,0);for(let s=0;s<(t?6:9);s++)e.leaf(o,s*Po,.62-.03*s,.42+.05*s,.45,.12,2375775,7984834,.2,3,.3);e.stem(new Me(0,-.1,0),new Me(0,.1,0),new Me(0,.32,0),.09,.05,5992316,2,6);const a=new Me(0,.3,0);for(let s=0;s<(t?4:6);s++){const i=1.25+1.7*((s*.618+.2)%1),r=s*1.7+.4,c=So(s*Po,.05,0);n(a,-1,i,r,()=>{const l=a.clone().add(c),f=l.clone().add(So(s*Po,.1+.05*s,i));e.stem(l,l.clone().lerp(f,.5),f,.01,.007,8832676,2,3);const h=.1+.05*(s*.37%1)*2,v=[3120276,4882360,8018600][s%3],p=t?5:7,y=t?7:10;let d=null;for(let x=0;x<=p;x++){const m=x/p,u=Math.sin(Math.PI*m**1.35)**.85*h*1.15,w=[],P=new bi(v).lerp(new bi(16761963),(1-m)**2*.9);for(let C=0;C<y;C++){const b=C/y*gr,z=new Me(Math.sin(b),(m-.5)*2,Math.cos(b)).normalize();w.push(e.vertex(f.clone().add(new Me(Math.sin(b)*(u+.002),m*h*4.1,Math.cos(b)*(u+.002))),C%2?P:P.clone().multiplyScalar(.6),0,.5*(1-m)+.12,z))}if(d)for(let C=0;C<y;C++)e.quad(d[C],d[(C+1)%y],w[(C+1)%y],w[C]);d=w}for(let x=0;x<3;x++)e.stem(f,f.clone().add(So(x*2.1,.05,-.09)),f.clone().add(So(x*2.1,.07,-.24)),.009,.003,16769184,2,3,0,.8)})}}const k1=`
  uniform vec3 hang,sway;uniform vec2 breeze;uniform float beat,clock,rise;
  attribute vec4 anchor;attribute vec2 thread;
  vec3 suspend(vec3 p,mat3 rot,vec3 root,float scale,float bend){
    vec3 stemShift=(vec3(breeze.x,0.,breeze.y)*(.013+.009*sin(clock*1.3+root.x))-vec3(sway.x,0.,sway.z)*.9)*bend;
    if(anchor.w==0.)return p+transpose(rot)*stemShift/scale;
    float l=length(p-anchor.xyz),L=thread.x;
    // Free oscillation at sqrt(g/L), with energy supplied by gusts.
    float ph=beat/sqrt(L*scale)+thread.y*6.28+root.x*.7+root.z*.4;
    vec2 w=normalize(breeze+vec2(.001));
    float amp=.028+.011*length(breeze);
    vec3 dir=anchor.w>0.
      ? hang+vec3(breeze.x,0.,breeze.y)*.021
      : vec3(-hang.x*rise,1.,-hang.z*rise)+vec3(breeze.x,0.,breeze.y)*.042;
    dir.xz+=amp*(w*sin(ph)+.45*vec2(-w.y,w.x)*cos(ph*.93));
    dir=normalize(dir);
    // Keep the shape of the pod while the thread turns: move by the centreline.
    float along=abs(p.y-anchor.y);
    vec3 straight=vec3(0.,anchor.w>0.?-1.:1.,0.);
    vec3 local=transpose(rot)*dir;
    vec3 side=p-anchor.xyz-straight*along;
    vec3 v=cross(straight,local);float c=dot(straight,local);
    side=side+cross(v,side)+cross(v,cross(v,side))/(1.+c);
    return anchor.xyz+local*along+side;
  }`;function S1(e,n,t,o){const a={hang:{value:new Me(0,-1,0)},sway:{value:new Me(0,-1,0)},breeze:{value:new Ge},beat:{value:0},clock:{value:0},rise:{value:1},night:{value:0}},s=new Ot({vertexColors:!0,side:Se}),i=new xs({depthPacking:bs,side:Se}),r=u=>w=>{Object.assign(w.uniforms,a),w.vertexShader=k1+`attribute vec2 growth;varying float glow;
`+w.vertexShader.replace("#include <begin_vertex>",`
      float scale=length(instanceMatrix[0].xyz);
      vec3 transformed=suspend(position,mat3(instanceMatrix)/scale,instanceMatrix[3].xyz,scale,growth.x);
      glow=growth.y;`),u||(w.fragmentShader=`varying float glow;uniform float night;
`+w.fragmentShader.replace("#include <normal_fragment_maps>",`
      #include <normal_fragment_maps>
      totalEmissiveRadiance+=diffuseColor.rgb*(glow*mix(.2,1.25,night)+.1*(1.-night));`))};s.onBeforeCompile=r(!1),i.onBeforeCompile=r(!0);let c=t^334515;const l=()=>((c=Math.imul(c,1664525)+1013904223|0)>>>0)/4294967296,f={plumb:[],buoy:[]},h=[],{height:v,path:p,clearance:y,colliders:d,route:x}=n;function m(u,w,P,C){const b=u==="plumb",z=b?1:.35;if(y(w,P)<(b?1.7:.4)||p(w,P)<(b?2.6:1.5)||x.near(w,P)?.d<(b?6:3.4)||ot.some(([,g,A])=>(g-w)**2+(A-P)**2<(b?9:2.6))||d.some(g=>(g.x-w)**2+(g.z-P)**2<(g.r+z+(b?.8:0))**2))return!1;const M=v(w,P);if(Math.abs(v(w+.5,P)-M)>.4||Math.abs(v(w,P+.5)-M)>.4)return!1;const k=l()*gr;return f[u].push(new Je().makeRotationY(k).scale(new Me(C,C,C)).setPosition(w,M,P)),h.push({id:u,position:new Me(w,M+C*(b?3.4:1.9),P),radius:C*(b?1.9:1.1)}),b&&d.push({x:w,z:P,r:.26*C,top:M+4*C}),!0}for(const[u,w,P]of[[-9.6,3.4,.86],[9.6,-7.8,.9],[-22.5,-19.5,1.1],[-26.5,-26,1],[-18,-8.5,1],[-24.6,2.6,1.05],[-39.5,13.2,1.15],[16.5,3.2,1],[70,43,1.1],[-34,46,1]])m("plumb",u,w,P);for(const[u,w,P]of[[-5.6,1.2,.62],[6.2,-3.6,.8],[-4.4,-17,1.05],[-28.5,1.2,1],[-29,11.8,.8],[-38,.6,.95]])m("buoy",u,w,P);for(let u=0;u<(o?26:46);u++){const w=u*Po,P=14+66*Math.sqrt(u/46)+l()*6;m("plumb",Math.sin(w)*P,Math.cos(w)*P,.8+l()*.55)}for(const u of[fo,dn,{x:24,z:44},{x:-36,z:-12},{x:58,z:12},{x:-8,z:32}])for(let w=0;w<(o?5:8);w++){const P=w*Po,C=(u.r??2)+1.6+l()*7;m("buoy",u.x+Math.sin(P)*C,u.z+Math.cos(P)*C,.6+l()*.6)}for(const[u,w]of[["plumb",M1],["buoy",z1]]){const P=w1(w,o),C=f[u],b=new Gt(P,s,Math.max(1,C.length));b.count=C.length,C.forEach((z,M)=>b.setMatrixAt(M,z)),b.customDepthMaterial=i,b.castShadow=b.receiveShadow=!0,b.name=u,b.computeBoundingSphere(),b.boundingSphere.radius+=4,e.add(b)}return{subjects:h,groups:f,update(u,w){a.hang.value.copy(u.hang??u.down).normalize(),a.sway.value.copy(u.sway??u.down),a.breeze.value.set(u.windVector.x,u.windVector.z),a.beat.value+=Math.sqrt(u.weight)*w,a.clock.value=u.time,a.night.value=1-ie.smoothstep(u.day,.07,.8)}}}const yi=(e,n,t)=>Math.min(t,Math.max(n,e)),wi=9.5,xr=42e3,br=.62,A1=1.55,P1=9.5;function T1(e){const n=e.count,t=e.step,o={},a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=Math.min(wi,Math.sqrt(1.2/Math.max(1e-4,Math.abs(e.at(i*t,o).curve))));const s=a.map((i,r)=>{let c=wi;for(let l=-1;l*t<24;l++)c=Math.min(c,a[((r-l)%n+n)%n]);return c});for(let i=2*n;i>=0;i--){const r=i%n,c=(i+1)%n;s[r]=Math.min(s[r],Math.sqrt(s[c]**2+2*br*.8*t))}return s}function C1(e,n){const t=T1(e),o=e.stations,a=e.length,s=11.5,i={s:((n??0)%a+a)%a,v:4,stop:0,dwell:0,at:null,power:0,energy:0,along:0,force:0,accel:0,odometer:0},r=l=>((o[l].s+s-i.s)%a+a)%a;i.stop=o.map((l,f)=>[r(f),f]).sort((l,f)=>l[0]-f[0])[0][1],i.distance=()=>r(i.stop);const c={};return i.step=(l,f)=>{const h=Math.max(1,Math.ceil(f/.02)),v=f/h;for(let p=0;p<h;p++){e.at(i.s-s,c);const y=1/Math.hypot(1,c.grade);if(i.along=(l.x*c.tx+l.z*c.tz+l.y*c.grade)*y,i.dwell>0){i.dwell-=v,i.v=0,i.accel=0,i.power=0,i.force=-i.along,i.dwell<=0&&(i.at=null,i.stop=(i.stop+1)%o.length);continue}let d=r(i.stop);d>a-3&&(d=0);const x=Math.min(t[Math.floor(i.s/e.step)%e.count],Math.sqrt(2*br*Math.max(0,d-.02))+.05),m=.012+.0011*i.v*i.v,u=yi(yi((x-i.v)*2.2,-1.1,.75)-i.along+m,-2.4,Math.min(A1,P1/Math.max(1,i.v)));i.accel=u+i.along-m;const w=i.v;i.v=Math.max(0,i.v+i.accel*v);const P=(w+i.v)*.5*v;i.force=u,i.power=u*i.v*xr,i.energy+=i.power*v,i.s=(i.s+Math.min(P,d))%a,i.odometer+=Math.min(P,d),d-P<.06&&(i.dwell=11,i.at=o[i.stop],i.v=0)}return i},i}const tt=J,En=.62,q1=11.5,L1=[1.2,8,15.2,21.9];function jn(e,n,t,o,a,s,i=!1){const r=[],c=[],l=[],f={},h=Math.max(1,Math.round((a-o)/s)),v=n.length,p=t.map(x=>new oe(x));for(let x=0;x<=h;x++)if(e.at(o+(a-o)*x/h,f),n.forEach(([m,u],w)=>{r.push(f.x-f.tz*m,f.y+u,f.z+f.tx*m);const P=p[w%p.length];c.push(P.r,P.g,P.b)}),x)for(let m=0;m<(i?v:v-1);m++){const u=(x-1)*v+m,w=(x-1)*v+(m+1)%v;l.push(u,w,u+v,w,w+v,u+v)}const y=new be;y.setAttribute("position",new ae(r,3)),y.setAttribute("color",new ae(c,3)),y.setIndex(l);const d=y.toNonIndexed();return d.computeVertexNormals(),y.dispose(),d}function R1(e,n,t){const{route:o}=n,a=o.length,s={},i=new vt({vertexColors:!0,metalness:.72,roughness:.34,side:Se}),r=new vt({vertexColors:!0,roughness:.95,side:Se}),c=(z,M,k=!0)=>{const g=new le(z,M);return g.receiveShadow=!0,g.castShadow=k,e.add(g),g},l=a/10,f=new vt({roughness:.85}),h=new To(1.95,.15,.27),v=new Je,p=new tt,y=new tt(0,1,0),d=new tt,x=new oe;for(let z=0;z<10;z++){const M=z*l,k=(z+1)*l;for(const q of[-1,1]){const _=[[-.045,-.17],[-.018,-.13],[-.018,-.045],[-.04,-.035],[-.04,0],[.04,0],[.04,-.035],[.018,-.045],[.018,-.13],[.045,-.17]].map(([I,$])=>[I+q*En,$]);c(jn(o,_,[6246728,6246728,7824474,9274752,14212576,14212576,9274752,7824474,6246728,6246728],M,k,1.1),i)}c(jn(o,[[-.045,-.17],[-.045,-.045],[.045,-.045],[.045,-.17]],[7166022,10191208,10191208,7166022],M,k,1.1),i);const g=Math.ceil(M/.72),A=Math.floor((k-1e-4)/.72)-g+1,S=new Gt(h,f,A),T=new Gt(new To(.075,.05,.07),i,A*3);for(let q=0;q<A;q++){const _=(g+q)*.72;o.at(_,s),d.set(-s.tx,-s.grade,-s.tz).normalize(),p.set(-s.tz,0,s.tx),y.crossVectors(d,p),v.makeBasis(p,y,d).setPosition(s.x,s.y-.235,s.z),S.setMatrixAt(q,v),S.setColorAt(q,x.setHSL(.065,.2+.08*Math.sin(q*7.1),.24+.05*Math.sin(q*3.7)));for(let I=0;I<3;I++)o.at(_+I*.24,s),T.setMatrixAt(q*3+I,v.setPosition(s.x,s.y-.025,s.z)),T.setColorAt(q*3+I,x.setRGB(.65,.52,.4))}S.receiveShadow=S.castShadow=!0,S.computeBoundingSphere(),T.computeBoundingSphere(),e.add(S,T)}let m=null;const u=[],w=o.count;for(let z=0;z<=w;z++){const M=z<w&&o.at(z*o.step,s).bridge>.35;M&&m===null&&(m=z),!M&&m!==null&&(u.push([m,z]),m=null)}const P=[];let C=0;for(const[z,M]of u)z>C&&P.push([C,z]),C=M;C<w&&P.push([C,w]);const b=[6971227,9667965,10260359,9667965,6971227];for(const[z,M]of P)for(let k=z;k<M;k+=40)c(jn(o,[[-2.7,-1.3],[-1.42,-.27],[0,-.24],[1.42,-.27],[2.7,-1.3]],b,k*o.step,Math.min(M,k+40)*o.step,1.1),r);for(const[z,M]of u){const k=(z-1)*o.step,g=(M+1)*o.step;c(jn(o,[[-1.05,-.32],[1.05,-.32],[1.05,-.46],[.95,-.46],[.95,-1.02],[.78,-1.02],[.78,-.46],[-.78,-.46],[-.78,-1.02],[-.95,-1.02],[-.95,-.46],[-1.05,-.46]],[12894648,12894648,12278059,12278059,10898469,8141602],k,g,1.4,!0),r);const A=Oe(e),S=$e(A,t);for(const _ of[-1,1]){const I=[[-.03,.62],[.03,.62],[.03,.68],[-.03,.68]].map(([$,L])=>[$+_*1.32,L]);c(jn(o,I,[15656921],k,g,1.4,!0),r)}const T=g-k,q=Math.max(1,Math.round(T/7.5));for(let _=0;_<=T;_+=1.9){o.at(k+_,s);for(const I of[-1,1]){const $=s.x-s.tz*I*1.32,L=s.z+s.tx*I*1.32;S.tube(W.white,[$,s.y-.42,L],[$,s.y+.64,L],.026),(_/1.9|0)%4===0&&S.ball(W.lamp,$,s.y+.76,L,.055)}}for(let _=0;_<q;_++){o.at(k+T*(_+.5)/q,s);const I=-s.tz,$=s.tx,L=s.y-1,D=E=>{const B=1.05+Math.max(0,L-n.height(s.x,s.z))*.17,G=s.x+I*E*B,O=s.z+$*E*B;return[G,n.height(G,O)-.3,O]},F=D(-1),V=D(1),R=[s.x-I*.85,L,s.z-$*.85],U=[s.x+I*.85,L,s.z+$*.85];S.tube(W.bone,F,R,.13),S.tube(W.bone,V,U,.13),S.tube(W.steel,[s.x-I*1.1,L,s.z-$*1.1],[s.x+I*1.1,L,s.z+$*1.1],.12);const j=(E,B,G)=>E.map((O,N)=>O+(B[N]-O)*G);L-Math.min(F[1],V[1])>1.5&&(S.tube(W.steel,j(F,R,.2),j(V,U,.86),.045),S.tube(W.steel,j(V,U,.2),j(F,R,.86),.045));for(const E of[F,V])S.cyl(W.steel,E[0],E[1]+.32,E[2],.34,.4,10,.25)}S.finish()}return{runs:u}}function j1(e,n,t,o,a){const{route:s}=n,i={},r=[];for(const c of s.stations){s.at(c.s,i);const l=c.side,f=Oe(e,i.x,i.y,i.z),h=new tt(-i.tz*l,0,i.tx*l),v=new tt(i.tx,0,i.tz);f.rotation.y=Math.atan2(-h.z,h.x);const p=$e(f,t),y=11.2,d=(x,m)=>new tt(x,0,m).applyAxisAngle(new tt(0,1,0),f.rotation.y).add(f.position);p.box(W.bone,3.05,.36,0,3.2,.24,y*2),p.box(W.steel,3.05,-.25,0,3,1.1,y*2-.2),p.box(W.yellow,1.62,.485,0,.13,.015,y*2-.3),p.box(W.orange,1.44,.36,0,.03,.12,y*2),p.box(W.steel,4.95,-.18,0,.62,.4,y*2-.4),p.box(W.bone,4.95,.03,0,.66,.05,y*2-.4);for(const x of[-1,1])p.box(W.steel,3.05,-.18,x*(y+.3),3,.4,.62),p.box(W.bone,3.05,.03,x*(y+.3),3.05,.05,.66);for(let x=-5;x<=5;x++)p.box(W.lamp,1.415,.25,x*2,.02,.04,.7);a.push({x:f.position.x+h.x*3.05,z:f.position.z+h.z*3.05,ux:v.x,uz:v.z,hl:y,hw:1.62,top:i.y+.49},{x:f.position.x+h.x*3.3,z:f.position.z+h.z*3.3,ux:v.x,uz:v.z,hl:y+.63,hw:1.98,top:i.y+.055});for(let x=-12;x<=12;x++){p.box(W.steel,3.18,.482,x*.88,2.83,.005,.014),p.box(W.ink,1.945,.483,x*.88+.22,.275,.005,.33);for(let m=0;m<4;m++)p.box(W.yellow,1.945,.49,x*.88+.11+m*.07,.252,.014,.031);x%3===0&&p.box(W.ice,2.236,.486,x*.88+.22,.025,.009,.52)}p.box(W.steel,3.14,.482,0,.026,.007,21.95);for(let x=-6;x<=6;x++){const m=x*.88;for(let u=-3;u<3;u++){const w=u*.09,P=(u+1)*.09;p.tube(W.steel,[3.05+5.2*Math.sin(w),-1.734+5.2*Math.cos(w),m],[3.05+5.2*Math.sin(P),-1.734+5.2*Math.cos(P),m],.029)}}for(const x of[1.63,4.47])p.box(W.steel,x,3.29,0,.115,.069,11.3),p.box(W.lamp,x,3.25,0,.071,.026,11.2);for(const x of[-1,1]){const m=x*3.6;p.tube(W.white,[4.1,.3,m],[3.6,3.25,m],.09),p.tube(W.steel,[3.8,2.2,m],[2.35,3.42,m],.05),p.cyl(W.orange,4.07,.6,m,.15,.24,12);const u=d(4.05,m);o.push({x:u.x,z:u.z,r:.2,top:i.y+3})}for(let x=-3;x<=3;x++){const m=x*.09;p.box(x===3||x===-3?W.orange:W.white,3.05+5.2*Math.sin(m),-1.66+5.2*Math.cos(m),0,.49,.07,11.4,[0,0,-m])}p.box(W.lamp,3.05,3.33,0,.12,.05,9.6);for(const x of[-1,1]){const m=x*1.7;p.box(W.copper,4.1,.88,m,.5,.07,1.9),p.box(W.copper,4.36,1.2,m,.06,.42,1.9,[0,0,-.16]);for(const w of[-.75,.75])p.box(W.steel,4.12,.66,m+w,.4,.4,.07);const u=d(4.2,m);o.push({x:u.x,z:u.z,r:.5,top:i.y+.92})}p.finish(),ga(f,4.5,2.62,6.1,-Math.PI/2,c.name,["Приливное кольцо","↑ по ходу поезда"],2.1,.62);for(const x of[5.2,7])p.tube(W.steel,[4.62,.4,x],[4.62,3,x],.035);p.finish(),r.push({...c,root:f,right:h,along:v,world:d})}return r}function $1(e,n){if(typeof document>"u")return()=>{};const t=e.root,o=$e(t,n);o.tube(W.steel,[4.3,.4,-6],[4.3,3.7,-6],.07),o.box(W.white,4.3,3.1,-6,.24,1.16,2.2),o.box(W.orange,4.3,3.71,-6,.28,.07,2.24),o.box(W.steel,4.3,2.2,-6,.2,.62,.5),o.finish();const a=document.createElement("canvas");a.width=640,a.height=320;const s=a.getContext("2d"),i=new Ta(a);i.colorSpace=Ca,i.anisotropy=8;const r=new le(new Qt(2.1,1.05),new Ze({map:i,color:14211288}));r.position.set(4.17,3.1,-6),r.rotation.y=-Math.PI/2;const c=Oe(t,4.12,2.44,-6),l=$e(c,n);l.tube(W.white,[0,0,0],[0,-.4,0],.01),l.cyl(W.orange,0,-.42,0,.085,.03,18,.085,[0,0,Math.PI/2]),l.finish(),t.add(r);let f=9*3600,h=9*3600,v=null,p=-9;function y(m,u,w){s.strokeStyle="#24323a",s.fillStyle="#f3ecdc",s.lineWidth=6,s.beginPath(),s.arc(m,142,106,0,7),s.fill(),s.stroke();for(let P=0;P<12;P++)s.save(),s.translate(m,142),s.rotate(P*Math.PI/6),s.fillStyle="#24323a",s.fillRect(-3,-99,6,P%3?10:20),s.restore();for(const[P,C,b,z]of[[u/43200,58,9,"#24323a"],[u/3600,86,6,"#e0662a"]])s.save(),s.translate(m,142),s.rotate(P%1*2*Math.PI),s.fillStyle=z,s.fillRect(-b/2,-C,b,C+13),s.restore();s.fillStyle="#ffdca6",s.font='700 30px "Manrope Variable",sans-serif',s.textAlign="center",s.fillText(w,m,292)}const d={drift:0};return Object.assign((m,u)=>{(v===null||u.elapsed<v)&&(v=u.elapsed,m.time);const w=u.elapsed-v;if(v=u.elapsed,f+=w,h+=w*Math.sqrt(m.weight/4.02),d.drift=(h-f)/60,c.rotation.x=.3*Math.sin(m.time*Math.sqrt(m.weight/.42)),m.time-p<.2)return;p=m.time,s.fillStyle="#17303a",s.fillRect(0,0,640,320),y(165,h,"Маятник"),y(475,f,"Кварц");const P=Math.round(d.drift);s.fillStyle="#8ef3ff",s.font='700 26px "IBM Plex Mono",monospace',s.fillText((P>0?"+":P<0?"−":"±")+Math.abs(P),320,136),s.fillText("мин",320,166),i.needsUpdate=!0},d,{state:d})}function D1(e,n,t){const{route:o,path:a}=n,s={},i=[];let r=null;for(let c=0;c<=o.count;c++)o.at(c*o.step,s),c<o.count&&a(s.x,s.z)<1.1&&s.bridge<.3&&!o.stations.some(f=>Math.abs(f.s-c*o.step)<14)?(r??=[]).push(c*o.step):r&&(i.push(r[r.length>>1]),r=null);return i.map(c=>{o.at(c,s);const l=Oe(e,s.x,s.y,s.z),f=$e(l,t);l.rotation.y=Math.atan2(-s.tx,-s.tz);for(let v=-2;v<=2;v++)for(const p of[-1.02,-.31,.31,1.02])f.box(v%2?8018496:9070409,p,-.05,v*.42,Math.abs(p)>1?.62:.42,.08,.39);const h=[];for(const v of[-1,1]){const p=v*2.3,y=v*1.7,d=n.height(...(x=>[x.x,x.z])(new tt(p,0,y).applyAxisAngle(new tt(0,1,0),l.rotation.y).add(l.position)))-s.y;f.tube(W.white,[p,d-.2,y],[p,d+2.3,y],.05),f.cyl(W.orange,p,d+.35,y,.075,.3,8);for(const x of[-1,1])f.box((x>0,W.white),p,d+2.12,y+v*.03,.86,.12,.03,[0,0,x*.62]);for(const x of[-1,1]){f.cyl(W.ink,p+x*.2,d+1.65,y,.12,.09,14,.12,[Math.PI/2,0,0]);const m=new le(new mt(.085,10,8),new Ze({color:4198408}));m.position.set(p+x*.2,d+1.65,y),l.add(m),h.push([m,x])}}return f.finish(),{s:c,lamps:h,x:s.x,z:s.z}})}function V1(e,n){const t=[];for(const a of[-2.15,2.15])for(const s of[-.55,.55]){const i=Oe(e,0,.34,a+s),r=$e(i,n);for(const c of[-1,1]){r.cyl(W.steel,c*En,0,0,.34,.1,20,.34,[0,0,Math.PI/2]),r.cyl(W.steel,c*(En-.06),0,0,.385,.03,20,.385,[0,0,Math.PI/2]),r.cyl(W.orange,c*(En+.055),0,0,.1,.03,12,.1,[0,0,Math.PI/2]);for(let l=0;l<5;l++)r.at(c*(En+.055),0,0,[l*1.257,0,0],()=>r.box(W.bone,0,.18,0,.02,.18,.045))}r.cyl(W.copper,0,0,0,.21,.09,14,.21,[0,0,Math.PI/2]),r.cyl(W.ink,0,0,0,.05,1.2,8,.05,[0,0,Math.PI/2]),r.finish(),t.push(i)}const o=$e(e,n);for(const a of[-2.15,2.15]){for(const s of[-1,1])o.box(W.steel,s*.83,.4,a,.09,.2,1.75),o.box(W.ink,s*.83,.58,a,.12,.2,.4);o.box(W.steel,0,.55,a,1.5,.14,.5)}return o.finish(),t}function _1(e,n,t,o){const a=$e(e,n),s=o/2;a.box(W.ink,0,.68,0,1.9,.16,o),a.box(W.steel,0,.58,0,.5,.2,o+.5),a.finish();const i=Oe(e,0,0,0),r=$e(i,n),c=1.17,l=.82;r.box(9138005,0,l-.04,0,2.3,.08,o-.1);for(let d=-5;d<=5;d++)r.box(W.ink,d*.207,l+.001,0,.009,.003,o-.13);for(const d of[-1,1]){r.box(W.steel,d*.56,l+.006,0,.086,.015,o-.12);for(let x=-7;x<=7;x++)r.box(W.ice,d*.56,l+.016,x*.43,.028,.009,.18);for(const[x,m]of[[-s+.05,-.7],[.7,s-.05]]){const u=(x+m)/2,w=m-x;r.box(W.white,d*c,l+.37,u,.07,.74,w),r.box(W.orange,d*(c+.006),l+.62,u,.075,.13,w),r.box(W.steel,d*(c+.003),l+.02,u,.08,.1,w),r.box(W.bone,d*c,l+.77,u,.13,.05,w),r.box(W.copper,d*.86,l+.42,u,.48,.08,w-.35),r.box(W.copper,d*1.06,l+.72,u,.06,.4,w-.35),r.box(W.steel,d*.82,l+.2,u,.3,.4,w-.6)}for(let x=0;x<=6;x++){const m=-s+.08+x*(o-.16)/6;Math.abs(m)<.3||r.tube(W.white,[d*c,l+.7,m],[d*c,2.42,m],.035)}r.box(W.white,d*c,2.45,0,.1,.1,o),r.box(W.lamp,d*(c-.07),2.38,0,.03,.025,o-.4);for(const x of[-.7,.7])r.box(W.orange,d*c,1.62,x,.1,1.62,.08),r.box(W.ice,d*(c-.05),1.7,x*.93,.02,.5,.02)}const f=(d,x)=>{let m=null;for(let u=0;u<=10;u++){const w=Math.PI*u/10,P=[-c*Math.cos(w),2.45+.82*Math.sin(w),d];m&&r.tube(W.white,m,P,x),m=P}};for(let d=0;d<=6;d++)f(-s+.08+d*(o-.16)/6,d%6?.026:.045);r.box(W.white,0,3.27,0,.07,.04,o-.2);for(const d of[-s+.06,s-.06]){for(const x of[-1,1])r.box(W.white,x*.83,l+.82,d,.66,1.64,.07);r.box(W.white,0,2.46,d,2.3,.1,.08),r.box(W.ink,0,1.62,d*1.03,.95,1.55,.12)}r.finish();const h=new le(new be,t),v=[],p=[];for(let d=0;d<=16;d++)for(const x of[-s+.1,s-.1]){const m=Math.PI*d/16;if(v.push(-c*Math.cos(m),2.46+.82*Math.sin(m),x),d){const u=v.length/3-1;x>0&&p.push(u-3,u-1,u-2,u-1,u,u-2)}}h.geometry.setAttribute("position",new ae(v,3)),h.geometry.setIndex(p),h.geometry.computeVertexNormals(),i.add(h);const y=[];for(let d=0;d<8;d++){const x=d%4===1||d%4===2?0:1,m=(d-3.5)*(o-1)/8,u=Oe(i,x?0:d%2?.42:-.42,x?3.24:3.1,m),w=$e(u,n);x?(w.tube(W.steel,[0,0,0],[0,-.26,0],.008),w.cyl(W.orange,0,-.28,0,.062,.05,12,.02),w.ball(W.lamp,0,-.325,0,.04)):(w.tube(W.copper,[0,0,0],[0,-.42,0],.012),w.ring(W.white,0,-.51,0,.08,.014,[0,Math.PI/2,0],14)),w.finish(),y.push(u)}return{body:i,hung:y}}function I1(e,n,t){const o=Oe(e),a=$e(o,n),s=new $s;s.moveTo(3.05,.5),s.lineTo(3.05,2.86),s.lineTo(-.9,2.86),s.quadraticCurveTo(-1.9,2.8,-2.5,2.02),s.quadraticCurveTo(-3.15,1.55,-3.3,.95),s.lineTo(-3.1,.5),s.closePath();const i=new Ds(s,{depth:1.86,bevelEnabled:!0,bevelThickness:.2,bevelSize:.12,bevelSegments:3,curveSegments:9});i.translate(0,0,-.93).rotateY(-Math.PI/2),a.add(W.white,i);const r=new $s;r.moveTo(-1.12,2.8),r.quadraticCurveTo(-1.95,2.72,-2.52,2.06),r.lineTo(-2.1,1.98),r.lineTo(-1.1,2.05),r.closePath(),a.add(W.ink,new Ds(r,{depth:2,bevelEnabled:!0,bevelThickness:.14,bevelSize:.14,bevelSegments:2}).translate(0,0,-1).rotateY(-Math.PI/2));for(const c of[-1,1]){a.box(W.orange,c*1.135,1.42,.35,.03,.24,5.2),a.box(W.copper,c*1.135,1.24,.35,.03,.06,5.2),a.box(W.ink,c*1.135,2.2,1.2,.03,.52,2.7);for(let l=0;l<4;l++)a.box(W.lamp,c*1.15,2.2,.25+l*.63,.02,.34,.46);for(let l=0;l<7;l++)a.box(W.steel,c*1.14,.86,0+l*.32,.03,.36,.2);a.cyl(t?W.lamp:W.red,c*.74,1.2,-3.27,.15,.08,18,.15,[Math.PI/2-.35,0,0]),a.cyl(W.ice,c*.42,1.2,-3.31,.08,.06,14,.08,[Math.PI/2-.35,0,0])}a.box(W.orange,0,.92,-3.36,1.9,.14,.1),a.box(W.steel,0,.52,-3.2,2,.3,.3),a.box(W.steel,0,2.99,.9,1.1,.13,2.6);for(let c=0;c<5;c++)a.box(W.ink,0,3.07,0+c*.45,.9,.03,.22);return a.box(W.ink,0,1.75,3.1,.95,1.6,.12),a.finish(),{body:o,hung:[]}}function E1(e,n,t,o,a,s){const{route:i}=n,r=[],{runs:c}=R1(e,n,t),l=j1(e,n,t,o,r),f=l.find(j=>j.name==="Долина"),h=$1(f,t),v=D1(e,n,t),p=C1(i,f.s-62),y=new ya({color:13625842,transparent:!0,opacity:.12,shininess:140,specular:16777215,side:Se,depthWrite:!1}),d=L1.map((j,E)=>{const B=Oe(e),G=E===0||E===3;B.matrixAutoUpdate=!0;const O=G&&E===3?Oe(B,0,0,0,Math.PI):B,N=V1(B,t),X=G?I1(O,t,E===0):_1(B,t,y,7);return{root:B,offset:j,sets:N,...X,cab:G,flip:G&&E===3?-1:1,roll:{length:1.15,angle:0,rate:0,damping:1.5},swing:X.hung.map((K,Z)=>({side:{length:.33+.03*(Z%3),angle:0,rate:0,damping:.5},fore:{length:.35+.03*(Z%2),angle:0,rate:0,damping:.5}})),bumpers:[-2.6,-.9,.9,2.6].map(K=>{const Z={x:0,z:0,r:1.12,top:0,l:K};return o.push(Z),Z})}}),x=a?null:new Or(16769197,0,48,.42,.7,1.1);x&&(d[0].root.add(x,x.target),x.position.set(0,1.3,-3.6),x.target.position.set(0,.2,-20));const m=new le(new Wr(2.1,9,24,1,!0).translate(0,-4.5,0).rotateX(Math.PI/2),new Re({transparent:!0,depthWrite:!1,blending:Ct,side:Se,uniforms:{power:{value:0}},vertexShader:"varying float f;void main(){f=clamp(-position.z/9.,0.,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying float f;uniform float power;void main(){gl_FragColor=vec4(1.,.8,.5,power*.12*pow(1.-f,2.));}"}));m.position.set(0,1.22,-3.35),d[0].root.add(m);const u={},w={},P={},C=new tt,b=new tt,z=new tt,M=new Je,k=new tt,g=new tt;let A=!0,S=null;const T={drive:p,stations:l,decks:r,cars:d,gates:v,runs:c,clock:h,riding:!1,nearest:1/0,tilt:0,route:i};function q(j,E,B){let G=-1/0;for(const N of r){const X=j-N.x,K=E-N.z;N.top<=B+.62&&Math.abs(X*N.ux+K*N.uz)<N.hl&&Math.abs(K*N.ux-X*N.uz)<N.hw&&(G=Math.max(G,N.top))}const O=i.near(j,E);return O&&O.bridge>.3&&O.d<1.3&&O.y-.2<=B+.62&&(G=Math.max(G,O.y-.2)),G}function _(j,E,B){const G=p.s-j.offset;i.at(G+2.15,u),i.at(G-2.15,w),i.at(G,P),C.set(u.x-w.x,u.y-w.y,u.z-w.z).normalize(),b.set(-C.z,0,C.x).normalize(),z.crossVectors(b,C),k.set((u.x+w.x)/2,(u.y+w.y)/2,(u.z+w.z)/2),M.makeBasis(b,z,C.negate()),j.root.quaternion.setFromRotationMatrix(M),j.root.position.copy(k),C.negate();const O=E.accel,N=O.x*b.x+O.z*b.z-p.v*p.v*P.curve,X=-O.y;A&&(j.roll.angle=fe(Math.atan2(N,X),-.27,.27)),va(j.roll,X,N,B);const K=fe(j.roll.angle,-.27,.27);K!==j.roll.angle&&(j.roll.angle=K,j.roll.rate*=.4);const Z=j.cab?j.roll.angle*.35:j.roll.angle;j.body.rotation.z=Z*j.flip;const H=2.05;j.body.position.set(H*Math.sin(Z)*j.flip,H*(1-Math.cos(Z)),0),j.yaw=Math.atan2(C.x,-C.z);const Q=O.x*C.x+O.y*C.y+O.z*C.z-p.accel;j.hung.forEach((Y,ee)=>{const{side:te,fore:re}=j.swing[ee];A&&(te.angle=Math.atan2(N,X),re.angle=Math.atan2(Q,X)),va(te,X,N,B),va(re,X,Q,B),Y.rotation.set(fe(re.angle,-1,1),0,fe(te.angle-Z,-1,1))});for(const Y of j.bumpers)Y.x=k.x-C.x*Y.l,Y.z=k.z-C.z*Y.l,Y.top=k.y+3;for(const Y of j.sets)Y.rotation.x=-(p.odometer/.34);j.root.updateMatrixWorld()}function I(j,E,B){const G=p.at;p.step(j.accel,E);for(const X of d)_(X,j,E);p.at&&!G&&s?.("brake",$(j)),!p.at&&G&&s?.("horn",$(j)),A=!1;const O=i.at(p.s-q1,P);T.tilt=Math.atan2(j.accel.x*O.tx+j.accel.z*O.tz,-j.accel.y)-Math.atan(O.grade),T.nearest=$(j);for(const X of v){const K=((X.s-p.s)%i.length+i.length)%i.length,Z=((p.s-X.s)%i.length+i.length)%i.length,H=K<48||Z<27;H&&!X.on&&Math.hypot(j.camera.position.x-X.x,j.camera.position.z-X.z)<60&&s?.("bell",Math.hypot(j.camera.position.x-X.x,j.camera.position.z-X.z)),X.on=H;for(const[Q,Y]of X.lamps)Q.material.color.setHex(H&&Math.sin(j.time*5)*Y>0?16726556:4198408)}const N=1-j.day;x&&(x.intensity=N*150),m.material.uniforms.power.value=.15+N,h(j,B)}const $=j=>{let E=1/0;for(const B of d)E=Math.min(E,B.root.position.distanceTo(j.camera.position));return E},L=new tt;function D(j,E){const{car:B}=S;if(S.yaw!==null){let K=B.yaw-S.yaw;K-=Math.round(K/(2*Math.PI))*2*Math.PI,j.yaw+=K}S.yaw=B.yaw;const{x:G,z:O}=j.intent(),N=j.yaw-B.yaw,X=Math.max(1,Math.hypot(G,O));L.x=fe(L.x+(Math.sin(N)*O+Math.cos(N)*G)/X*1.7*E,-.5,.5),L.z=fe(L.z-(Math.cos(N)*O-Math.sin(N)*G)/X*1.7*E,-2.85,2.85),j.pos.copy(L),B.body.localToWorld(j.pos),j.vel.set(0,0,0)}function F(j,E=d[1]){S={car:E,yaw:null},L.set(0,.84,.9),j.pos.copy(L),E.body.localToWorld(j.pos),j.yaw=E.yaw+.5,j.pitch=.06,j.ride=B=>D(j,B),j.onLeave=()=>{S=null,T.riding=!1},T.riding=!0,p.odometer}function V(j){if(!p.at)return!1;const E=l.find(G=>G.s===p.at.s),B=fe(L.z*-1+(p.s-S.car.offset-E.s),-9,9);return g.copy(E.root.position).addScaledVector(E.right,2.7).addScaledVector(E.along,B),j.dismount(),j.pos.set(g.x,E.root.position.y+.49,g.z),!0}function R(j){if(S)return p.at?{label:"Выйти · "+p.at.name,act:()=>V(j)}:null;if(!p.at||p.dwell<.6)return null;const E=l.find(N=>N.s===p.at.s);k.subVectors(j.pos,E.root.position);const B=k.dot(E.right),G=Math.abs(k.dot(E.along));if(B<.9||B>5.6||G>12.5)return null;let O=d[1];return j.pos.distanceTo(d[2].root.position)<j.pos.distanceTo(d[1].root.position)&&(O=d[2]),{label:"Сесть в поезд",act:()=>F(j,O)}}return Object.assign(T,{update:I,deckAt:q,prompt:R,board:F,leave:V,kilowatts:()=>p.power/1e3,mass:xr,get rider(){return S}})}function F1(e,n,t,o){const{water:a}=t,s=Qi(e,t.low,!0),i=e.getContext(),r=Math.min(i.getParameter(i.MAX_TEXTURE_SIZE),i.getParameter(i.MAX_RENDERBUFFER_SIZE),...i.getParameter(i.MAX_VIEWPORT_DIMS)),c=new Xo(o.framebufferWidth,o.framebufferHeight);c.texture.colorSpace=e.outputColorSpace,c.isXRRenderTarget=!0,c.scissorTest=!0;const l=new Xo(1,1,{colorSpace:Ca}),f=new Aa,h=new qi(-1,1,1,-1,0,1),v=new le(new Qt(2,2),new Ze({map:l.texture,depthTest:!1,depthWrite:!1}));f.add(v);const p=[];function y(m,u,w){p.length=m.length,m.forEach((P,C)=>{const b=p[C]??=new wn;b.layers.enable(3),b.matrix.fromArray(P.transform.matrix).premultiply(u),b.matrix.decompose(b.position,b.quaternion,b.scale),b.updateMatrixWorld(),b.projectionMatrix.fromArray(P.projectionMatrix),b.projectionMatrixInverse.copy(b.projectionMatrix).invert();const z=o.getViewport(P);b.viewport??=new lo,b.viewport.set(z.x,z.y,z.width,z.height);const M=Math.min(w/100,r/z.width,r/z.height);b.width=Math.round(z.width*M),b.height=Math.round(z.height*M)})}function d(m=n,u=t.state){e.setRenderTargetFramebuffer(c,o.framebuffer);try{for(const w of p){m===n&&a.reflect(w,!0);const P=w.viewport;if(c.viewport.copy(P),c.scissor.copy(P),s){s.draw(m,w,u,c),e.shadowMap.autoUpdate=!1;continue}const C=w.width!==P.z||w.height!==P.w;C&&l.setSize(w.width,w.height),e.setRenderTarget(C?l:c),e.render(m,w),e.shadowMap.autoUpdate=!1,C&&(e.setRenderTarget(c),e.render(f,h))}}finally{e.setRenderTarget(null),e.shadowMap.autoUpdate=!0}}function x(){e.setRenderTarget(null),s?.dispose(),l.dispose(),v.geometry.dispose(),v.material.dispose(),e.properties.remove(c)}return{prepare:y,draw:d,eyes:p,dispose:x}}function U1(e,n){const t=new be,o=new ho(new Float32Array(243),3);t.setAttribute("position",o);const a=new Nr(t,new Di);a.frustumCulled=!1;const s=new le(new Hr(.19,.25,40),new Ze({side:Se}));s.rotation.x=-Math.PI/2;const i=document.createElement("canvas");i.width=1024,i.height=104;const r=i.getContext("2d"),c=new Ta(i);c.colorSpace=Ca;const l=new le(new Qt(1.52,.154),new Ze({map:c,transparent:!0,depthTest:!1,depthWrite:!1}));l.renderOrder=1e4;for(const w of[a,s,l])w.layers.set(3),w.visible=!1,e.add(w);const f=new J,h=new J,v=new Je;function p(w,P){if(a.visible=s.visible=!1,!w||n.ride)return!1;v.fromArray(w.transform.matrix).premultiply(P),f.setFromMatrixPosition(v),h.set(0,0,-1).transformDirection(v).multiplyScalar(.19),a.visible=!0;let C=!1;for(let b=0;b<=80;b++){const z=n.under(f.x,f.z,f.y);if(o.setXYZ(b,f.x,f.y,f.z),t.setDrawRange(0,b+1),f.y<=z){C=n.canLand(f.x,z,f.z),s.visible=!0,s.position.set(f.x,z+.045,f.z);break}f.add(h),h.y-=.0026}return o.needsUpdate=!0,a.material.color.set(C?6356959:16741201),s.material.color.copy(a.material.color),C}function y(){const{x:w,y:P,z:C}=s.position;n.landAt(w,P-.045,C),a.visible=s.visible=!1}let d=0;function x(w){r.clearRect(0,0,1024,104),r.fillStyle="#081923e0",r.beginPath(),r.roundRect(4,4,1016,96,48),r.fill(),r.fillStyle="#fff2d6",r.font="600 36px system-ui",r.textAlign="center",r.textBaseline="middle",r.fillText(w,512,52,952),c.needsUpdate=!0,d=performance.now()+3200}function m(w){l.visible=performance.now()<d,l.quaternion.copy(w.quaternion),l.position.set(0,-.52,-1.9).applyQuaternion(w.quaternion).add(w.position)}function u(){d=0,a.visible=s.visible=l.visible=!1}return{aim:p,land:y,notice:x,update:m,hide:u,placeBanner(w){w.add(l)}}}const yr="vr_worlds.eyra.vr",yo=[100,125,80],ha=e=>document.querySelector(e);function B1(){const e=Number(new URLSearchParams(location.search).get("vr"));if(yo.includes(e))return e;try{const n=Number(localStorage.getItem(yr));if(yo.includes(n))return n}catch{}return 100}function G1(e,n){const t=XRWebGLLayer.getNativeFramebufferScaleFactor?.(e)||1,o={alpha:!1,depth:!0,antialias:!0,ignoreDepthValues:!0};try{return new XRWebGLLayer(e,n,{...o,framebufferScaleFactor:t})}catch(a){if(t<=1)throw a;return new XRWebGLLayer(e,n,o)}}function O1(e,n,t,o,a,s){const{walker:i,camera:r}=e,c=ha("#vr-enter"),l=ha("#vr-status"),f=ha("#vr-size"),h=new Je,v=new Je,p=new J,y=new J,d=ha("#vr-orbit"),x=new J;let m=0;const u={orbit:!1,session:null,scale:B1(),eyes:[],notice:S,track:F,render:V};let w,P,C,b,z,M,k,g="",A=!1;function S(U){u.session&&C?.notice(U)}function T(U,j=!0){if(u.scale=U,document.querySelectorAll("[data-vr-scale]").forEach(E=>{const B=Number(E.dataset.vrScale)===U;E.classList.toggle("selected",B),E.setAttribute("aria-pressed",String(B)),E.onclick=()=>T(Number(E.dataset.vrScale))}),f.textContent=U===100?"Размер, который передаёт шлем.":U>100?"Суперсэмплинг для мелких деталей.":"Меньше нагрузка на видеокарту.",j)try{localStorage.setItem(yr,String(U))}catch{}}T(u.scale,!1);function q(){n.release(),b=null,M=k=!1,z=new WeakMap,C?.hide()}function _(U){U===u.session&&(q(),u.orbit&&$(),w?.dispose(),u.session=w=P=null,u.eyes=[],document.body.classList.remove("immersive"),g&&(f.textContent="Последний сеанс · "+g),s(!0))}async function I(U){try{await U.end()}catch{}_(U)}function $(){e.voyage.stop(),u.orbit=!1,k=!1,C?.placeBanner(o),C?.hide()}async function L(U=!1){if(A||u.session)return;A=d.disabled=c.disabled=!0,l.textContent="";let j;try{j=await navigator.xr.requestSession("immersive-vr",{requiredFeatures:["local-floor"]}),u.session=j,j.addEventListener("end",()=>_(j),{once:!0}),s(!1),q();const E=t.getContext();if(await E.makeXRCompatible?.(),u.session!==j)return;if(E.isContextLost())throw Error("Потеряно соединение с видеокартой.");const B=await j.requestReferenceSpace("local-floor");if(u.session!==j)return;P=B;const G=G1(j,E);j.updateRenderState({baseLayer:G,depthNear:r.near,depthFar:r.far}),w=F1(t,o,e,G),u.eyes=w.eyes,C??=U1(o,i),U&&(u.orbit=!0,m=0,x.set(0,0,0),e.voyage.start("orbit",0,!0),C.placeBanner(e.voyage.orbitScene())),g="",P.addEventListener("reset",q),j.addEventListener("visibilitychange",q),j.addEventListener("inputsourceschange",O=>{O.removed.includes(b)&&(b=null)}),j.addEventListener("selectstart",O=>{b=O.inputSource}),j.addEventListener("selectend",O=>{O.inputSource===b&&(b=null)}),j.addEventListener("select",O=>{u.orbit||u.session!==j||!k||j.visibilityState!=="visible"||C.aim(O.frame.getPose(O.inputSource.targetRaySpace,P),h)&&(C.land(),k=!1,e.started=!0)}),n.close(),document.body.classList.add("immersive"),j.requestAnimationFrame(R)}catch(E){j&&await I(j),l.textContent=E.name==="NotAllowedError"?"Браузер не дал доступ к шлему.":"Не удалось войти в VR. Проверьте подключение шлема и SteamVR. "+E.message}finally{A=d.disabled=c.disabled=!1}}c.onclick=()=>L(),d.onclick=()=>L(!0),(!navigator.xr?.requestSession||!window.XRWebGLLayer)&&(d.disabled=c.disabled=!0,l.textContent=isSecureContext?"В этом браузере WebXR недоступен. Для прогулки на экране закройте меню.":"Для WebXR откройте мир по HTTPS или через localhost.");function D(U){const j=U.transform.matrix,E=Math.atan2(-j[8],j[10]),B=Math.sin(E),G=Math.cos(E);i.stick.x=i.stick.y=0;for(const O of u.session.inputSources){const N=O.gamepad;if(!N||N.mapping!=="xr-standard")continue;const X=O.handedness==="left",K=N.axes.length>=4?2:0,Z=N.axes[K]||0,H=N.axes[K+1]||0;if(X){const te=Math.hypot(Z,H);if(te>.16&&!u.orbit){const re=.72*(Math.min(1,te)-.16)/(.84*te);i.stick.x=(Z*G-H*B)*re,i.stick.y=(Z*B+H*G)*re,e.started=!0}}else if(O.handedness==="right"&&(Math.abs(Z)<.35&&(M=!1),!M&&Math.abs(Z)>.68)){if(M=!0,k){y.set(j[12],0,j[14]).applyMatrix4(h);const te=u.orbit?x:i.pos;te.x=y.x,te.z=y.z}k=!1,u.orbit?m+=Math.sign(Z)*Math.PI/6:i.yaw+=Math.sign(Z)*Math.PI/6}const Q=z.get(O)??[],Y=N.buttons.map(te=>te.pressed),ee=te=>Y[te]&&!Q[te];if(u.orbit){!X&&ee(3)&&T(yo[(yo.indexOf(u.scale)+1)%yo.length]),!X&&ee(4)&&e.voyage.hold(),!X&&ee(5)&&$(),z.set(O,Y);continue}if(ee(1)&&n.act(X?"throw":"phase"),X&&ee(3)&&n.act("tide"),!X&&ee(3)&&T(yo[(yo.indexOf(u.scale)+1)%yo.length]),ee(4)){const te=e.rail.riding;n.act(X?"use":"jump"),te!==e.rail.riding&&(k=!1)}ee(5)&&(n.act(X?"pause":"home"),X||(k=!1)),z.set(O,Y)}}function F(U,j){const E=U.transform.position;k||(p.set(E.x,0,E.z),k=!0),h.makeRotationY(u.orbit?-m:-i.yaw),y.copy(p).applyMatrix4(h).negate().add(u.orbit?x:i.pos),h.setPosition(y),v.fromArray(U.transform.matrix).premultiply(h),v.decompose(r.position,r.quaternion,r.scale),r.updateMatrixWorld(),w.prepare(U.views,h,u.scale),C.aim(b&&!u.orbit?j.getPose(b.targetRaySpace,P):null,h);const B=u.eyes.map(O=>O.width+"×"+O.height+" → "+O.viewport.z+"×"+O.viewport.w),G=u.scale+"% · "+[...new Set(B)].join(" / ")+" на глаз";g!==G&&(g=G,S(G))}function V(){C.update(r),u.orbit?e.voyage.space(t,null,e.state,w):w.draw()}function R(U,j){const E=j.session;if(E===u.session)try{const B=E.visibilityState==="visible"&&j.getViewerPose(P);B?.views.length?(D(B),a(U,B,j)):q(),E.requestAnimationFrame(R)}catch(B){console.error(B),I(E).then(()=>n.notify("Сеанс VR прерван. "+B.message))}}return u}const Rs=document.querySelector("#world"),rt=new URLSearchParams(location.search),Jn=rt.get("quality")==="ultra",De=rt.get("quality")==="low"||!rt.has("quality")&&Math.min(innerWidth,innerHeight)<700,wr=Rs.getContext("webgl2",{antialias:!De,powerPreference:"high-performance",alpha:!1});if(!wr)throw new Error("Для Сферы нужен WebGL 2. Включите аппаратное ускорение браузера и обновите страницу.");const eo=new Xr({canvas:Rs,context:wr,antialias:!De});eo.shadowMap.enabled=!0;eo.shadowMap.type=Yr;const Ve=new Aa,Kt=new wn(67,1,.055,1500),Be={...oa};rt.has("seed")&&/^\d{1,9}$/.test(rt.get("seed"))&&(Be.seed=Number(rt.get("seed")));const uo=Ms(),Ha=rt.get("sky");if(Ha==="aurora"||Ha==="sunset"){const[e,n]=Ha==="aurora"?[244,25]:[153,22];uo.stellar=e*Math.PI/180,uo.phase=n*Math.PI/180}let Mr=1;function Ra(){const e=innerWidth,n=innerHeight;Kt.aspect=e/n,Kt.fov=Kt.aspect<.95?78:73,Kt.updateProjectionMatrix();const t=Jn?8294400:De?12e5:31e5;eo.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(t/e/n),Jn?2:De?1.25:1.75)*Mr),eo.setSize(e,n,!1)}Ra();window.addEventListener("resize",()=>{ne.vr?.session||Ra()});const Xa=Qi(eo,De),W1=ic(Ve,De,Jn),N1=Ni(Ve,De),We=S0(Ve,Be.seed,De),H1=Ql(Ve,We,De),X1=ql(Ve,We,De),zr=mc(Ve,We,Be.seed,De),ja=f0(Ve,We,Be.seed),ka=U0(Ve,We,eo,De),kr=H0(Ve,We,De),aa=c1(),Y1=d0(),fs=y1(Ve,De,aa.event),ds=b0(Ve,We,De,We.colliders,kr.map),Sr=g0(Ve,We,ja.mats,We.colliders),Ar=S1(Ve,We,Be.seed,De),$a=[...We.colliders,...ja.colliders],Pr=Cc(Ve,We,Be.seed,De,$a),un=E1(Ve,We,ja.mats,$a,De,aa.event);let Ho=44;function Z1(e,n,t){return t>Ho-1.75&&Math.hypot(e+50,n+117)<5?Ho:un.deckAt(e,n,t)}const it=Vl(Ve,Kt,We,ka,$a,e=>gn.notify(e),aa.event,Z1),ne={ultra:Jn,surge:rt.get("tide")==="1"?1:0,rail:un,park:Sr,geysers:ds,clouds:fs,hanging:Ar,wildlife:Pr,botany:zr,colliders:$a,params:Be,clock:uo,walker:it,terrain:We,water:ka,camera:Kt,canvas:Rs,audio:aa,low:De,started:!1,paused:!1,highTide:rt.get("tide")==="1",setTide(e,n=!1){ne.highTide=e,n&&(ne.surge=+e),document.querySelector("#surge")?.setAttribute("aria-pressed",String(e))},onIsland(){it.landAt(-50,Ho,-117),it.yaw=-.965,it.pitch=.034},configure(){ne.o=Fi(Be),ne.range=Bi(ne.o,Be.power)},restart(){Object.assign(uo,Ms()),it.teleport(0),ne.setTide(!1),ne.started=!1,ne.paused=!1}};try{const e=JSON.parse(sessionStorage.getItem("vr_worlds.eyra.transfer"));sessionStorage.removeItem("vr_worlds.eyra.transfer"),e?.url===location.href&&(Object.assign(Be,e.p,{seed:Be.seed}),Object.assign(uo,e.clock),ne.started=e.started,ne.paused=e.paused)}catch{}ne.configure();ne.highTide&&(it.yaw=-.162,it.pitch=.007);ne.flight=tc(ne);const gn=r1(ne),K1=Zr(eo,gn,rt);ne.voyage=Sl(ne);rt.get("island")==="1"&&ne.onIsland();rt.get("orbit")==="1"?ne.voyage.start("orbit"):rt.get("demo")==="1"?ne.voyage.start("demo"):rt.get("flight")==="1"&&ne.flight.toggle(!0);let Mi=0,Nn=0,Fn=0,zi=0,Sa=0;function J1(e){cancelAnimationFrame(Sa),Nn=Fn=0,e&&(Ra(),Sa=requestAnimationFrame(js))}function js(e){document.hidden?Nn=0:Tr(e),Sa=requestAnimationFrame(js)}ne.vr=O1(ne,gn,eo,Ve,Tr,J1);function Tr(e,n,t){const o=!ne.voyage.paused&&Nn?Math.min(.075,(e-Nn)/1e3):0;Nn=e,!n&&!ne.flight.active&&!ne.voyage.active&&gn.gamepad(o),ne.voyage.active?ne.voyage.tick(o):ne.flight.active?ne.flight.tick(o):ne.started&&!ne.paused&&zs(uo,ne.o,o*Be.rate),Mi+=o;const a=Object.assign(Ja(Be,ne.o,uo),{time:Mi,camera:Kt,stellar:uo.stellar,tilt:Be.tilt,sunlight:Be.sunlight,spinRate:ne.o.w});ne.state=a,a.ease=ne.range.max-ne.range.min<.02?.35:1-(a.weight-ne.range.min)/(ne.range.max-ne.range.min),ne.voyage.active||(ne.surge=ie.clamp(ne.surge+(ne.highTide?1:-1)*o/5,0,1)),a.surge=ie.smoothstep(ne.surge,0,1);const s=it.grounded&&Math.abs(it.pos.y-Ho)<.03&&Math.hypot(it.pos.x+50,it.pos.z+117)<4.99;a.islandY=Ho=ie.damp(Ho,43+6*a.ease+10*a.surge,1.36,o),s&&(it.pos.y=Ho),a.walker=it,a.weatherMode=Be.weather,a.power=Be.power,a.flash=fs.flash,a.riding=un.riding,Y1(a,o),un.update(a,o,uo),it.update(a,o),ne.voyage.active&&!n&&ne.voyage.aim(a),n&&ne.vr.track(n,t),a.space=ne.voyage.inSpace,a.space||(Pr.update(a,o,ne.flight.active?ne.flight.frame:null),W1(a),N1(a),H1(a,o),X1(a,o),We.update(a),zr.update(a,o),Ar.update(a,o),gn.beforeDraw(),ja.update(a),Sr.update(a),ds.update(a,o),fs.update(a,o),kr(a,o),ka.update(a,o)),a.trainNear=un.nearest,a.trainSpeed=un.drive.v,a.geyser=ds.active[0],aa.update(a),n?ne.vr.render():ne.voyage.space(eo,Xa,a)||(ka.reflect(Kt),Xa?Xa.draw(Ve,Kt,a):eo.render(Ve,Kt)),ne.voyage.capture(),a.space||gn.update(a,o),K1(e),!n&&(Fn||document.getElementById("boot")?.remove(),Fn++,Fn===15&&(zi=e),Fn===75&&(ne.fps=6e4/(e-zi),!Jn&&ne.fps<29.5&&(Mr=Math.max(.65,Math.sqrt(ne.fps/36)),Ra())))}Sa=requestAnimationFrame(js);
