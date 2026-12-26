const {createSmartHomeServer}=require('../src/app');
const {devices}=require('../../shared/houseConfig.json');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {once}=require('node:events');
async function run(){
 const s=await createSmartHomeServer({dbFilePath:':memory:',rpcUrl:'http://127.0.0.1:59999',autoStartSimulation:false,autoBatchThreshold:0});
 try{
 s.server.listen(0,'127.0.0.1');await once(s.server,'listening');
 const data={date:new Date(),roles:[],scenes:[],ac:[],lights:[],batches:[],smoke:[]};
 async function req(url,body,status=200){
  const r=await fetch('http://127.0.0.1:'+s.server.address().port+'/api/'+url,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{});
  const json=await r.json();assert.equal(r.status,status,JSON.stringify(json));return json;
 }
 const state=()=>req('state');
 const find=(x,id)=>x.devices.find(v=>v.id===id);
 const cmd=(id,flag,role='ADMIN',value,status)=>req('devices/'+id+'/control',{state:flag,role,value},status);
 const roles=['GUEST','RESIDENT','ADMIN'];
 for(const role of roles)for(const d of devices){
  const before=find(await state(),d.id).state;
  const allow=roles.indexOf(role)>=roles.indexOf(d.minRole);
  const status=allow?200:403;
  await cmd(d.id,!before,role,undefined,status);
  const after=find(await state(),d.id).state;
  assert.equal(after,allow?!before:before);
  data.roles.push({role,id:d.id,before,after,status});
 }
 for(const role of roles){
  for(const d of devices)await cmd(d.id,d.type!=='door_lock');
  const result=await req('scenes/execute',{role,action:'AWAY_MODE'});
  const x=await state();
  data.scenes.push({role,count:result.updatedDevices.length,on:x.devices.filter(d=>d.type!=='door_lock'&&d.state).map(d=>d.id),locked:find(x,'entrance_lock').state});
 }
 for(const v of [12,16,20,23,27,30,35]){
  await cmd('living_ac',true,'RESIDENT',v);
  const x=await state();
  data.ac.push([v,find(x,'living_ac').value,x.rooms.find(r=>r.id==='living_room').sensors.power_w]);
 }
 await cmd('living_ac',false);
 for(const v of [0,5,10,25,50,75,100]){
  await cmd('living_light',v>0,'GUEST',v);
  const x=await state();
  data.lights.push([v,find(x,'living_light').value,x.rooms.find(r=>r.id==='living_room').sensors.power_w]);
 }
 for(const on of [true,false]){
  await cmd('kitchen_plug',on);
  for(let n=1;n<=2;n++){
   await req('demo/smoke',{roomId:'kitchen'});
   const x=await state();
   data.smoke.push([on,n,find(x,'kitchen_plug').state,x.alerts.filter(a=>a.severity==='CRITICAL').length,(await req('blockchain/logs')).criticalCommands.length]);
  }
  await req('demo/restore',{});
 }
 await req('blockchain/commit-batch',{});
 for(const size of [4,8,20,40,100]){
  for(let repeat=1;repeat<=3;repeat++){
   for(let j=0;j<size/4;j++)await s.engine.runSensorTick();
   const b=await req('blockchain/commit-batch',{});
   assert.equal(b.recordCount,size);
   const batchId=b.batchId;
   const verify=async(expected)=>{
    const start=performance.now();
    const result=await req('blockchain/verify',{batchId});
    assert.equal(result.integrityStatus,expected);
    return +(performance.now()-start).toFixed(3);
   };
   const clean=await verify('VERIFIED');
   await req('demo/tamper',{batchId});
   const changed=await verify('TAMPERED');
   await req('demo/restore',{});
   const restored=await verify('VERIFIED');
   data.batches.push({size,repeat,batchId,clean,changed,restored});
  }
 }
 fs.writeFileSync(path.join(__dirname,'../../report/extended-results.json'),JSON.stringify(data,null,2));
 console.log(data.scenes,data.ac,data.lights,data.smoke,data.batches.length);
 }finally{await s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
