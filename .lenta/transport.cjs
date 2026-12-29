const C=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),{execFileSync:run}=require('node:child_process');
const mode=process.env.BUILD_OS, root=process.env.RUNNER_TEMP, local=f=>path.join(root,f), field=f=>path.join('.lenta',f);
const sha=b=>C.createHash('sha256').update(b).digest('hex');
const keyname='302a300506032b656e03210034754fe217ef7db8844a7d7c03ab25dfd29950d625eeae7fa0ac94759fc9c27d';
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
  const key=Buffer.from(C.hkdfSync('sha256',shared,'lenta-1.1.0-release',mode,32));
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
 if(mode==='android'){
  const b=read('rphone');if(sha(b)!=='1412f12132e724617d707058192ef4737ce83ab4ed2c544bb5641199ab2808fb')throw Error('APK hash');
  fs.writeFileSync('phone.apk',b)
 }else{
  const b=Buffer.concat([read('rbase').subarray(0,27479165),read('rtail')]);
  if(sha(b)!=='6415653607642b346dbe9d42b92c5b089c7130d074353ddb2dfa38a45fa0e1a8')throw Error('Windows hash');
  fs.writeFileSync('windows.zip',b)
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
