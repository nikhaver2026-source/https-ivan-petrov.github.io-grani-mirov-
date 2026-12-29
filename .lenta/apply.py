from pathlib import Path as P
import zlib,json,sys,base64,hashlib,zipfile
f=P(sys.argv[1]);original=f.read_bytes();w=f.name=='windows.zip'
with zipfile.ZipFile(f) as z:
 h=z.read('Lenta-44.html' if w else 'assets/game.html')
 a=h.index(b'})([[')+3
 audio=json.loads(h[a:h.index(b');\n</script>',a)].decode())[1][2].encode()
ops=json.loads(zlib.decompress(P('changes.bin').read_bytes()))
out=b''.join(audio if op=='audio' else original[op[0]:op[0]+op[1]] if isinstance(op,list) else base64.b64decode(op) for op in ops)
assert hashlib.sha256(out).hexdigest()==('8c586a7d925acc562d86b52d5c65c65aeec9b4c7f6e3870187ec9aecd84f024b' if w else 'dfdde6a211d024d1416c6ddc722f875efb1c7636e906403a0fa153ed71027d67')
f.write_bytes(out)
