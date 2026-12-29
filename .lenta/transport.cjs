const C=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),{execFileSync:run}=require('node:child_process');
const mode=process.env.BUILD_OS, root=process.env.RUNNER_TEMP, local=f=>path.join(root,f), field=f=>path.join('.lenta',f);
const sha=b=>C.createHash('sha256').update(b).digest('hex');
const keyname='302a300506032b656e032100659421ae78699767cab10b32e42e101c9fefeeee0848754517efa8700ca24261';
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
  const key=Buffer.from(C.hkdfSync('sha256',shared,'lenta-1.5.0-release',mode,32));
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
  const base=read('p15a');
  if(sha(base)!=='f19001ec0be5d0e5295f703e7dec618dba211f8b9e4b56af0a216ec51ea13919')throw Error('base hash');
  fs.writeFileSync('previous.apk',base);
  const b=revised(base,read('r15a'));
  if(sha(b)!=='6916f6acf115b26334dc1499fb6d151df5cdccdf49c68ce80fe00c576db5c479')throw Error('APK hash');
  const signed=revised(b,read('u15a'));
  if(sha(signed)!=='85ceb102cb173db5fe02b486df0eda155a33f339872d49fc950ecff3b430c513')throw Error('signed hash');
  fs.writeFileSync('signed.apk',signed)
 }else{
  const b=revised(read('p15w'),read('r15w'));
  if(sha(b)!=='ede0b58e3b703591065863a59da7a57ad9262e6b6abc8db4e2624a59c8ee558c')throw Error('Windows hash');
  fs.writeFileSync('windows.zip',b)
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
