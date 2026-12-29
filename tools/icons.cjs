// Re-render the launcher artwork from the same paths as the moving cat.
const fs=require('node:fs');
const path=require('node:path');
const { chromium }=require('playwright');
const root=path.resolve(__dirname,'..');
function put(name,data) {
  const out=path.join(root,name);
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,data);
}
(async()=>{
  const launch=process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{};
  const browser=await chromium.launch(launch);
  const server=require("./serve.cjs")();
  try {
    await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
    const page=await browser.newPage();
    await page.goto('http://127.0.0.1:'+server.address().port+'/');
    await page.locator('#loading').waitFor({state:'hidden'});
    const paint=async (s,coverage=1)=>{
      const data=await page.evaluate(({s,coverage})=>{
        const a=document.createElement('canvas');
        a.width=a.height=s;
        const c=a.getContext('2d',{alpha:false});
        c.fillStyle='#f0eadd';c.fillRect(0,0,s,s);
        c.translate(s*(1-coverage)/2,s*(1-coverage)/2);
        Muchi.ink.icon(c,s*coverage);
        return a.toDataURL('image/png').split(',')[1];
      },{s,coverage});
      return Buffer.from(data,'base64');
    };
    for (const n of [180,192,512]) put('web/icons/'+n+'.png',await paint(n));
    put('web/icons/maskable.png',await paint(512,.82));
    for (const [dpi,ratio] of Object.entries({mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4})) {
      const folder='android/app/src/main/res/mipmap-'+dpi;
      put(folder+'/ic_launcher.png',await paint(48*ratio,1.01));
      put(folder+'/foreground.png',await paint(108*ratio,.76));
    }
    console.log('Wrote Android and web icons.');
  } finally {server.close();await browser.close();}
})().catch(e=>{ console.error(e); process.exitCode=1; });
