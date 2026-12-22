/* Visual upgrade layer: loads after main.js, gameplay code untouched */
(function(){
var T=THREE, R=Math.random, C=function(h){return new T.Color(h)};
function leafTex(){var c=document.createElement('canvas');c.width=c.height=128;var g=c.getContext('2d');
 for(var i=0;i<11;i++){g.save();g.translate(64,64);g.rotate(i*.58+R());var l=38+R()*22,v=170+R()*85|0;g.fillStyle='rgb('+v+','+v+','+v+')';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l/2,-15,l,0);g.quadraticCurveTo(l/2,15,0,0);g.fill();g.restore()}
 return new T.CanvasTexture(c)}
var tex=leafTex();
function leafMat(){return new T.MeshLambertMaterial({map:tex,alphaTest:.45,side:T.DoubleSide,vertexColors:true})}
function merge(parts){var P=[],N=[],U=[],K=[];parts.forEach(function(q){var g=q.g.index?q.g.toNonIndexed():q.g.clone();g.applyMatrix4(q.m);
 var p=g.attributes.position;for(var i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));var n=q.n||new T.Vector3().fromBufferAttribute(g.attributes.normal,i);N.push(n.x,n.y,n.z);U.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i));K.push(q.c.r,q.c.g,q.c.b)}});
 var o=new T.BufferGeometry();[['position',P,3],['normal',N,3],['uv',U,2],['color',K,3]].forEach(function(a){o.setAttribute(a[0],new T.Float32BufferAttribute(a[1],a[2]))});o.computeBoundingSphere();return o}
var d=new T.Object3D();
function mat4(x,y,z,s,rx,ry,rz){d.position.set(x,y,z);d.scale.setScalar(s);d.rotation.set(rx,ry,rz);d.updateMatrix();return d.matrix.clone()}
function canopy(r,n){var card=new T.PlaneGeometry(1,1),a=[],shades=[0x2f7a2c,0x4b9433,0x6aa83a,0x25662f,0x88a83c];
 for(var i=0;i<n;i++){var v=new T.Vector3(R()-.5,R()-.5,R()-.5).normalize(),k=r*(.45+R()*.65);
  a.push({g:card,m:mat4(v.x*k,v.y*k*.75,v.z*k,r*(.65+R()*.3),R()*3,R()*6,R()*3),n:v.clone().add(new T.Vector3(0,.6,0)).normalize(),c:C(shades[i%5])})}
 return merge(a)}
function trunk(r,h){var a=[{g:new T.CylinderGeometry(r*.55,r,h,7),m:mat4(0,h/2,0,1,0,0,0),c:C(0xffffff)}];
 for(var i=0;i<5;i++){var l=h*.38,g=new T.CylinderGeometry(r*.12,r*.3,l,5);g.translate(0,l/2,0);g.rotateZ(.7+R()*.35);a.push({g:g,m:mat4(0,h*(.55+i*.08),0,1,0,i*2.4,0),c:C(0xdddddd)})}
 return merge(a)}
