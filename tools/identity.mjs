import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
const folder='output/identity';
mkdirSync(folder,{recursive:true});
const red='#dc452f',ink='#1c1d20',paper='#fffefa';
const mark=[
 `<rect x="1" y="1" width="62" height="62" rx="14" fill="${ink}"/>
 <circle cx="39" cy="22" r="10.5" fill="${red}"/>
 <path fill="${paper}" d="M9 19 29.5 29.8V51L9 40.2ZM54.8 22.5 33 34.4V51l21.8-11.9Z"/>
 <path d="m11 12 18.5 10v4.2L11 16z" fill="${paper}"/>`,
 `<rect x="1" y="1" width="62" height="62" rx="13" fill="${ink}"/>
 <path stroke="${paper}" stroke-width="5.6" d="M11 13h11l11 31 10-28h10M14 24v25h36V27"/>
 <path d="M31 50h9V37h-9z" fill="${ink}"/><circle fill="${red}" cx="47" cy="47" r="7"/>`,
 `<rect x="1" y="1" width="62" height="62" rx="13" fill="${ink}"/>
 <path stroke="${paper}" stroke-width="5" d="M11 25V12h14m14 40h14V39"/>
 <path fill="${paper}" d="M19 21h9l6 20 8-20h4L35 46h-7Z"/>
 <circle cx="47" cy="16" r="6.5" fill="${red}"/>`
];
const type=[
 `<g fill="${ink}" font-family="Noto Serif SC,STZhongsong,SimSun,serif" font-size="45" font-weight="700">
 <text x="0" y="45">旮</text><text x="111" y="45">旯</text></g>
 <text x="43" y="44" font-family="Baskerville Old Face,Georgia,serif" font-size="48" font-style="italic" fill="${ink}" letter-spacing="-4">VN</text>
 <circle cx="161" cy="12" r="4.4" fill="${red}"/>`,
 `<g fill="${ink}" font-family="Noto Serif SC,SimSun,serif" font-size="44" font-weight="700">
 <text x="0" y="45">旮</text><text x="113" y="45">旯</text></g>
 <path fill="${ink}" transform="translate(46 11) skewX(-9)" d="M2 0H9L18 27 27 0h6L21 33h-7Zm35 0h6l18 24V0h6v33h-6L43 9v24h-6Z"/>
 <path fill="${red}" d="M160 38h7v7h-7z"/>`,
 `<path stroke="${red}" stroke-width="3" d="M2 20V6h13m138 42h13V34"/>
 <g fill="${ink}" font-family="Noto Serif SC,STZhongsong,SimSun,serif" font-size="40" font-weight="700">
 <text x="12" y="43">旮</text><text x="116" y="43">旯</text></g>
 <text x="50" y="43" font-family="Georgia,serif" font-size="44" font-style="italic" font-weight="bold" fill="${ink}" letter-spacing="-5">VN</text>`
];
const svg=(w,h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none"><title>旮VN旯</title>${body}</svg>`;
const names=['日出','折页','书角'];
const preview=mark.map((icon,i)=>{
 const first=svg(64,64,icon),word=svg(169,54,type[i]);
 writeFileSync(`${folder}/icon${i}.svg`,first);
 writeFileSync(`${folder}/word${i}.svg`,word);
 return `<article><span>0${i+1}　${names[i]}</span><div class="large">${first}${word}</div><div class="rail">${first}${word}</div><div class="small">${first}${first}</div></article>`;
}).join('');
writeFileSync(folder+'/compare.html',`<!doctype html><meta charset="utf-8"/><style>
body{background:#f9f9f7;margin:0;padding:30px 36px 15px;font:14px 'Microsoft Yahei';color:#58616e}article,header{display:grid;align-items:center;grid-template-columns:115px 385px 240px 1fr}article{height:132px;border-top:1px solid #e0e1e3}header{margin-bottom:20px;font-size:12px;color:#828993}div{display:flex;gap:16px;align-items:center}.large svg:first-child{width:74px;height:74px}.large svg+svg{width:224px;height:auto}.rail{gap:9px}.rail svg:first-child{width:35px;height:35px}.rail svg+svg{width:104px;height:auto}.small svg{width:32px;height:32px}.small svg+svg{width:16px;height:16px}
</style><header><span>方向</span><span>应用图标与字标</span><span>侧栏</span><span>32　 /　16 px</span></header>${preview}`);
const n=Number(process.argv[2])-1;
if(mark[n]){
 copyFileSync(`${folder}/icon${n}.svg`,'public/icon.svg');
 copyFileSync(`${folder}/word${n}.svg`,'public/wordmark.svg');
}
