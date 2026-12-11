import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js';

const canvas = document.getElementById('car3d');
if (!canvas) throw new Error('3D canvas missing');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x080606, 13, 30);
const camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
camera.position.set(8.7, 5.2, 9.5);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, .8, 0); controls.enableDamping = true; controls.dampingFactor = .055;
controls.enablePan = false; controls.enableZoom = false; controls.minPolarAngle = .35; controls.maxPolarAngle = 1.48; controls.autoRotate = true; controls.autoRotateSpeed = .55;
scene.add(new THREE.HemisphereLight(0xffe8df, 0x171820, 2.0));
const key = new THREE.DirectionalLight(0xffe9e1, 3.4); key.position.set(-4, 8, 6); scene.add(key);
const rimLight = new THREE.DirectionalLight(0x9db8ff, 2.2); rimLight.position.set(4, 4, -7); scene.add(rimLight);
const redLight = new THREE.PointLight(0xc42a2a, 18, 12); redLight.position.set(-3, 2.3, 3); scene.add(redLight);
const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 96), new THREE.MeshStandardMaterial({ color: 0x090808, roughness: .82, metalness: .15 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -.045; scene.add(floor);
const grid = new THREE.GridHelper(24, 48, 0x302324, 0x171516); grid.position.y = -.035; grid.material.transparent = true; grid.material.opacity = .23; scene.add(grid);
const car = new THREE.Group(); scene.add(car);
const paintMat = new THREE.MeshPhysicalMaterial({ color: 0xb3171d, metalness: .82, roughness: .22, clearcoat: 1, clearcoatRoughness: .12 });
const carbon = new THREE.MeshStandardMaterial({ color: 0x111214, metalness: .55, roughness: .34 });
const glass = new THREE.MeshPhysicalMaterial({ color: 0x111a22, metalness: .45, roughness: .12, transmission: .12, transparent: true, opacity: .9 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x090a0c, roughness: .88 });
const metal = new THREE.MeshStandardMaterial({ color: 0x8c9298, metalness: .9, roughness: .22 });
const brake = new THREE.MeshStandardMaterial({ color: 0xb51e22, metalness: .35, roughness: .45 });
function mesh(geo, mat, parent=car, pos=[0,0,0], scale=null){const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(scale)m.scale.set(...scale);parent.add(m);return m;}
function box(w,h,d,mat,pos, bevel=0){let g=new THREE.BoxGeometry(w,h,d,2,1,2);return mesh(g,mat,car,pos);}
// Sculpted low body, hood and rear deck.
box(5.85,.48,2.18,paintMat,[0,.72,0]);
box(2.05,.34,2.12,paintMat,[-1.78,.99,0]);
box(1.48,.38,2.08,paintMat,[2.02,.96,0]);
const cabinShape = new THREE.Shape();
cabinShape.moveTo(-1.22,0); cabinShape.lineTo(-.78,.76); cabinShape.quadraticCurveTo(-.68,.88,-.48,.9); cabinShape.lineTo(.72,.86); cabinShape.quadraticCurveTo(.9,.84,1.05,.63); cabinShape.lineTo(1.48,0); cabinShape.closePath();
const cabinGeo = new THREE.ExtrudeGeometry(cabinShape,{depth:1.72,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.045,bevelThickness:.045}); cabinGeo.translate(0,1.0,-.86);
mesh(cabinGeo,paintMat);
// Panoramic windshield and side glass panels.
const wind=mesh(new THREE.BoxGeometry(1.18,.025,1.55),glass,car,[-.54,1.62,0]);wind.rotation.z=-.42;
const rearGlass=mesh(new THREE.BoxGeometry(.92,.025,1.55),glass,car,[.91,1.58,0]);rearGlass.rotation.z=.48;
for(const side of [-1,1]){
  const sideGlass=mesh(new THREE.BoxGeometry(1.35,.43,.025),glass,car,[.02,1.48,side*.872]);sideGlass.rotation.z=-.05;
  // side skirts and mirrors
  box(4.5,.12,.12,carbon,[0,.47,side*1.12]);
  const mirror=mesh(new THREE.SphereGeometry(.12,16,12),paintMat,car,[-.9,1.42,side*1.12]);mirror.scale.set(1.3,.55,.7);
  // door blade and handle
  box(1.55,.035,.018,metal,[.18,.79,side*1.101]);
  box(.25,.035,.025,carbon,[.72,1.0,side*1.105]);
}
// Front splitter, rear diffuser, wing and intakes.
box(1.0,.09,2.35,carbon,[-2.92,.47,0]);box(.85,.12,2.3,carbon,[2.93,.48,0]);
box(.16,.42,1.95,carbon,[2.72,1.36,0]);box(1.05,.09,2.35,carbon,[2.58,1.56,0]);
for(const z of [-.72,.72]){box(.5,.12,.08,carbon,[-2.4,.74,z]);box(.48,.08,.08,carbon,[2.6,.7,z]);}
// Headlights and rear lamps.
const led=new THREE.MeshStandardMaterial({color:0xe9f3ff,emissive:0x9bbdff,emissiveIntensity:2.4});
for(const z of [-.78,.78]){let h=mesh(new THREE.BoxGeometry(.42,.055,.22),led,car,[-2.87,.91,z]);h.rotation.y=z>0?-.12:.12;let tail=mesh(new THREE.BoxGeometry(.3,.055,.22),new THREE.MeshStandardMaterial({color:0xff2028,emissive:0x8c0008,emissiveIntensity:2}),car,[2.92,.91,z]);}
// Wheels: actual 3D tyres, brake discs, calipers and selectable forged rim styles.
const wheelGroups=[];
function makeWheel(x,z){
 const group=new THREE.Group();group.position.set(x,.59,z);car.add(group);
 const tire=mesh(new THREE.TorusGeometry(.49,.145,18,64),rubber,group,[0,0,0]);
 const sidewall=mesh(new THREE.CylinderGeometry(.405,.405,.12,48),rubber,group,[0,0,0]);sidewall.rotation.x=Math.PI/2;
 const disc=mesh(new THREE.CylinderGeometry(.31,.31,.035,48),metal,group,[0,0,z>0?.09:-.09]);disc.rotation.x=Math.PI/2;
 const cal=mesh(new THREE.BoxGeometry(.13,.3,.11),brake,group,[.22,.04,z>0?.12:-.12]);
 const rimGroup=new THREE.Group();group.add(rimGroup);
 const hub=mesh(new THREE.CylinderGeometry(.075,.075,.09,24),metal,rimGroup,[0,0,z>0?.16:-.16]);hub.rotation.x=Math.PI/2;
 const spokes=[];
 for(let i=0;i<10;i++){let s=mesh(new THREE.BoxGeometry(.045,.31,.055),metal,rimGroup,[0,.19,z>0?.16:-.16]);s.rotation.z=i*Math.PI/5;spokes.push(s)}
 const ring=mesh(new THREE.TorusGeometry(.32,.025,8,48),metal,rimGroup,[0,0,z>0?.16:-.16]);
 wheelGroups.push({group,rimGroup,spokes,ring,disc,cal});
}
for(const x of [-2.0,2.0])for(const z of [-1.12,1.12])makeWheel(x,z);
// Front badge and rear vents.
const badge=mesh(new THREE.CylinderGeometry(.075,.075,.025,32),metal,car,[-2.98,.83,0]);badge.rotation.x=Math.PI/2;
const paintOptions=[0xb3171d,0xc45a25,0x383a3d,0xc5bdb1];
let selectedPaint=0, selectedWheel=0, selectedStep=0;
function applyConfig(){paintMat.color.setHex(paintOptions[selectedPaint]);wheelGroups.forEach((w,i)=>{const isMesh=selectedWheel===1;const isTurbine=selectedWheel===2;w.spokes.forEach((s,j)=>{if(isMesh){s.material=carbon;s.scale.x=1.5;s.scale.y=.8;}else if(isTurbine){s.material=metal;s.scale.x=.65;s.scale.y=1.28;s.rotation.z=j*Math.PI/5+.18;}else{s.material=metal;s.scale.x=1;s.scale.y=1;}});w.ring.material=isTurbine?carbon:metal;});}
function readState(){const paint=document.querySelector('.tk.active');const wheel=document.querySelector('.wc.selected');const tabs=[...document.querySelectorAll('#darkTabs .tab')];const active=tabs.find(t=>t.classList.contains('active'));if(paint)selectedPaint=Math.max(0,[...document.querySelectorAll('.tk')].indexOf(paint));if(wheel)selectedWheel=Math.max(0,[...document.querySelectorAll('.wc')].indexOf(wheel));if(active)selectedStep=Number(active.dataset.step);applyConfig();controls.autoRotate=selectedStep===0;}
const observer=new MutationObserver(readState);observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
function resize(){const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(canvas);window.addEventListener('resize',resize);resize();applyConfig();
const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const t=clock.getElapsedTime();if(selectedStep===1){camera.position.lerp(new THREE.Vector3(5.2,2.5,5.5),.025);controls.target.lerp(new THREE.Vector3(1.9,.65,0),.025);}else if(selectedStep===2){camera.position.lerp(new THREE.Vector3(0,5.3,7.2),.02);controls.target.lerp(new THREE.Vector3(0,1.0,0),.02);}else{camera.position.lerp(new THREE.Vector3(8.7,5.2,9.5),.018);controls.target.lerp(new THREE.Vector3(0,.8,0),.018);}controls.update();renderer.render(scene,camera);}
animate();