var bark=new T.MeshLambertMaterial({color:0x6b4a2e,vertexColors:true});
var small={t:trunk(.8,7),l:canopy(3.8,70)},big={t:trunk(1.9,16),l:canopy(7,110)};
function depth(){return new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tex,alphaTest:.45})}
function tint(m){for(var i=0;i<m.count;i++)m.setColorAt(i,C(0xffffff).offsetHSL(0,0,-R()*.22));m.instanceColor.needsUpdate=true}
function rocky(r){var g=new T.IcosahedronGeometry(r,2),p=g.attributes.position,v=new T.Vector3(),K=[];
 for(var i=0;i<p.count;i++){v.fromBufferAttribute(p,i);var n=Math.sin(v.x*4.1/r+v.y*2.3/r)*Math.sin(v.z*3.7/r+v.x/r);v.multiplyScalar(1+n*.22);v.y*=.75;p.setXYZ(i,v.x,v.y,v.z);var s=v.y>r*.35?C(0x6d8a45):C(0x8d8a80).offsetHSL(0,0,n*.12);K.push(s.r,s.g,s.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.computeVertexNormals();return g}
var done=new Set(),props=[];
harvestables.forEach(function(h){
 if(h.type==='tree'&&!done.has(h.meshTrunk)){var s=h.isLarge?big:small;h.meshTrunk.geometry=s.t;h.meshTrunk.material=bark;h.meshLeaves.geometry=s.l;h.meshLeaves.material=leafMat();h.meshLeaves.customDepthMaterial=depth();tint(h.meshLeaves);h.meshLeaves.receiveShadow=true;done.add(h.meshTrunk);props.push(h.meshTrunk,h.meshLeaves)}
 if(h.mesh&&!done.has(h.mesh)){done.add(h.mesh);props.push(h.mesh);var m=h.mesh;
  if(h.type==='rock'||h.type==='boulder'){m.geometry=rocky(h.type==='rock'?1.5:2);m.material=new T.MeshLambertMaterial({vertexColors:true});m.receiveShadow=true}
  if(h.type==='bush'){m.geometry=canopy(1.2,22);m.material=leafMat();tint(m)}}
});
props.forEach(function(m){m.frustumCulled=false});
Interaction.spawnFallingTree=function(o){var s=o.isLarge?big:small,g=new T.Group(),a=bark.clone(),b=leafMat();a.transparent=b.transparent=true;
 var l=new T.Mesh(s.l,b);l.position.y=o.isLarge?16:7;g.add(new T.Mesh(s.t,a),l);g.position.set(o.x,o.baseY,o.z);g.rotation.y=Math.atan2(o.x-camera.position.x,o.z-camera.position.z);scene.add(g);
 dynamicObjects.push({mesh:g,type:'fall',life:15,maxLife:15,rotSpeed:2,pos:new T.Vector3(o.x,o.baseY,o.z),decayStarted:false})};
/* terrain: smooth shading, patchy colour */
var tg=terrain.geometry,tp=tg.attributes.position,tc=tg.attributes.color,k=C(0);
for(var i=0;i<tp.count;i++){var n=fbm(tp.getX(i)*.045,tp.getZ(i)*.045,3)-.5;k.fromBufferAttribute(tc,i).offsetHSL(n*.09,0,n*.16-.03);tc.setXYZ(i,k.r,k.g,k.b)}
terrain.material=new T.MeshLambertMaterial({vertexColors:true});
/* ground leaves: one draw call that follows the player */
var N=3000,carpet=new T.InstancedMesh(merge([{g:new T.PlaneGeometry(1,1),m:mat4(0,0,0,1,0,0,0),n:new T.Vector3(0,1,0),c:C(0xffffff)}]),leafMat(),N),last=null;
carpet.frustumCulled=false;carpet.receiveShadow=true;scene.add(carpet);
var greens=[0x4f8f2e,0x76a83a,0x2f6b2a,0x9a9a3c,0x8a6a30,0x5d9c4a];
function sow(){var S=2.4,cx=Math.round(camera.position.x/S),cz=Math.round(camera.position.z/S),n=0;
 for(var a=-20;a<=20;a++)for(var b=-20;b<=20;b++){if(a*a+b*b>400)continue;for(var j=0;j<3&&n<N;j++){var ix=cx+a,iz=cz+b,r=hash2d(ix+j*57,iz-j*91),x=(ix+hash2d(ix*3+j,iz))*S,z=(iz+hash2d(ix,iz*3+j))*S,y=getGroundHeight(x,z);
  if(y<WATER_LEVEL+1.5||y>16)continue;var up=r>.6,s=.6+r*1.1;d.position.set(x,y+(up?s*.35:.12),z);d.scale.setScalar(s);d.rotation.set(up?0:-1.5+r*.3,r*40,0);d.updateMatrix();carpet.setMatrixAt(n,d.matrix);carpet.setColorAt(n,C(greens[(r*997|0)%6]));n++}}
 carpet.count=n;carpet.instanceMatrix.needsUpdate=true;if(carpet.instanceColor)carpet.instanceColor.needsUpdate=true;last=[camera.position.x,camera.position.z]}
/* water: two-phase flow with fresnel */
var wu={t:{value:0}};
water.material=new T.ShaderMaterial({transparent:true,uniforms:wu,
 vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:'uniform float t;varying vec3 w;float h(vec2 p){return sin(p.x+sin(p.y*.7))*sin(p.y*1.3+sin(p.x*.6));}void main(){vec2 f=vec2(sin(w.z*.03),cos(w.x*.03));float a=fract(t*.12),b=fract(t*.12+.5),m=abs(a*2.-1.);float n=mix(h(w.xz*.7-f*a*6.),h(w.xz*.7-f*b*6.+2.7),m);vec3 v=normalize(cameraPosition-w);float fr=pow(1.-max(v.y,0.),3.);vec3 c=mix(vec3(.03,.24,.27),vec3(.62,.76,.82),fr)+pow(max(n,0.),6.)*.3;gl_FragColor=vec4(c,.82+fr*.15);}'});
/* sky, light, shadows that follow the player */
var sky=new T.Mesh(new T.SphereGeometry(900,24,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 p;void main(){vec3 n=normalize(p);float s=pow(max(dot(n,normalize(vec3(.55,.45,-.4))),0.),250.);gl_FragColor=vec4(mix(vec3(.8,.84,.76),vec3(.3,.52,.76),smoothstep(0.,.5,n.y))+vec3(1.,.85,.55)*s,1.);}'}));
scene.add(sky);sunMesh.material.visible=false;scene.fog=new T.FogExp2(0xbccbbb,.0055);
sunLight.color.set(0xffe2b0);ambientLight.color.set(0xd6e8ff);ambientLight.groundColor.set(0x56603a);
var sc=sunLight.shadow.camera;sc.left=sc.bottom=-60;sc.right=sc.top=60;sc.updateProjectionMatrix();sunLight.shadow.bias=-.0006;sunLight.shadow.normalBias=.5;scene.add(sunLight.target);
/* per frame, rise-in intro, and adaptive resolution */
var t0=performance.now(),prev=t0,avg=16,pr=renderer.getPixelRatio(),next=t0+3000;
UI.updateSky=function(){var now=performance.now(),p=camera.position;avg+=(now-prev-avg)*.05;wu.t.value=now*.001;prev=now;
 props.forEach(function(m,i){var k=Math.min(1,Math.max(0,(now-t0-i*200)/1400));m.position.y=-45*Math.pow(1-k,3)});
 if(!last||Math.abs(p.x-last[0])+Math.abs(p.z-last[1])>8)sow();
 sky.position.copy(p);sunLight.target.position.set(p.x,0,p.z);sunLight.position.set(p.x+55,70,p.z-40);
 cloudGroup.children.forEach(function(c){c.position.x+=c.userData.speed*.02;if(c.position.x>400)c.position.x=-400});
 if(now>next){next=now+2000;var q=avg>24?Math.max(.7,pr-.2):avg<18?Math.min(Math.min(devicePixelRatio,1.5),pr+.1):pr;if(q!==pr){pr=q;renderer.setPixelRatio(pr)}}};
var mini=UI.updateMinimap,mt=0;UI.updateMinimap=function(){var n=performance.now();if(n-mt>250&&!document.getElementById('minimap-container').classList.contains('hidden')){mt=n;mini.call(UI)}};
/* carved icons instead of emoji */
function svg(p){return '<svg viewBox="0 0 24 24">'+p+'</svg>'}
var I={wood:'<path d="M4 8h13v8H4zM17 8c4 0 4 8 0 8"/>',stone:'<path d="M3 17l3-9 7-3 8 7-2 7H6z"/>',fiber:'<path d="M12 21V9M12 13C5 13 5 6 5 4c5 1 7 4 7 9m0-2c0-5 3-7 7-7 0 4-2 7-7 7"/>',crystal:'<path d="M12 2l6 8-6 12-6-12zM6 10h12"/>',stick:'<path d="M5 20L19 4M11 13l5 1"/>',axe:'<path d="M5 21L16 7M11 6l4-4c5 1 7 4 6 9l-5 1z"/>',pickaxe:'<path d="M5 21L15 9M5 6c6-5 13-3 16 6-4-5-9-7-16-6z"/>',campfire:'<path d="M12 3c5 5 5 12 0 13-5-1-5-6-2-8 0 3 2 3 2 3s2-4 0-8M4 18l16 4M20 18L4 22"/>'};
window.getItemIcon=function(n){return svg(I[n]||I.stone)};
var B={'inventory-btn':'<path d="M6 9h12v11H6zM9 9V5h6v4M6 14h12"/>','map-btn':'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>','sprint-btn':'<path d="M4 6l6 6-6 6M12 6l6 6-6 6"/>','attack-btn':I.axe,'jump-btn':'<path d="M6 13l6-7 6 7M6 19l6-7 6 7"/>'};
for(var id in B)document.getElementById(id).innerHTML=svg(B[id]);
document.querySelectorAll('.craft-item').forEach(function(b){b.innerHTML=getItemIcon(b.dataset.item)+b.textContent.replace(/^\S+\s/,'')});
document.getElementById('start-screen').style.display='none';
Inventory.refresh();
})();
