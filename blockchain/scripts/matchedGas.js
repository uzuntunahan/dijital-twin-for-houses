const {ethers}=require('hardhat');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
async function run(){
 const factory=await ethers.getContractFactory('SmartBuildingTwin');
 const rows=[];
 const cost=async tx=>Number((await (await tx).wait()).gasUsed);
 for(const n of [1,4,8,20,40,100]){
  const messages=Array.from({length:n},(_,i)=>['living_room','kitchen','bedroom','entrance'][i%4]+'|T:22.5|H:45|W:120|S:18|'+(1765000000+2*Math.floor(i/4)));
  const payload=JSON.stringify(messages);
  const hash='0x'+createHash('sha256').update(payload).digest('hex');
  const fresh=async()=>{const c=await factory.deploy();await c.waitForDeployment();return c;};
  const a=await fresh(),b=await fresh(),c=await fresh();
  let raw=0;
  for(const message of messages)raw+=await cost(a.storeRawString(message));
  const group=await cost(b.storeRawString(payload));
  const digest=await cost(c.storeBatchHash(1,hash,n));
  rows.push({n,bytes:Buffer.byteLength(payload),raw,group,digest,savingVsGroup:+(100*(1-digest/group)).toFixed(2)});
 }
 console.table(rows);
 fs.writeFileSync(path.join(__dirname,'../../report/matched-gas.json'),JSON.stringify(rows,null,2));
}
run().catch(e=>{console.error(e);process.exitCode=1});
