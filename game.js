(() => {
const $=id=>document.getElementById(id);
const state={lemons:0,juice:0,money:0,capacity:10,held:0,pressRate:3,value:5,level:1,pressed:0};
try{Object.assign(state,JSON.parse(localStorage.getItem('lemonYardSave')||'{}'))}catch(e){}
const save=()=>localStorage.setItem('lemonYardSave',JSON.stringify(state));
let toastTimer;
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1900)}
function fmt(n){return Math.floor(n).toLocaleString('en-US')}
function update(){
 $('lemons').textContent=fmt(state.lemons);$('juice').textContent=fmt(state.juice);$('money').textContent='$'+fmt(state.money);
 $('capacity').textContent=state.held+' / '+state.capacity;$('capacityBar').style.width=(state.held/state.capacity*100)+'%';
 $('level').textContent='LV '+state.level;$('machineStatus').textContent='ظرفیت هر نوبت: '+state.pressRate+' لیمو';
 $('progressBar').style.width=Math.min(100,state.pressed/50*100)+'%';
 $('missionText').textContent=state.pressed<50?'لیموها را جمع کن و به دستگاه آب‌گیری ببر.':'عالیه! حالا کسب‌وکارت را گسترش بده.';
 save();
}
const canvas=$('scene');let renderer,scene,camera,player,lemons=[],trees=[],machine,ground;
const keys={};let moving=false;
function mat(color,rough=0.8){return new THREE.MeshStandardMaterial({color,roughness:rough})}
function box(w,h,d,color,x,y,z){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);scene.add(m);return m}
function lemonMesh(x,z){
 const g=new THREE.Group();const body=new THREE.Mesh(new THREE.SphereGeometry(.27,16,12),mat(0xe4d93e));body.scale.set(1.15,.8,.8);g.add(body);
 const tip=new THREE.Mesh(new THREE.ConeGeometry(.07,.16,8),mat(0x6c9137));tip.position.set(.29,.02,0);tip.rotation.z=-Math.PI/2;g.add(tip);
 g.position.set(x,.35,z);scene.add(g);lemons.push(g);
}
function tree(x,z){
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.18,1.1,7),mat(0x775137));trunk.position.set(x,.55,z);scene.add(trunk);
 const crown=new THREE.Mesh(new THREE.SphereGeometry(.8,10,8),mat(0x47794a));crown.position.set(x,1.45,z);scene.add(crown);
 for(let i=0;i<3;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.1,8,6),mat(0xe1d33c));l.position.set(x+(Math.random()-.5)*.9,1.2+Math.random()*.7,z+(Math.random()-.5)*.9);scene.add(l)}
}
function init(){
 if(!window.THREE){toast('برای اجرای سه‌بعدی به اینترنت نیاز است.');return}
 renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x9ab878);scene.fog=new THREE.Fog(0x9ab878,18,42);
 camera=new THREE.PerspectiveCamera(55,1,.1,100);
 scene.add(new THREE.HemisphereLight(0xe8f5dc,0x536344,2));
 const sun=new THREE.DirectionalLight(0xfff2d4,2.2);sun.position.set(-7,14,8);sun.castShadow=true;scene.add(sun);
 ground=new THREE.Mesh(new THREE.PlaneGeometry(50,50),mat(0x789b60));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 // yard paths and fence
 box(9,.08,2.2,0xc9b78a,0,0.03,-2.7);box(2.2,.08,10,0xc9b78a,3.4,.04,1);
 for(let i=-10;i<=10;i++){box(.15,.65,.15,0xe5dfc9,i*.85,.32,-9.2);if(i<10)box(.7,.12,.12,0xe5dfc9,i*.85+.4,.55,-9.2)}
 // lemon orchard
 for(let i=0;i<22;i++){let x=(Math.random()-.5)*17,z=(Math.random()-.5)*15;if(Math.abs(x)<2&&Math.abs(z)<2)z+=4;tree(x,z)}
 // machine shed
 box(4,.25,3,0x665b42,4,.15,-3);box(4,.2,3,0x8d7048,4,2,-3);box(.18,2.2,3,0x735a3e,2,1,-3);box(.18,2.2,3,0x735a3e,6,1,-3);
 machine=new THREE.Group();machine.position.set(4,.3,-3);scene.add(machine);
 const base=new THREE.Mesh(new THREE.BoxGeometry(1.5,.7,1.1),mat(0x526c4c));base.position.y=.45;machine.add(base);
 const tank=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.75,16),mat(0xd9d7b9));tank.position.set(0,1.15,0);machine.add(tank);
 const top=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.12,16),mat(0x667c50));top.position.y=1.58;machine.add(top);
 const pipe=new THREE.Mesh(new THREE.BoxGeometry(.12,.5,.12),mat(0xb8b9a4));pipe.position.set(.55,.75,0);machine.add(pipe);
 player=new THREE.Group();scene.add(player);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.55,4,8),mat(0x344e43));torso.position.y=.85;player.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),mat(0xd7aa83));head.position.y=1.38;player.add(head);
 const legs=mat(0x293b35);for(let x of [-.14,.14]){let leg=new THREE.Mesh(new THREE.BoxGeometry(.13,.48,.16),legs);leg.position.set(x,.25,0);player.add(leg)}
 player.position.set(0,0,2);
 for(let i=0;i<35;i++)lemonMesh((Math.random()-.5)*16,(Math.random()-.5)*14);
 function resize(){const r=canvas.getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}
 new ResizeObserver(resize).observe(canvas);resize();
 animate();
}
function nearestLemon(){let best=null,dist=1.8;lemons.forEach((l,i)=>{let d=l.position.distanceTo(player.position);if(d<dist){dist=d;best=i}});return best}
function interact(){
 let idx=nearestLemon();
 if(idx!==null){
   if(state.held>=state.capacity){toast('سبدت پر شده! اول آب‌گیری کن.');return}
   const l=lemons.splice(idx,1)[0];scene.remove(l);state.held++;state.lemons++;update();toast('یک لیمو برداشتی 🍋');return;
 }
 if(player.position.distanceTo(new THREE.Vector3(4,0,-3))<3.2){press();return}
 toast('به لیمو یا دستگاه آب‌گیری نزدیک شو.');
}
function press(){
 if(state.held<1){toast('اول چند لیمو جمع کن!');return}
 const n=Math.min(state.held,state.pressRate);state.held-=n;state.lemons=Math.max(0,state.lemons-n);state.juice+=n;state.pressed+=n;update();toast(n+' لیمو آب‌گیری شد!');
}
function sell(){if(state.juice<1){toast('هنوز آب‌لیمو برای فروش نداری.');return}let earned=state.juice*state.value;state.money+=earned;toast(state.juice+' لیوان فروختی؛ $'+earned+' درآمد!');state.juice=0;update()}
function upgrade(key,cost,fn){if(state.money<cost){toast('پول کافی نداری. آب‌لیمو بفروش!');return}state.money-=cost;fn();state.level++;update();toast('ارتقا با موفقیت انجام شد.')}
$('pressBtn').onclick=press;$('sellBtn').onclick=sell;
$('capacityUpgrade').onclick=()=>upgrade('cap',25,()=>state.capacity+=5);
$('speedUpgrade').onclick=()=>upgrade('speed',40,()=>state.pressRate++);
$('valueUpgrade').onclick=()=>upgrade('value',60,()=>state.value++);
$('mobileAction').onclick=interact;
window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')interact()});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('[data-move]').forEach(b=>{
 const k=b.dataset.move, mapping={forward:'w',back:'s',left:'a',right:'d'};
 b.addEventListener('touchstart',e=>{e.preventDefault();keys[mapping[k]]=true},{passive:false});
 ['touchend','touchcancel'].forEach(ev=>b.addEventListener(ev,()=>keys[mapping[k]]=false));
});
function animate(){
 requestAnimationFrame(animate);
 if(player){
  let dx=0,dz=0;if(keys.w||keys.arrowup)dz-=1;if(keys.s||keys.arrowdown)dz+=1;if(keys.a||keys.arrowleft)dx-=1;if(keys.d||keys.arrowright)dx+=1;
  if(dx||dz){let len=Math.hypot(dx,dz);dx/=len;dz/=len;player.position.x+=dx*.095;player.position.z+=dz*.095;player.position.x=THREE.MathUtils.clamp(player.position.x,-9,9);player.position.z=THREE.MathUtils.clamp(player.position.z,-8,8);player.rotation.y=Math.atan2(dx,dz)}
  const target=new THREE.Vector3(player.position.x+5,6.5,player.position.z+8);camera.position.lerp(target,.08);camera.lookAt(player.position.x,0,player.position.z-1);
  if(machine)machine.rotation.y=Math.sin(Date.now()*.001)*.015;
  renderer.render(scene,camera);
 }
}
update();init();
})();