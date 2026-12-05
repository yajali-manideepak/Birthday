import * as THREE from './three.module.js';
import { FBXLoader } from './addons/loaders/FBXLoader.js';
import { clone } from './addons/utils/SkeletonUtils.js';
function pointBone(bone,direction){if(!bone)return;const child=bone.children.find(c=>c.isBone);if(!child)return;bone.updateWorldMatrix(true,true);const p=new THREE.Vector3(),q=new THREE.Vector3();bone.getWorldPosition(p);child.getWorldPosition(q);const current=q.sub(p).normalize(),world=bone.getWorldQuaternion(new THREE.Quaternion());world.premultiply(new THREE.Quaternion().setFromUnitVectors(current,direction.clone().normalize()));const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());bone.quaternion.copy(parent.invert().multiply(world));bone.updateWorldMatrix(false,true);}
function bonesFor(root){const list=[];root.traverse(o=>{if(o.isBone)list.push(o)});const find=(part,side)=>list.find(b=>{const n=b.name.toLowerCase().replace(/[^a-z0-9]/g,'');return n.includes(part)&&(!side||n.includes(side+part)||n.includes((side==='l'?'left':'right')+part))});return {list,head:find('head'),spine:find('spine2')||find('spine1'),leftArm:find('upperarm','l'),rightArm:find('upperarm','r'),leftForearm:find('forearm','l'),rightForearm:find('forearm','r'),leftHand:find('hand','l'),rightHand:find('hand','r'),leftThigh:find('thigh','l')||find('upleg','l'),rightThigh:find('thigh','r')||find('upleg','r'),leftCalf:find('calf','l')||find('leg','l'),rightCalf:find('calf','r')||find('leg','r')};}
async function loadHuman(url){let resolveTextures;const texturesReady=new Promise(r=>resolveTextures=r);const errors=[];const manager=new THREE.LoadingManager(()=>resolveTextures());manager.onError=url=>errors.push(url);const textureLoader=new THREE.TextureLoader(manager);manager.addHandler(/\.tga$/i,textureLoader);manager.setURLModifier(url=>{if(/\.(?:tga|png)$/i.test(url)){const base=url.split(/[\\/]/).pop().replace(/\.tga$/i,'.png');return new URL('./assets/textures/'+base,import.meta.url).href;}return url;});const root=await new FBXLoader(manager).loadAsync(new URL(url,import.meta.url).href);await texturesReady;if(errors.length)throw new Error('Character textures did not load. Refresh to retry.');return root;}
export async function populatePeople(people,onProgress){const sources={};let loaded=0;await Promise.all(['female','male','guest-female','guest-male'].map(async id=>{sources[id]=await loadHuman(`./assets/${id}.fbx`);onProgress(++loaded,4);}));
 for(const [index,person] of people.entries()){const modelId=person.userData.modelId||(index===0?'female':index===1?'guest-male':person.userData.female?'guest-female':'male');const model=clone(sources[modelId]);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3());if(size.y<.01)throw new Error('Invalid human model bounds');const scale=(person.userData.female?1.77:1.86)/size.y;model.scale.setScalar(scale);model.position.y=-bounds.min.y*scale;const outfitTint=person.userData.outfit||'#ffffff';model.traverse(mesh=>{if(!mesh.isMesh)return;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;const convert=old=>{const isBody=(old.name||'').toLowerCase().includes('body');const mat=new THREE.MeshStandardMaterial({map:old.map||null,normalMap:old.normalMap||null,color:isBody?outfitTint:0xffffff,roughness:isBody?.58:.76,metalness:isBody?.12:0,transparent:old.transparent||false,opacity:old.opacity??1,alphaMap:old.alphaMap||null,alphaTest:(old.transparent||old.alphaMap)? .3:0,side:THREE.DoubleSide});if(mat.map)mat.map.colorSpace=THREE.SRGBColorSpace;if(mat.normalMap)mat.normalScale.set(.35,.35);return mat;};mesh.material=Array.isArray(mesh.material)?mesh.material.map(convert):convert(mesh.material);});person.add(model);person.updateMatrixWorld(true);const bones=bonesFor(model);if(person.userData.accent&&bones.spine){const trimMat=new THREE.MeshStandardMaterial({color:person.userData.accent,roughness:.3,metalness:.65});const sash=new THREE.Mesh(new THREE.TorusGeometry(.16,.014,8,28),trimMat);sash.rotation.set(Math.PI/2,0,0);sash.scale.set(1.15,.85,1);sash.position.set(0,-.08,0);bones.spine.add(sash);}const fwd=new THREE.Vector3(Math.sin(person.rotation.y),0,Math.cos(person.rotation.y));const right=new THREE.Vector3(Math.cos(person.rotation.y),0,-Math.sin(person.rotation.y));if(person.userData.sitting){pointBone(bones.leftThigh,fwd.clone().add(new THREE.Vector3(0,-.10,0)));pointBone(bones.rightThigh,fwd.clone().add(new THREE.Vector3(0,-.10,0)));pointBone(bones.leftCalf,new THREE.Vector3(0,-1,0).addScaledVector(fwd,.04));pointBone(bones.rightCalf,new THREE.Vector3(0,-1,0).addScaledVector(fwd,.04));person.updateMatrixWorld(true);const hipPos=new THREE.Vector3();if(bones.leftThigh){bones.leftThigh.getWorldPosition(hipPos);model.position.y+=0.58-hipPos.y;person.updateMatrixWorld(true);}pointBone(bones.leftArm,new THREE.Vector3(0,-.86,0).addScaledVector(fwd,.34).addScaledVector(right,.14));pointBone(bones.rightArm,new THREE.Vector3(0,-.86,0).addScaledVector(fwd,.34).addScaledVector(right,-.14));pointBone(bones.leftForearm,fwd.clone().multiplyScalar(.88).add(new THREE.Vector3(0,-.26,0)).addScaledVector(right,-.18));pointBone(bones.rightForearm,fwd.clone().multiplyScalar(.88).add(new THREE.Vector3(0,-.26,0)).addScaledVector(right,.18));}else{pointBone(bones.leftArm,new THREE.Vector3(0,-1,0).addScaledVector(right,.14).addScaledVector(fwd,.04));pointBone(bones.rightArm,new THREE.Vector3(0,-1,0).addScaledVector(right,-.14).addScaledVector(fwd,.04));pointBone(bones.leftForearm,new THREE.Vector3(0,-1,0).addScaledVector(fwd,.16).addScaledVector(right,.04));pointBone(bones.rightForearm,new THREE.Vector3(0,-1,0).addScaledVector(fwd,.16).addScaledVector(right,-.04));}const rest=new Map();for(const b of bones.list)rest.set(b,b.quaternion.clone());person.userData.model=model;person.userData.bones=bones;person.userData.rest=rest;person.userData.ready=true;}
}
export function animatePeople(people,time,dt,player,celebrating,recipient){
  for(const person of people){
    if(!person.userData.ready)continue;
    const {bones,rest}=person.userData,phase=person.userData.phase;
    for(const b of [bones.spine,bones.head,bones.leftArm,bones.rightArm,bones.leftForearm,bones.rightForearm,bones.leftHand,bones.rightHand,bones.leftThigh,bones.rightThigh,bones.leftCalf,bones.rightCalf]){
      if(b&&rest.has(b))b.quaternion.copy(rest.get(b));
    }
    const isRecipient=recipient===person;
    const isSitting=Boolean(person.userData.sitting);

    if(bones.spine){
      bones.spine.rotateX((isRecipient?.04:0)+Math.sin(time*1.35+phase)*.009);
    }
    if(bones.head){
      const yaw=Math.atan2(player.x-person.position.x,player.z-person.position.z)-person.rotation.y;
      bones.head.rotateY(THREE.MathUtils.clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-.42,.42)*.48);
      bones.head.rotateX(Math.sin(time*.8+phase)*.016+(isRecipient?Math.sin(time*3.0)*.04:0));
    }

    if(isSitting){
      const idle=Math.sin(time*.9+phase)*.018;
      if(bones.leftArm)bones.leftArm.rotateX(idle);
      if(bones.rightArm)bones.rightArm.rotateX(-idle);
    }else{
      const sway=Math.sin(time*.9+phase)*.022;
      if(bones.leftArm)bones.leftArm.rotateX(sway);
      if(bones.rightArm)bones.rightArm.rotateX(-sway);
    }
  }
}
