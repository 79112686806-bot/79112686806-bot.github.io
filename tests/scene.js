import * as T from './three.js'
const teal=0x157179,dark=0x193442,gold=0xf5ae36,rust=0xd9502c,ivory=0xffefc6,iron=0x82999b,green=0x51af7d,pi=Math.PI
const V=(...a)=>new T.Vector3(...a),each=(n,f)=>Array.from({length:n},(_,i)=>f(i)),both=[-1,1]
function add(p,m,x=0,y=0,z=0){p.add(m);m.position.set(x,y,z);return m}
const G=(p,...a)=>add(p,new T.Group(),...a)
function shape(p,c,g,...a){
 const o=add(p,new T.Mesh(g,c.isMaterial?c:new T.MeshStandardMaterial({color:c,roughness:.58,metalness:c===iron?.54:.06})),...a)
 o.castShadow=o.receiveShadow=true;return o
}
const box=(p,c,x,y,z,w,h,d)=>shape(p,c,new T.BoxGeometry(w,h,d),x,y,z)
function ball(p,c,x,y,z,w,h=w,d=w){const o=shape(p,c,new T.SphereGeometry(1,28,18),x,y,z);o.scale.set(w,h,d);return o}
function cyl(p,c,x,y,z,r,h,axis='y',rb=r){const o=shape(p,c,new T.CylinderGeometry(r,rb,h,36),x,y,z);if(axis==='z')o.rotation.x=pi/2;if(axis==='x')o.rotation.z=pi/2;return o}
const ring=(p,c,x,y,z,r,b)=>shape(p,c,new T.TorusGeometry(r,b,10,48),x,y,z)
function rod(p,c,a,b,r){const v=V(...b).sub(V(...a)),o=cyl(p,c,...V(...a).addScaledVector(v,.5).toArray(),r,v.length());o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o}
function sign(p,text,x,y,z,w,h,bg='#173647'){
 const cv=document.createElement('canvas');cv.width=512;cv.height=Math.round(512*h/w)
 const c=cv.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,512,cv.height);c.font='bold '+cv.height*.68+'px Arial';c.fillStyle='#fff2ca';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,cv.height*.53,473)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
 return add(p,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map})),x,y,z)
}
function bolt(p,x,y,z,r=.045){cyl(p,iron,x,y,z,r,.045,'z');box(p,dark,x,y,z+.024,r*1.3,r*.23,.004).rotation.z=.5}
function deck(p){
 box(p,dark,0,-.25,0,8.35,.44,5.08)
 each(12,i=>box(p,i%2?0xd4a567:0xe6bb7c,0,-.07,(i-5.5)*.417,8.28,.14,.407))
 box(p,0xb87742,0,-.22,2.54,8.35,.23,.06)
 each(11,i=>bolt(p,(i-5)*.76,-.22,2.58))
}
function gear(p,n,x,y,c){
 const r=n*.027,sh=new T.Shape()
 each(n,i=>{for(let [f,d] of [[-.5,-.043],[-.32,-.043],[-.14,.043],[.14,.043],[.32,-.043]]){
 let a=(i+f)*2*pi/n;sh[i===0&&f===-.5?'moveTo':'lineTo']((r+d)*Math.cos(a),(r+d)*Math.sin(a))}})
 sh.closePath()
 if(n>12)each(6,i=>{const a=i*pi/3,h=new T.Path();h.absarc(r*.59*Math.cos(a),r*.59*Math.sin(a),r*.18,0,2*pi,true);sh.holes.push(h)})
 const g=G(p,x,y,.81);shape(g,c,new T.ExtrudeGeometry(sh,{depth:.115,bevelSegments:2,bevelThickness:.009,bevelSize:.008}),0,0,-.06)
 cyl(g,dark,0,0,.082,.14,.09,'z');bolt(g,0,0,.14,.09);ball(g,ivory,r*.8,0,.071,.036);return g
}
function garage(p){
 const ramp=G(p,0,.4,0);ramp.rotation.z=.116
 box(ramp,dark,0,-.12,0,9,.24,2.7)
 each(29,i=>box(ramp,iron,(i-14)*.305,-.031,0,.23,.064,2.5))
 for(const z of both)box(ramp,gold,0,-.11,z*1.34,9,.09,.04)
 for(let i=0;i<5;i++){let x=i*1.78-3.56;cyl(p,teal,x,-.36+x*.058,0,.18,1.02+x*.116)}
 const car=G(ramp,-1.85,0,0),wheels=[]
 box(car,teal,0,.78,0,3.54,.46,1.42)
 box(car,gold,0,1.04,0,3.69,.13,1.48)
 for(let a of both)for(let b of both){
  const w=G(car,a*1.32,.46,b*.84);wheels.push(w)
  cyl(w,dark,0,0,0,.446,.33,'z');ring(w,0x243338,0,0,b*.123,.373,.072)
  cyl(w,ivory,0,0,b*.18,.286,.043,'z');cyl(w,rust,0,0,b*.21,.184,.073,'z')
  each(16,i=>{let t=i*pi/8;box(w,0x333b40,.441*Math.cos(t),.441*Math.sin(t),0,.035,.092,.322).rotation.z=t})
  each(5,i=>bolt(w,.115*Math.cos(i*1.257),.115*Math.sin(i*1.257),.249,.028))
 }
 box(car,teal,-.15,1.8,-.04,2.91,1.48,1.28)
 box(car,dark,-.15,2.56,-.04,3.02,.16,1.36)
 for(let a of both){cyl(car,a>0?rust:iron,-.15+a*.97,2.75,0,.16,.25);box(car,gold,-.15+a*1.22,1.8,.61,.09,1.47,.05)}
 sign(car,extra?'3 Н·м':'6 Н·м',-.15,2.815,.45,1.21,.38)
 for(let x of [-1.57,1.53])for(let y of [.65,.92])bolt(car,x,y,.714)
 for(let z of [-.54,.54])cyl(car,ivory,1.81,.845,z,.106,.12,'x')
 for(let j=0;j<4;j++)box(car,dark,.867+.123*j,2.284,.61,.058,.222,.038)
 const drivers=[12,16,20].map(n=>gear(car,n,-.97,1.81,ivory))
 const gears=[12,24,36].map(n=>gear(car,n,-.97+.324+.027*n,1.81,gold))
 const axle=G(car);cyl(axle,iron,0,1.81,.685,.089,.29,'z')
 box(p,teal,0,-.965,0,9.3,.19,2.7)
 for(let z of both)box(p,iron,0,-.84,z*.74,8.48,.08,.19)
 const flag=G(ramp,3.85,0,-.94);cyl(flag,ivory,0,1.08,0,.037,2.16);box(flag,rust,-.33,1.94,0,.64,.41,.035)
 return {look:[0,1.68,0],angle:.18,tilt:.29,size:10.85,update(s,u,ok){
 gears.forEach((g,i)=>g.visible=s===12*(i+1));const g=gears[s/12-1];axle.position.x=g.position.x
 const driver=drivers[[12,16,20].indexOf(drive)]
 drivers.forEach(o=>o.visible=o===driver)
 axle.position.x=g.position.x=-.97+.027*(drive+s)
 const dist=2*s/drive>=(extra?3:6)?3.82*ease(u):-.64*ease(u)
 car.position.x=-1.85+dist
 wheels.forEach(w=>w.rotation.z=-dist/.46)
 g.rotation.z=pi/s-dist/.46;driver.rotation.z=dist/.46*s/drive
 }}
}
function airfield(p){
 box(p,0x6da073,0,-.26,0,10,.5,4.2)
 box(p,dark,0,0,0,10,.035,1.25)
 each(16,i=>box(p,ivory,-4.75+i*.63,.023,0,.31,.012,.05))
 for(const x of [-4.6,-3.9,3.4,4.2]){cyl(p,wood,x,.39,-1.35,.075,.8);for(let i=0;i<3;i++)cyl(p,0x256857,x,.67+i*.27,-1.35,.01,.77,'y',.44-i*.067)}
 for(let i=0;i<3;i++){let c=G(p,i*3-3,3.48+i%2*.44,-2);ball(c,ivory,0,0,0,.7,.21,.21);ball(c,ivory,.13,.14,0,.35,.29,.26)}
 box(p,gold,3.3,.04,0,.81,.032,1.23);const plane=G(p),wing=G(plane,extra?-.205:0,0,0)
 box(plane,gold,-.49,0,0,2.99,.145,.145)
 ball(plane,teal,.68,0,0,.87,.27,.25)
 ball(plane,0x273b4d,.51,.193,0,.4,.18,.19)
 box(wing,ivory,.17,.018,0,.86,.09,4.67)
 for(let a of both){
  box(wing,rust,.17,.018,2.17*a,.87,.098,.32)
  for(let i=1;i<=6;i++)box(wing,0xbd8848,.17,.067,.286*i*a,.85,.009,.017)
 }
 box(plane,ivory,-1.63,.02,0,.51,.07,1.44)
 box(plane,rust,-1.7,.32,0,.37,.59,.071).rotation.z=.28
 box(plane,iron,-.03,.026,.29,2.14,.062,.047)
 const weight=G(plane);box(weight,rust,0,.03,.325,.203,.32,.11);bolt(weight,0,.03,.395)
 const cg=ball(plane,gold,0,.4,.45,.102)
 box(plane,green,extra?-.02:.18,.4,.43,.2,.3,.04)
 return {look:[0,1.74,0],size:11.2,angle:.19,tilt:.32,update(s,u,ok,dt){
 weight.position.x+=((s-2)*.49-weight.position.x)*dt
 cg.position.x+=((s-2)*.205-.023-cg.position.x)*dt
 const aligned=s===(extra?2:3),nose=s>(extra?2:3),v=aligned?u:Math.min(1,u*1.28)
 plane.position.set(-2.2+(aligned?5.5+(launch-10-(extra?5:0))*.17:nose?3.1:2.55)*v,2.07-1.754*v*v+(aligned?launch*.042:nose?-.17:.93)*Math.sin(pi*v),0)
 plane.rotation.z=aligned?-.31*Math.sin(v*pi):((nose?-.58:.71*Math.cos(4*v))*Math.sin(v*pi))
 plane.rotation.z+=((launch-5)*.017-(s-(extra?2:3))*.11)*(1-v)
 }}
}
const wood=0x865030,ease=t=>t*t*(3-2*t)
function radio(p){
 deck(p)
 box(p,wood,0,1.57,-.15,6.42,3.09,1.63)
 box(p,teal,0,1.56,.68,6.16,2.85,.13)
 const lights=[]
 const lamp=ball(p,gold,0,3.38,0,.19)
 cyl(p,dark,0,3.16,0,.21,.17)
 
 for(const x of [-2.77,2.77])for(const y of [.37,2.74])bolt(p,x,y,.8,.07)
 for(let i=0;i<7;i++)box(p,dark,-2.62+i*.215,1.53,.76,.116,1.52,.06)
 box(p,dark,.72,1.99,.782,3.58,1.16,.112)
 each(4,i=>{
 let x=-.55+i*.83
 cyl(p,iron,x,2.04,.884,.318,.106,'z')
 lights.push(ball(p,0x72877b,x,2.04,.988,.235,.235,.13))
 })
 for(let x of [-.54,2.05]){cyl(p,dark,x,.785,.945,.363,.38,'z');cyl(p,gold,x,.785,1.16,.27,.06,'z');bolt(p,x,.785,1.21,.127)}
 sign(p,'АМ • 108',.77,.812,.811,1.42,.51)
 for(let a of both){rod(p,iron,[a*1.23,3,0],[a*2.35,4.6,0],.039);ball(p,gold,a*2.35,4.6,0,.09)}
 const keys=['1','2','3','4'].map((l,i)=>{const g=G(p,(i-1.5)*1.32,.28,1.78);box(g,ivory,0,0,0,1.19,.47,.72);sign(g,l+' '+morse[l],0,0,.37,1.12,.41);return g})
 return {look:[0,1.97,0],size:10.1,angle:.1,tilt:.26,update(s,u,ok){
 const word=radioWord(),n=u?Math.ceil(u*word.length):0
 const bit=Math.floor((u*word.length%1)*19)
 const pulses=morse[word[n-1]]?.replaceAll('·','10').replaceAll('−','1110')
 lamp.material.emissive.setHex(u>0&&u<1&&pulses?.[bit]==='1'?0xffc521:0)
 lamp.material.emissiveIntensity=2
 lights.forEach((o,i)=>{const col=i===3&&u>0?(unit===phase?0x48ce74:0xff4a22):i<n?(word[i]===s[i]?0x48ce74:0xff4a22):s[i]?gold:0x75837a;o.material.color.setHex(col);o.material.emissive.setHex(i<n?col:0);o.material.emissiveIntensity=.46})
 keys.forEach((o,i)=>o.position.y=.28-('1234'[i]===s.at(-1) ? .045:0))
 }}
}
function rover(p){
 const squares=[],walls=extra?[2,5,8,11]:[1,4,7,9]
 const xy=i=>[(i%4-1.5)*1.48,(Math.floor(i/4)-1.5)*1.48]
 box(p,dark,0,-.27,0,6.22,.47,6.22)
 each(16,i=>{const [x,z]=xy(i)
 squares.push(box(p,0xd5c199,x,-.05,z,1.405,.14,1.405))
 if(walls.includes(i)){
 box(p,rust,x,.36,z,1.28,.69,1.28)
 for(let a of both)box(p,ivory,x,.712,z,1.29,.018,.14).rotation.y=pi/4*a
 }})
 const pads=checkpoint().map(i=>{const [x,z]=xy(i);return cyl(p,0x1387ff,x,.061,z,.47,.054)})
 const key=G(p,2.22,.31,-2.22);ring(key,gold,-.26,0,0,.247,.09).rotation.x=pi/2;box(key,gold,.225,0,0,.63,.156,.148);box(key,gold,.434,0,.113,.14,.151,.22)
 const bot=G(p);box(bot,teal,0,.42,0,.85,.59,.74);box(bot,ivory,0,.95,0,1,.56,.78);box(bot,dark,0,.96,.409,.88,.36,.065)
 for(let a of both){ball(bot,0x69e5dc,a*.2,.977,.462,.081);box(bot,dark,a*.485,.243,0,.22,.405,.95);for(let j of [-1,0,1])cyl(bot,iron,a*.608,.25,j*.31,.123,.048,'x')}
 cyl(bot,iron,0,1.34,0,.03,.29);ball(bot,rust,0,1.51,0,.104)
 return {look:[0,.36,0],angle:.08,tilt:1.04,size:11.85,update(s,u,ok){
 const {route:r,bad}=grid(),f=u*Math.max(1,s.length),k=Math.min(Math.floor(f),r.length-1)
 const [x,z]=xy(r[k]),[xx,zz]=xy(r[k+1]??r[k]),a=ease(f%1)
 bot.position.set(x+(xx-x)*a,0,z+(zz-z)*a)
 const collision=bad&&f>=r.length-1
 if(collision){
 const dir=+s[r.length-1],hop=.29*Math.sin(Math.min(1,f-r.length+1)*pi)
 bot.position.x+=[1,0,-1,0][dir]*hop;bot.position.z+=[0,-1,0,1][dir]*hop
 }
 bot.rotation.z=collision?.09*Math.sin(u*42):0
 squares.forEach((q,i)=>q.material.color.setHex(r.includes(i)?0x72bfa6:0xdbc699))
 pads.forEach((pad,i)=>pad.material.color.setHex(r.slice(0,k+1).includes(checkpoint()[i])?green:0x1387ff));key.visible=!(ok&&u===1)
 }}
}
function gripper(p){
 deck(p)
 for(let a of both){cyl(p,iron,a*2.63,2,0,.118,4);cyl(p,teal,a*2.63,.162,0,.39,.33);cyl(p,gold,a*2.63,3.96,0,.31,.21)}
 box(p,teal,0,3.94,0,5.64,.42,.49)
 for(let j=0;j<20;j++)box(p,ivory,(j-9.5)*.24,3.89,.25,.034,j%5?.104:.231,.018)
 cyl(p,dark,0,.202,0,1.44,.38);cyl(p,gold,0,.394,0,1.35,.065)
 const obj=cyl(p,extra?iron:0x68bed1,0,1.36,0,.94,.54,'z')
 const rim=ring(obj,ivory,0,0,0,.84,.019)
 rim.rotation.x=pi/2;rim.position.y=.274
 each(6,j=>bolt(p,-2.2+j*.88,3.94,.27,.046))
 const hub=G(p);box(hub,teal,0,0,0,3.69,.31,.51);cyl(hub,gold,0,.19,0,.294,.28)
 const piston=cyl(p,iron,0,3.35,0,.162,1)
 const fingers=both.map(a=>{let g=G(hub);box(g,gold,0,-.714,0,.256,1.61,.39);cyl(g,dark,0,0,.262,.241,.124,'z');bolt(g,0,0,.341,.11);let pad=box(g,green,-.177*a,-1.374,0,.225,.81,.56);return {g,pad,a}})
 return {look:[0,2.14,0],angle:.33,tilt:.26,size:9.47,update(s,u,ok,dt){
 const h=.76*ease(Math.min(1,Math.max(0,(u-.32)/.68)))
 hub.position.y=2.724+h;piston.position.y=(3.94+hub.position.y)*.5;piston.scale.y=3.94-hub.position.y
 obj.position.y=1.36+(ok?h:0)
 obj.material.color.setHex(u>.32&&!ok&&s[1]/(s[0]?2:1)>(extra?12:4)?rust:extra?iron:0x68bed1)
 for(const {a,g,pad} of fingers){
 const gap=u?1.23+(1-Math.min(1,u/.32))*.54:1.8-.032*s[1]
 g.position.x+=(a*gap-g.position.x)*dt
 pad.material.color.setHex(s[0]?green:iron);pad.scale.y=s[0]?1:.42
 }}}
}
let current
window.stage=(node,i)=>{
 if(current)current.dispose()
 const world=new T.Scene(),camera=new T.OrthographicCamera(-5,5,3,-3,.05,95)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const canvas=renderer.domElement;node.replaceChildren(canvas)
 world.add(new T.HemisphereLight(0xfff6df,0xbdd7dd,1.86))
 const sun=add(world,new T.DirectionalLight(0xffead1,2.46),4,8,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-7,right:7,bottom:-7,top:7});sun.shadow.normalBias=.018
 const model=[garage,airfield,radio,rover,gripper,lighthouse][i](world)
 let angle=model.angle,tilt=model.tilt,zoom=1,drag,frame,last=0,dead=false
 function render(t){
 if(dead)return
 if(!node.isConnected)return current.dispose()
 const w=node.clientWidth,h=node.clientHeight
 if(canvas.style.width!==w+'px'||canvas.style.height!==h+'px')renderer.setSize(w,h)
 const half=model.size/2/zoom*Math.max(1,w/h/1.76)
 Object.assign(camera,{left:-half,right:half,top:half*h/w,bottom:-half*h/w})
 camera.position.set(Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt)).multiplyScalar(15).add(V(...model.look));camera.lookAt(...model.look);camera.updateProjectionMatrix()
 const u=runAt?Math.min(1,(t-runAt)/duration):0
 model.update(state,Math.max(0,u),win,last?1-Math.exp(-Math.max(0,t-last)*.016):1)
 last=t;renderer.render(world,camera)
 if(busy&&document.querySelector('progress'))document.querySelector('progress').value=u*100
 if(u>=1&&busy)finishRun()
 frame=requestAnimationFrame(render)
 }
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY,angle,tilt];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag){angle=drag[2]+(drag[0]-e.clientX)*.009;tilt=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.007,.04,1.49)}}
 canvas.onlostpointercapture=()=>drag=null
 current={dispose(){dead=true;cancelAnimationFrame(frame);world.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss()},view(k){if(k===0){angle=model.angle;tilt=model.tilt;zoom=1}else zoom=T.MathUtils.clamp(zoom+k*.22,.8,2.3)}}
 frame=requestAnimationFrame(render);return current
}
function lighthouse(p){
 const room=G(p),ocean=G(p)
 deck(room)
 const battery=G(room,-2.61,0,.2)
 box(battery,teal,0,.98,0,2.1,1.96,1.38)
 box(battery,dark,0,2,0,2.26,.21,1.55)
 const plates=['6 В • 240 Вт·ч','12 В • 144 Вт·ч','12 В • 240 Вт·ч'].map(t=>sign(battery,t,0,1.45,.71,1.87,.42))
 const bars=each(10,j=>box(battery,green,-.82+j*.182,.71,.714,.14,.56,.05))
 for(const a of both){cyl(battery,a===1?rust:iron,.67*a,2.2,0,.135,.26);sign(battery,a===1?'+':'−',a*.68,2,.79,.25,.19)}
 const socket=G(room,2.26,0,0)
 cyl(socket,dark,0,.24,0,.88,.48)
 cyl(socket,ivory,0,.62,0,.58,.34)
 for(let j=0;j<6;j++)cyl(socket,iron,0,.8+j*.094,0,.412+j%2*.035,.1)
 const glass=ball(socket,new T.MeshStandardMaterial({color:0xfff0bc,transparent:true,opacity:.27,roughness:.16,depthWrite:false}),0,2.18,0,1.05,1.21,1.05)
 glass.castShadow=false
 const filament=new T.MeshBasicMaterial({color:0x623b20})
 for(let a of both)rod(socket,iron,[a*.16,1.24,0],[a*.55,2.21,0],.025)
 const pts=each(61,j=>V(-.55+1.1*j/60,2.21+.068*Math.sin(j*pi/3),.062*Math.cos(j*pi/3)))
 shape(socket,filament,new T.TubeGeometry(new T.CatmullRomCurve3(pts),120,.024,7),0,0,0)
 const glow=add(socket,new T.PointLight(0xffbe44,0,6),0,2.25,.25)
 const wires=[
 [[-1.94,2.3,.2],[-1.94,2.76,.2],[-.52,2.76,.2],[.4,2.76,.2],[.74,2.76,.2],[.74,.61,.2],[2,.61,.2]],
 [[2,.31,.2],[2,.31,1.64],[.4,.31,1.64],[-.52,.31,1.64],[-3.29,.31,1.64],[-3.29,2.31,1.64],[-3.29,2.31,.2]]]
 const loop=[],contacts=[]
 wires.forEach((v,j)=>{
 const c=j?dark:rust
 for(let k=1;k<v.length;k++)if(k!==3)rod(room,c,v[k-1],v[k],.064)
 const pivot=G(room,...v[2]);contacts.push(pivot)
 rod(pivot,gold,[0,0,0],[j?-.92:.92,0,0],.063)
 for(let k of [2,3])ball(room,iron,...v[k],.113)
 loop.push(...v)
 if(!j)loop.push([2.12,1.25,0],[1.71,2.21,0],[2.81,2.21,0],[2.4,1.25,0])
 })
 const fuse=G(room,.74,1.79,.2)
 cyl(fuse,ivory,0,0,0,.207,.89)
 for(let a of both)cyl(fuse,iron,0,a*.41,0,.22,.11)
 const marks=[1,3,6].map(q=>sign(fuse,q+' A',0,0,.23,.55,.31))
 const flow=each(41,()=>ball(room,new T.MeshBasicMaterial({color:0xffdf55}),0,0,0,.067))
 const track=new T.CurvePath()
 for(let i=1;i<loop.length;i++)track.add(new T.LineCurve3(V(...loop[i-1]),V(...loop[i])))
 const sea=box(ocean,0x195366,0,-.32,0,10,.5,5)
 each(38,i=>box(ocean,0x43838c,((i*3.48)%9.5)-4.75,-.063,(i*2.39%4.7)-2.35,.24+(i%4)*.1,.013,.028))
 const tower=G(ocean,-3.15,0,0)
 cyl(tower,wood,0,.05,0,1,.26)
 cyl(tower,ivory,0,1.35,0,.5,2.46,'y',.86)
 for(let j=0;j<2;j++)cyl(tower,rust,0,.72+j,0,.752-j*.146,.37,'y',.809-j*.146)
 cyl(tower,dark,0,2.62,0,.91,.17)
 cyl(tower,rust,0,4.12,0,.087,.58,'y',1)
 each(8,j=>{let a=j*pi/4;cyl(tower,dark,.72*Math.cos(a),3.22,.72*Math.sin(a),.038,1.23)})
 const rig=G(tower,0,3.21,0)
 ball(rig,new T.MeshBasicMaterial({color:0xffdb68}),0,0,0,.292)
 const lens=G(rig);ring(lens,gold,0,0,0,.51,.06).rotation.y=pi/2
 ball(lens,new T.MeshStandardMaterial({color:0x8adaed,transparent:true,opacity:.58}),0,0,0,.11,.5,.5)
 const lampBeam=new T.MeshBasicMaterial({color:0xffef8e,transparent:true,opacity:.46,depthWrite:false})
 const beams=[1.6,.33,1.12].map(r=>cyl(rig,lampBeam,0,0,0,.42,1,'x',r))
 const boat=G(ocean,3.39,0,1.75)
 box(boat,rust,0,.16,0,1.89,.42,.79)
 box(boat,ivory,0,.52,0,1.22,.38,.68)
 box(boat,dark,0,.76,0,1.32,.1,.76)
 for(let j=0;j<4;j++)box(boat,teal,-.42+.28*j,.51,.349,.165,.211,.024)
 cyl(boat,iron,0,1.28,0,.042,1)
 const signal=ball(boat,rust,0,1.81,0,.115)
 const port=G(ocean,4.3,0,-1.7)
 cyl(port,wood,0,.32,0,.17,.81);ball(port,green,0,.78,0,.2)
 return {look:[0,1.78,0],size:phase===2?11.8:10,angle:phase===2?.07:.23,tilt:phase===2?.46:.31,update(s,u,ok,dt){
 room.visible=phase!==2;ocean.visible=!room.visible
 plates.forEach((a,i)=>a.visible=i===s[0]);marks.forEach((a,i)=>a.visible=i===s[1])
 const on=phase===1&&u>0&&switches.every(Boolean)&&s[1]!==2&&(s[1]===1||u<.36)
 contacts.forEach((o,j)=>{const closed=phase>0&&switches[j]&&!(j===0&&s[1]===0&&u>=.36);o.rotation.z+=((closed?0:j?-.69:.69)-o.rotation.z)*dt})
 bars.forEach((b,j)=>{b.material.color.setHex(j<(s[0]===1?6:10)-(phase===0&&s[0]?8*u:0)?green:dark)})
 flow.forEach((a,i)=>{a.visible=on;a.position.copy(track.getPointAt((u*1.52+i/41)%1))})
 glow.intensity=on?9:0;filament.color.setHex(on?0xfffc78:0x533728)
 rig.rotation.z=-.20
 if(busy){
 const h=Math.floor(u*80)/10,cap=s[0]===1?144:240
 document.querySelector('#hud').textContent=phase===0?
 (!s[0]?'6 В · нужно 12 В':h>=6&&cap===144?'6 ч · батарея разряжена':h.toFixed(1).replace('.',',')+' ч · осталось '+Math.round(cap-24*h)+' Вт·ч'):
 phase===1?(!switches.every(Boolean)?'Разрыв · 0 А':s[1]===2?'Запуск заблокирован':on?'12 В · 2 А · 24 Вт':'Предохранитель сработал · 0 А'):
 u<.48?'Луч идёт к фарватеру':ok?'Сигнал принят · курс на маяк':s[2]!==1?'Пучок рассеян':'Луч прошёл мимо'
 }
 rig.rotation.y+=((1-bearing)*pi/12-rig.rotation.y)*dt
 lens.position.x+=(.55+.45*s[2]-lens.position.x)*dt
 beams.forEach((b,i)=>{b.visible=i===s[2];b.scale.y=(u?6.7*Math.min(1,u*2):2);b.position.x=b.scale.y/2+lens.position.x})
 boat.position.x=3.39-(ok?2.45*ease(Math.max(0,u*2-1)):0)
 boat.position.z=(boat.position.x+3.15)*Math.tan(pi/12)
 boat.rotation.y=-pi/12
 signal.material.emissive.setHex(ok&&u>.46?0x43f379:0);signal.material.color.setHex(ok&&u>.46?0x43f379:rust)
 }}
}
