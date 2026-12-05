#!/usr/bin/env node
/* Optional experiment for encrypting a packed code payload before packaging.
   Not an application loader, not configured in any release workflow. */
"use strict";
const crypto=require("node:crypto");
const fs=require("node:fs");
const MAGIC=Buffer.from("LA7CODE1","ascii");
const HEADER=40, TAG=16, LIMIT=96*1024*1024;
const ITERATIONS=600000;
function derive(pass,salt,iterations){
 if(typeof pass!=="string"||!pass.length)throw new Error("No passphrase was supplied");
 return crypto.pbkdf2Sync(pass.normalize("NFC"),salt,iterations,32,"sha256");
}
function seal(plain,pass){
 if(!Buffer.isBuffer(plain)||!plain.length||plain.length>LIMIT)throw new Error("Invalid code payload size");
 if(typeof pass!=="string"||[...pass.normalize("NFC")].length<16)throw new Error("Use a strong, independent passphrase (at least 16 characters)");
 const header=Buffer.alloc(HEADER);
 MAGIC.copy(header,0); header.writeUInt32BE(ITERATIONS,8);
 const salt=crypto.randomBytes(16),nonce=crypto.randomBytes(12);
 salt.copy(header,12); nonce.copy(header,28);
 const key=derive(pass,salt,ITERATIONS);
 try {
  const cipher=crypto.createCipheriv("aes-256-gcm",key,nonce,{authTagLength:TAG});
  cipher.setAAD(header);
  const payload=Buffer.concat([cipher.update(plain),cipher.final()]);
  return Buffer.concat([header,payload,cipher.getAuthTag()]);
 } finally { key.fill(0); }
}
function open(box,pass){
 if(!Buffer.isBuffer(box)||box.length<=HEADER+TAG||box.length>LIMIT+HEADER+TAG
   ||!box.subarray(0,8).equals(MAGIC)||box.readUInt32BE(8)!==ITERATIONS)throw new Error("Unsupported or damaged code package");
 const header=box.subarray(0,HEADER);
 const key=derive(pass,header.subarray(12,28),ITERATIONS);
 let plain;
 try{
  const dec=crypto.createDecipheriv("aes-256-gcm",key,header.subarray(28,40),{authTagLength:TAG});
  dec.setAAD(header); dec.setAuthTag(box.subarray(-TAG));
  // update() can return bytes before authentication. Do not return or write
  // those bytes until final() succeeds.
  plain=dec.update(box.subarray(HEADER,-TAG));
  dec.final();
  return plain;
 }catch(e){
  if(plain)plain.fill(0);
  throw new Error("Incorrect passphrase or damaged code package");
 }finally{key.fill(0);}
}
if(require.main===module){
 try{
  const [op,input,output,...excess]=process.argv.slice(2);
  if(!["seal","open"].includes(op)||!input||!output||excess.length||process.stdin.isTTY){
   throw new Error("Usage: code-vault.cjs seal|open INPUT OUTPUT, with the passphrase supplied on protected standard input");
  }
  const pass=fs.readFileSync(0,"utf8").replace(/\r?\n$/,"");
  const size=fs.statSync(input).size;
  if(size>LIMIT+HEADER+TAG)throw new Error("Input is larger than the code-payload limit");
  const data=fs.readFileSync(input);
  const result=op==="seal"?seal(data,pass):open(data,pass);
  // Never change an existing package or existing extracted code.
  fs.writeFileSync(output,result,{flag:"wx",mode:0o600});
 }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={seal,open};
