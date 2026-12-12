// Encrypt a single already checked package before it leaves the build runner.
const fs = require("node:fs"), crypto = require("node:crypto");
const {pipeline} = require("node:stream/promises");
async function seal(file) {
  const key = crypto.randomBytes(32), iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const wrapped = crypto.publicEncrypt({key:fs.readFileSync("lab/tools/owner.pub"),oaepHash:"sha256"},key);
  const out = file + ".sealed";
  fs.writeFileSync(out, Buffer.concat([wrapped,iv]), {flag:"wx"});
  await pipeline(fs.createReadStream(file),cipher,fs.createWriteStream(out,{flags:"a"}));
  fs.appendFileSync(out,cipher.getAuthTag());
}
seal(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1;});
