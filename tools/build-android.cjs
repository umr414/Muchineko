/*
 * Small APK build using Android SDK build-tools and a JDK.
 * No Gradle daemon or network downloads are required.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {join} = path;
const root=path.resolve(__dirname,'..');
const local=join(process.env.LOCALAPPDATA||join(os.homedir(),'.local','share'),'Muchineko');
const tools=join(local,'tools');
const sdk=process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || join(tools,'sdk');
const jdk=process.env.JAVA_HOME || join(tools,'jdk17');
const buildTools=join(sdk,'build-tools',process.env.BUILD_TOOLS || '36.0.0');
const platform=join(sdk,'platforms','android-36','android.jar');
const src=join(root,'android','app','src','main');
const out=join(root,'dist','Muchineko.apk');
const minSdk='23';
const ext=process.platform==='win32'?'.exe':'';
const binary=(folder,name)=>join(folder,name+ext);
const java=name=>binary(join(jdk,'bin'),name);
const tool=name=>binary(buildTools,name);
const run=(exe,args,options={})=>execFileSync(exe,args,{stdio:'inherit',windowsHide:true,...options});
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);
for(const file of [platform,java('javac'),tool('aapt2'),tool('zipalign')]) {
  if(!fs.existsSync(file)) throw new Error('Missing '+file+'. Check ANDROID_HOME, BUILD_TOOLS and JAVA_HOME.');
}
fs.mkdirSync(path.dirname(out),{recursive:true});
const temp=fs.mkdtempSync(join(os.tmpdir(),'muchineko-'));
try {
  const res=join(temp,'res.zip'), apk=join(temp,'app.apk'), aligned=join(temp,'aligned.apk');
  const classes=join(temp,'classes'), dex=join(temp,'dex');
  fs.mkdirSync(classes); fs.mkdirSync(dex);
  run(tool('aapt2'),['compile','--dir',join(src,'res'),'-o',res]);
  run(tool('aapt2'),['link','-I',platform,'-o',apk,'--manifest',join(src,'AndroidManifest.xml'),res]);
  run(java('javac'),['-encoding','UTF-8','-source','8','-target','8','-bootclasspath',platform,
    '-d',classes,...walk(join(src,'java')).filter(f=>f.endsWith('.java'))]);
  run(java('java'),['-Xmx512m','-cp',join(buildTools,'lib','d8.jar'),'com.android.tools.r8.D8',
    '--release','--min-api',minSdk,'--lib',platform,'--output',dex,...walk(classes)]);
  // Some Windows aapt2 releases write a literal backslash in nested assets.
  // jar stores POSIX names on every host. Assert the final ZIP names as well.
  const assets=join(temp,'assets');
  fs.cpSync(join(root,'web'),assets,{recursive:true});
  run(java('jar'),['uf0',apk,'-C',dex,'classes.dex','-C',temp,'assets']);
  const entries=new Set(run(java('jar'),['tf',apk],{stdio:'pipe',encoding:'utf8'}).split(/\r?\n/));
  for(const file of walk(assets)) {
    const key=path.relative(temp,file).split(path.sep).join('/');
    if(!entries.has(key))throw Error('Missing Android asset '+key);
  }
  run(tool('zipalign'),['-f','4',apk,aligned]);

  // This key persists outside source control so future local builds can update this install.
  const keyFolder=join(local,'signing');
  const keystore=join(keyFolder,'Muchineko.p12');
  const passwordFile=join(keyFolder,'password');
  fs.mkdirSync(keyFolder,{recursive:true,mode:0o700});
  if(!fs.existsSync(keystore)&&!fs.existsSync(passwordFile)) {
    fs.writeFileSync(passwordFile,crypto.randomBytes(30).toString('hex'),{mode:0o600,flag:'wx'});
  }
  const env={...process.env,MUCHINEKO_KEY_PASS:fs.readFileSync(passwordFile,'utf8').trim()};
  if(!fs.existsSync(keystore)) {
    run(java('keytool'),['-genkeypair','-keystore',keystore,'-storetype','PKCS12',
      '-storepass:env','MUCHINEKO_KEY_PASS','-keypass:env','MUCHINEKO_KEY_PASS',
      '-alias','muchineko','-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=Muchineko'],{env});
  }
  const signer=['-jar',join(buildTools,'lib','apksigner.jar')];
  const signed=join(temp,'Muchineko.apk');
  run(java('java'),[...signer,'sign','--ks',keystore,'--ks-key-alias','muchineko',
    '--ks-pass','env:MUCHINEKO_KEY_PASS','--v4-signing-enabled','false','--out',signed,aligned],{env});
  run(java('java'),[...signer,'verify','--verbose','--print-certs',signed]);
  run(tool('zipalign'),['-c','4',signed]);
  fs.copyFileSync(signed,out);
  console.log('Verified '+out+' ('+fs.statSync(out).size+' bytes)');
} finally {
  if (path.dirname(temp)===os.tmpdir() && path.basename(temp).startsWith('muchineko-'))
    fs.rmSync(temp,{recursive:true,force:true});
}
