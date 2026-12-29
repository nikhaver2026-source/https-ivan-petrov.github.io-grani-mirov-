import base64,json,struct,zipfile
def entries(name):
 f=zipfile.ZipFile(name)
 a=open(name,'rb').read()
 chunks={}
 for inf in f.infolist():
  h=inf.header_offset
  x,y=struct.unpack_from('<HH',a,h+26)
  chunks[inf.filename]=(h+30+x+y,inf.compress_size)
 return a,chunks
prev,S=entries('phone.apk')
out,T=entries('signed.apk')
v=0;ops=[]
def add(z):
 if z:ops.append(base64.b64encode(z).decode())
for name,(at,size) in sorted(T.items(),key=lambda it:it[1][0]):
 if name in S and size>=128:
  old,n=S[name]
  if n==size and prev[old:old+n]==out[at:at+n]:
   add(out[v:at]);ops.append([old,size]);v=at+size
add(out[v:])
open('delta.json','w').write(json.dumps(ops,separators=(',',':')))
