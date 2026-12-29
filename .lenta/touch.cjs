const C=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),{execFileSync:run}=require('node:child_process');
const mode=process.env.BUILD_OS, root=process.env.RUNNER_TEMP, local=f=>path.join(root,f), field=f=>path.join('.lenta',f);
const sha=b=>C.createHash('sha256').update(b).digest('hex');
const keyname='302a300506032b656e0321008926ad73dd3a570ad5e0c14c85a120fa9fcfbe2ce428a22af40b9bb9238af77d';
function unlock(key,data){
 const cipher=C.createDecipheriv('aes-256-gcm',key,data.subarray(0,12));
 cipher.setAuthTag(data.subarray(-16));
 return Buffer.concat([cipher.update(data.subarray(12,-16)),cipher.final()])
}
async function main(){
 if(process.argv[2]==='announce'){
  const pair=C.generateKeyPairSync('x25519');
  const pub=pair.publicKey.export({type:'spki',format:'der'}).toString('hex');
  const peer=C.createPublicKey({key:Buffer.from(keyname,'hex'),type:'spki',format:'der'});
  const shared=C.diffieHellman({privateKey:pair.privateKey,publicKey:peer});
  const key=Buffer.from(C.hkdfSync('sha256',shared,'lenta-1.4.0-release',mode,32));
  fs.writeFileSync(local('transport.bin'),key,{mode:0o600});
  fs.writeFileSync('announcement.txt',pub);
  fs.appendFileSync(process.env.GITHUB_OUTPUT,'public='+pub+'\n');return
 }
 const key=fs.readFileSync(local('transport.bin'));
 if(process.argv[2]==='return'){
  const out=fs.readFileSync('signed.apk');
  run('python3',['.lenta/difference.py']);
  const ops=JSON.parse(fs.readFileSync('delta.json','utf8'));
  const nonce=C.randomBytes(12),aes=C.createCipheriv('aes-256-gcm',key,nonce);
  const data=Buffer.from(JSON.stringify({digest:sha(out),ops}));
  const packed=Buffer.concat([nonce,aes.update(require('node:zlib').deflateSync(data)),aes.final(),aes.getAuthTag()]).toString('base64');
  for(let j=0;j<packed.length;j+=960)console.log('PACKET_'+j+'='+packed.slice(j,j+960));
  return
 }
 const pub=fs.readFileSync('announcement.txt','utf8');
 const url='https://api.github.com/repos/'+process.env.GITHUB_REPOSITORY+'/contents/.lenta/response-'+pub+'?ref='+encodeURIComponent(process.env.GITHUB_REF_NAME);
 let keys;
 for(let n=0;n<80;n++){
  const reply=await fetch(url,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github.raw+json'}});
  if(reply.ok){keys=JSON.parse(unlock(key,Buffer.from(await reply.text(),'base64')).toString());break}
  await new Promise(resolve=>setTimeout(resolve,8000))
 }
 if(!keys)throw Error('No authorized response');
 function read(n){
  const files=fs.readdirSync('.lenta').filter(f=>f.startsWith(n+'-')&&f.endsWith('.bin')).sort();
  return unlock(Buffer.from(keys[n],'hex'),Buffer.concat(files.map(f=>fs.readFileSync(field(f)))))
 }
 function revised(current,patch){
  const start=4+patch.readUInt32LE(0),ops=JSON.parse(patch.subarray(4,start).toString());
  const src=[current,patch.subarray(start)];
  return Buffer.concat(ops.map(([i,pos,n])=>src[i].subarray(pos,pos+n)));
 }
 if(mode==='android'){
  const base=read('old140'),patch=read('apk140');
  if(sha(base)!=='5e317907b3a042ed4cfb894b2ca0c0fef01ede92a633a38ae455f5fc7cf12bd1')throw Error('base hash');
  fs.writeFileSync('previous.apk',base);
  const start=4+patch.readUInt32LE(0),ops=JSON.parse(patch.subarray(4,start).toString());
  const src=[base,patch.subarray(start)];
  const b=revised(Buffer.concat(ops.map(([i,pos,n])=>src[i].subarray(pos,pos+n))),read('aq140'));
  if(sha(b)!=='c65853ac570e8a734cb4ec8ab9993951f7348b05b385cf76f183fabc209f80e3')throw Error('APK hash');
  const delta=JSON.parse(read('update140').toString());
  const signed=Buffer.concat(delta.ops.map(x=>Array.isArray(x)?b.subarray(x[0],x[0]+x[1]):Buffer.from(x,'base64')));
  if(sha(signed)!=='f19001ec0be5d0e5295f703e7dec618dba211f8b9e4b56af0a216ec51ea13919')throw Error('Update hash')
  fs.writeFileSync('signed.apk',signed)
 }else{
  const b=revised(read('win140'),read('wq140'));
  if(sha(b)!=='e4b48c31f98a72083cdd343a8cf20df09e9f60739bb7b83d171399c7e7a49267')throw Error('Windows hash');
  fs.writeFileSync('windows.zip',b)
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
