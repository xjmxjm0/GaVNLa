"""Build offline with a local JDK + platform toolchain. Run android/toolchain.py first."""
from pathlib import Path
from xml.etree import ElementTree
import os,sys,subprocess,shutil,zipfile,secrets
base=Path(__file__).resolve().parent
root=base.parent
out=root/'output/android'
sdk=out/'sdk'
bt=sdk/'build-tools/35.0.0'
platform=sdk/'platforms/android-35/android.jar'
jars=sdk/'kotlinc'
lib=jars/'kotlin-stdlib-2.1.20.jar'
jdk=Path(shutil.which('javac') or 'javac').resolve().parent
if os.getenv('GAVNLA_JDK'):jdk=Path(os.environ['GAVNLA_JDK'])/'bin'
os.chdir(root)
def run(*args,**kw):
 subprocess.run([str(x) for x in args],check=True,**kw)
def java(*args):
 run(jdk/'java.exe','-Xmx1550m','-Dfile.encoding=UTF-8',*args)
out.mkdir(exist_ok=True,parents=True)
(out/'dex').mkdir(exist_ok=True)
if '--web' not in sys.argv:
 java('-cp',jars/'*','org.jetbrains.kotlin.cli.jvm.K2JVMCompiler','-no-jdk','-no-stdlib','-no-reflect','-jvm-target','1.8','-classpath',os.pathsep.join([str(platform),str(lib)]),'-d',out/'shell.jar',base/'MainActivity.kt')
 java('-cp',sdk/'r8-8.8.34.jar','com.android.tools.r8.D8','--min-api','26','--lib',platform,'--output',out/'dex',out/'shell.jar',lib,jars/'annotations-13.0.jar')
if '--native' in sys.argv:sys.exit()
run('node','android/web.mjs')
run(bt/'aapt2.exe','compile','--dir',base/'res','-o',out/'resources.zip')
run(bt/'aapt2.exe','link','--manifest',base/'AndroidManifest.xml','-I',platform,'-A',out/'assets','-o',out/'base.apk',out/'resources.zip')
with zipfile.ZipFile(out/'base.apk') as baseapk, zipfile.ZipFile(out/'merged.apk','w') as package:
 for entry in baseapk.infolist():package.writestr(entry.filename,baseapk.read(entry),compress_type=entry.compress_type)
 for file in (out/'dex').glob('classes*.dex'):package.write(file,file.name,compress_type=zipfile.ZIP_DEFLATED)
run(bt/'zipalign.exe','-f','-p','4',out/'merged.apk',out/'ready.apk')
# Unique local signing material. Keep it outside the checkout, on this machine.
priv=Path(os.environ['LOCALAPPDATA'])/'GaVNLa'/'android-signing'
priv.mkdir(exist_ok=True,parents=True)
key=priv/'preview.p12';password=priv/'preview.pass'
if not key.exists():
 password.write_text(secrets.token_urlsafe(36),encoding='ascii')
 run(jdk/'keytool.exe','-genkeypair','-storetype','PKCS12','-keystore',key,'-storepass:file',password,'-alias','gavnla','-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=GaVNLa Android Preview')
manifest=ElementTree.parse(base/'AndroidManifest.xml').getroot()
version=manifest.attrib['{http://schemas.android.com/apk/res/android}versionName']
apk=out/f'GaVNLa-{version}.apk'
signer=bt/'lib/apksigner.jar'
java('-jar',signer,'sign','--ks',key,'--ks-pass','file:'+str(password),'--ks-key-alias','gavnla','--v4-signing-enabled','false','--out',apk,out/'ready.apk')
java('-jar',signer,'verify','--verbose','--print-certs',apk)
run(bt/'zipalign.exe','-c','4',apk)
print(apk,apk.stat().st_size)
