#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict"), crypto=require("node:crypto");
const {seal,open}=require("../tools/code-vault.cjs");
const pass=crypto.randomBytes(22).toString("base64url")+"-й";
const plain=Buffer.from('window.LAB = {text:"Проверка игры", count: 7};\n',"utf8");
const a=seal(plain,pass),b=seal(plain,pass);
assert.notDeepEqual(a,b,"independent packages use independent salt and nonce");
assert.equal(a.includes(plain),false);
assert.equal(a.includes(Buffer.from(pass)),false);
assert.deepEqual(open(a,pass.normalize("NFD")),plain);
assert.throws(()=>open(a,pass+"!"),/Incorrect passphrase/);
const altered=Buffer.from(a);altered[40]^=0x20;
assert.throws(()=>open(altered,pass),/damaged code package/);
const header=Buffer.from(a);header[8]^=0x40;
assert.throws(()=>open(header,pass),/Unsupported or damaged/);
assert.throws(()=>open(a.subarray(0,a.length-1),pass),/damaged code package/);
assert.throws(()=>seal(plain,"short"),/strong, independent/);
console.log("OK authenticated round-trip, independent ciphertext, wrong passphrase, modified payload/header, truncation");
