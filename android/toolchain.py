"""Download a project-local compiler, Android platform and tools. No global SDK changes."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock
import subprocess,hashlib,zipfile,os,sys,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
sdk=root/'output/android/sdk'
sdk.mkdir(exist_ok=True,parents=True)
maven='https://repo.maven.apache.org/maven2/'
google='https://dl.google.com/android/repository/'
def download(url,dest,size=None,check=None):
 dest.parent.mkdir(parents=True,exist_ok=True)
 if not dest.exists() or (size and dest.stat().st_size!=size):
  print('Downloading',dest.name,flush=True)
  part=dest.with_name(dest.name+'.part')
  subprocess.run(['curl.exe','--connect-timeout','15','--max-time','520','--retry','3','--retry-all-errors','-fLsS',url,'-o',str(part)],check=True)
  if size and part.stat().st_size!=size:raise ValueError('incomplete '+url+' '+str(part.stat().st_size))
  part.replace(dest)
 if check:
  with dest.open('rb') as stream:
   h=hashlib.file_digest(stream,'sha1' if len(check)==40 else 'sha256').hexdigest()
  if h!=check.strip():raise ValueError('checksum mismatch '+str(dest))
 return dest
manifest_lock=Lock()
def arch(tag):
 sysimg=tag.startswith('system-images;')
 base=google+('sys-img/android/' if sysimg else '')
 file='sys-img2-3.xml' if sysimg else 'repository2-3.xml'
 with manifest_lock:
  xml=download(base+file,sdk/('sys.xml' if sysimg else 'repository.xml'))
 for x in ET.parse(xml).getroot().findall('remotePackage'):
  if x.get('path')!=tag or x.find('channelRef') is not None and x.find('channelRef').get('ref')!='channel-0':continue
  for a in x.findall('archives/archive'):
   if a.findtext('host-os') not in (None,'windows'):continue
   name=a.findtext('complete/url')
   dest=sdk/Path(*tag.split(';'))
   if (dest/'source.properties').exists():return
   z=download(base+name,sdk/name,int(a.findtext('complete/size')),a.findtext('complete/checksum'))
   with zipfile.ZipFile(z) as f:
    prefix=f.namelist()[0].split('/')[0]+'/'
    dest.mkdir(exist_ok=True,parents=True)
    for info in f.infolist():
     if info.filename.startswith(prefix) and not info.is_dir():
      info.filename=info.filename[len(prefix):]
      f.extract(info,dest)
   print('Ready',tag,flush=True)
   return
 raise ValueError(tag)
def jar(spec):
 org,name,version=spec.split(':')
 filename=name+'-'+version+'.jar'
 url=maven+org.replace('.','/')+'/'+name+'/'+version+'/'+filename
 target=sdk/'kotlinc'/filename
 if target.exists() and zipfile.is_zipfile(target):return
 digest=subprocess.check_output(['curl.exe','--retry','3','-fsSL',url+'.sha1']).decode().strip().split(' ')[0]
 download(url,target,check=digest)
if __name__=='__main__':
 deps=['org.jetbrains.kotlin:kotlin-'+s+':2.1.20' for s in ['compiler-embeddable','stdlib','script-runtime','daemon-embeddable']]
 deps+=['org.jetbrains.kotlin:kotlin-reflect:1.6.10','org.jetbrains.intellij.deps:trove4j:1.0.20200330','org.jetbrains.kotlinx:kotlinx-coroutines-core-jvm:1.8.0','org.jetbrains:annotations:13.0']
 with ThreadPoolExecutor(5) as pool:
  futures=([pool.submit(arch,s) for s in sys.argv[1:]] if len(sys.argv)>1 else [pool.submit(arch,s) for s in ['platforms;android-35','build-tools;35.0.0','platform-tools']]+[pool.submit(jar,s) for s in deps])
  if len(sys.argv)==1:
   futures.append(pool.submit(download,'https://dl.google.com/dl/android/maven2/com/android/tools/r8/8.8.34/r8-8.8.34.jar',sdk/'r8-8.8.34.jar',17787931,'5fe5fee1a0233cc422d5326484073b3df8aac28d'))
  for f in futures:f.result()
