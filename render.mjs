import fs from 'node:fs';
import path from 'node:path';

const readJson = (file, fallback) => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
const config = readJson('profile/config.json', {});
const githubPath = 'profile/data/github.json';
const raw = readJson(githubPath, null);
const hasData = Boolean(raw && raw.source === 'github-api');
const data = hasData ? raw : {
  commits: 0, pullRequests: 0, issues: 0, stars: 0, repos: 0, followers: 0,
  languages: [], repositories: [],
  contributions: { totalContributions: 0, weeks: [] }
};
const output = 'profile/cards';
fs.mkdirSync(output, { recursive: true });
const simpleIcons = await import('simple-icons').catch(() => ({}));
const sharpModule = await import('sharp').catch(() => null);
const sharp = sharpModule?.default || sharpModule;
const iconMap = {
  'HTML5':'siHtml5','CSS3':'siCss3','JavaScript':'siJavascript','TypeScript':'siTypescript','React':'siReact','Vite':'siVite','Next.js':'siNextdotjs','Tailwind CSS':'siTailwindcss',
  'Node.js':'siNodedotjs','Express':'siExpress','Python':'siPython','Flask':'siFlask','Django':'siDjango','Java':'siJava','Spring Boot':'siSpringboot','Laravel':'siLaravel',
  'MongoDB':'siMongodb','MySQL':'siMysql','PostgreSQL':'siPostgresql','SQLite':'siSqlite','Git':'siGit','GitHub':'siGithub','VS Code':'siVisualstudiocode','Postman':'siPostman',
  'Figma':'siFigma','Vercel':'siVercel','Netlify':'siNetlify','OpenAPI':'siOpenapiinitiative','Excel':'siMicrosoftexcel'
};
const fontPath = config.fontPath || 'profile/assets/JetBrainsMono-Regular.ttf';
let fontBuffer = null;
let subsetFont = null;
if (fs.existsSync(fontPath)) {
  fontBuffer = fs.readFileSync(fontPath);
  const subsetModule = await import('subset-font');
  subsetFont = subsetModule.default || subsetModule;
}
let avatarPixels = null;
if (config.avatarPath && fs.existsSync(config.avatarPath) && sharp) {
  try {
    const result = await sharp(config.avatarPath).resize(40,40,{fit:'cover'}).removeAlpha().raw().toBuffer({resolveWithObject:true});
    avatarPixels = { data: result.data, channels: result.info.channels };
  } catch (error) { console.warn(`Could not process avatar image: ${error.message}`); }
}

const palettes = {
  light: { bg:'#FBF3EC', panel:'#FFF9F5', border:'#EAD3CC', text:'#1E0B0C', muted:'#7A5E5A', squares:['#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'], accent:'#E1141A' },
  dark: { bg:'#140A0B', panel:'#1B1011', border:'#2E1A1C', text:'#FBF3EC', muted:'#A98F8B', squares:['#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E'], accent:'#FF5A5E' }
};
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const text = (x,y,value,size=16,fill='currentColor',weight=400,anchor='start') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(value)}</text>`;
const rect = (x,y,w,h,fill,rx=4,extra='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const line = (x1,y1,x2,y2,stroke,width=2,extra='') => `<path d="M${x1} ${y1} L${x2} ${y2}" fill="none" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
async function svg(theme, width, height, body, title) {
  const p = palettes[theme];
  let embeddedFont = '';
  if (fontBuffer && subsetFont) {
    const glyphText = `${title} ${body.replace(/<[^>]*>/g, ' ')}`;
    const subset = await subsetFont(fontBuffer, glyphText, { targetFormat: 'woff2' });
    embeddedFont = `@font-face{font-family:'JetBrains Mono';src:url(data:font/woff2;base64,${subset.toString('base64')}) format('woff2');font-weight:100 900;font-style:normal}`;
  }
  const sampleLabel = hasData ? '' : `<g>${text(width-28,height-15,'SAMPLE DATA · ADD GITHUB_TOKEN',11,p.muted,600,'end')}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs><style>${embeddedFont}
 text{font-family:'JetBrains Mono','SFMono-Regular',Consolas,monospace;letter-spacing:.15px}
 .tile{transform-box:fill-box;transform-origin:center;animation:pop 12s ease-in-out infinite}
 .tile:nth-of-type(3n){animation-delay:.12s}.tile:nth-of-type(4n){animation-delay:.24s}.tile:nth-of-type(5n){animation-delay:.36s}
 .draw{stroke-dasharray:700;stroke-dashoffset:700;animation:draw 12s ease-in-out infinite}
 @keyframes pop{0%,5%{opacity:0;transform:scale(.2)}18%,82%{opacity:1;transform:scale(1)}94%,100%{opacity:0;transform:scale(.2)}}
 @keyframes draw{0%,8%{stroke-dashoffset:700}35%,82%{stroke-dashoffset:0}96%,100%{stroke-dashoffset:700}}
 @media(prefers-reduced-motion:reduce){.tile,.draw{animation:none!important;opacity:1!important;transform:none!important;stroke-dashoffset:0!important}}
</style></defs>
${rect(1,1,width-2,height-2,p.bg,22,`stroke="${p.border}" stroke-width="2"`)}
${body}${sampleLabel}</svg>`;
}
async function write(name, theme, width, height, body, title) {
  fs.writeFileSync(path.join(output, `${name}-${theme}.svg`), await svg(theme,width,height,body,title));
}
function header(theme) {
  const p=palettes[theme]; let grid='';
  // A 40x40 animated pixel monogram: no portrait is fabricated when no photo is configured.
  const cell=7, gap=2, ox=64, oy=52;
  const letterRows=['11110','10001','10001','11110','10000','10000','10000'];
  for(let r=0;r<40;r++) for(let c=0;c<40;c++) {
    const inMark = r>=7&&r<33&&c>=9&&c<31 && letterRows[Math.floor((r-7)/4)]?.[Math.floor((c-9)/4)]==='1';
    let active = inMark || ((r*17+c*11)%29===0);
    let color = active ? p.squares[(r+c)%5] : p.squares[0];
    if (avatarPixels) {
      const offset=(r*40+c)*avatarPixels.channels;
      const lum=(avatarPixels.data[offset]*0.299+avatarPixels.data[offset+1]*0.587+avatarPixels.data[offset+2]*0.114)/255;
      const shade=clamp(Math.floor((1-lum)*5),0,4);
      active=lum<0.88;
      color=active?p.squares[shade]:p.squares[0];
    }
    grid += `<rect class="tile" style="animation-delay:${((r*40+c)%80)*.012}s" x="${ox+c*(cell+gap)}" y="${oy+r*(cell+gap)}" width="${cell}" height="${cell}" rx="2" fill="${color}" opacity="${active?1:.62}"/>`;
  }
  let body=grid;
  body+=text(520,125,config.name||'Priya',56,p.text,800);
  body+=text(522,172,config.role||'Developer',22,p.accent,700);
  body+=text(522,211,config.location||'India',17,p.muted,500);
  body+=text(522,276,'BUILDING FOR THE WEB',13,p.muted,600);
  body+=line(522,300,1170,300,p.border,2);
  const tagline='DESIGN  /  CODE  /  LEARN  /  REPEAT';
  body+=text(522,340,tagline,16,p.text,600);
  body+=text(522,375,'40 × 40 PIXEL MONOGRAM',11,p.muted,500);
  return body;
}
function about(theme) {
  const p=palettes[theme]; const lines=config.about||[]; let out='';
  out+=text(42,55,'git log --graph --oneline',22,p.text,700);
  out+=line(58,86,58,216,p.accent,3,'class="draw"');
  lines.slice(0,4).forEach((item,i)=>{
    const y=105+i*36; out+=`<circle cx="58" cy="${y-5}" r="5" fill="${p.accent}"/>`;
    out+=text(82,y,`● ${String(i+1).padStart(2,'0')}`,12,p.muted,600);
    out+=text(150,y,item,16,p.text,400);
  });
  out+=text(42,238,'(HEAD -> main)',11,p.accent,600);
  return out;
}
function stack(theme) {
  const p=palettes[theme]; let out=text(42,52,'TOOLBOX  /  STACK',21,p.text,700);
  (config.stack||[]).forEach((name,i)=>{
    const col=i%8,row=Math.floor(i/8),x=42+col*150,y=76+row*52;
    const short=name.replace(/[^A-Za-z0-9]/g,'').slice(0,3).toUpperCase();
    out+=rect(x,y,136,42,p.panel,8,`stroke="${p.border}"`);
    const icon=simpleIcons[iconMap[name]];
    if(icon?.path){out+=`<svg x="${x+9}" y="${y+9}" width="24" height="24" viewBox="0 0 24 24" aria-label="${esc(name)} logo"><path d="${icon.path}" fill="#${icon.hex}"/></svg>`;}
    else {out+=rect(x+9,y+9,24,24,p.squares[(i%4)+1],5);out+=text(x+21,y+26,short,9,theme==='dark'?'#FFFFFF':'#1E0B0C',700,'middle');}
    const displayName = name === 'Responsive Web Design' ? 'Responsive' : name;
    out+=text(x+43,y+26,displayName,displayName.length>12?11:13,p.text,600);
  });
  return out;
}
function stats(theme) {
  const p=palettes[theme]; const items=[['COMMITS',data.commits],['PULL REQUESTS',data.pullRequests],['ISSUES',data.issues],['STARS',data.stars],['REPOSITORIES',data.repos]];
  let out=text(34,43,'GITHUB STATS',20,p.text,700);
  const max=Math.max(1,...items.map(x=>Number(x[1])||0));
  items.forEach(([label,value],i)=>{
    const x=34+i*120, n=Number(value)||0, h=n?clamp(25+Math.log10(n+1)*48,25,126):12;
    out+=text(x+42,88,String(value),24,p.text,800,'middle');
    out+=rect(x+17,190-h,50,h,p.squares[Math.min(4,Math.floor((n/max)*4)+1)],5);
    out+=line(x+10,191,x+95,191,p.border,1);
    out+=text(x+42,216,label,9,p.muted,600,'middle');
  });
  return out;
}
function languages(theme) {
  const p=palettes[theme]; let out=text(32,40,'LANGUAGE MIX  /  100 SQUARES = 100%',18,p.text,700);
  const langs=(data.languages||[]).slice(0,8); const total=langs.reduce((s,l)=>s+l.size,0);
  let perc=langs.map(l=>({ ...l, pct:total?l.size/total*100:0 }));
  if(!perc.length) perc=[{name:'Awaiting GitHub data',color:p.squares[2],pct:100}];
  const counts=perc.map(l=>Math.floor(l.pct));
  let remaining=100-counts.reduce((a,b)=>a+b,0);
  perc.map((l,i)=>({i,frac:l.pct-counts[i]})).sort((a,b)=>b.frac-a.frac).slice(0,remaining).forEach(x=>counts[x.i]++);
  const cells=[]; counts.forEach((count,i)=>{for(let j=0;j<count;j++) cells.push({color:perc[i].color||p.squares[i%5],name:perc[i].name});});
  for(let i=0;i<100;i++){
    const x=32+(i%10)*28,y=63+Math.floor(i/10)*19;
    out+=rect(x,y,20,13,cells[i]?.color||p.squares[0],3,`class="tile" style="animation-delay:${i*.018}s"`);
  }
  perc.forEach((l,i)=>{
    const x=340+(i%2)*138,y=79+Math.floor(i/2)*38;
    out+=`<circle cx="${x}" cy="${y-4}" r="5" fill="${l.color||p.squares[i%5]}"/>`;
    out+=text(x+12,y,`${l.name} ${l.pct.toFixed(1)}%`,11,p.text,500);
  });
  return out;
}
function streak(theme) {
  const p=palettes[theme]; const days=(data.contributions?.weeks||[]).flatMap(w=>w.contributionDays||[]).slice(-364);
  let out=text(38,43,'CONTRIBUTION ACTIVITY',21,p.text,700);
  const startX=42,startY=67,cw=15,ch=15,g=4;
  days.forEach((d,i)=>{
    const level=d.contributionCount===0?0:clamp(Math.ceil(Math.log2(d.contributionCount+1)),1,4);
    out+=rect(startX+Math.floor(i/7)*(cw+g),startY+(i%7)*(ch+g),cw,ch,p.squares[level],3,`class="tile" style="animation-delay:${(i%70)*.008}s"`);
  });
  const total=data.contributions?.totalContributions||0;
  const counts=days.map(d=>d.contributionCount||0); let current=0,longest=0,run=0,longStart=-1,longEnd=-1,runStart=-1;
  for(let i=0;i<counts.length;i++){
    if(counts[i]>0){if(run===0)runStart=i;run++;if(run>longest){longest=run;longStart=runStart;longEnd=i;}}
    else run=0;
  }
  for(let i=counts.length-1;i>=0&&counts[i]>0;i--) current++;
  const currentStart=current?days[days.length-current]?.date:'—';
  const currentEnd=current?days[days.length-1]?.date:'—';
  const longestDates=longest?`${days[longStart]?.date} → ${days[longEnd]?.date}`:'—';
  const mx=790;
  const metrics=[['TOTAL CONTRIBUTIONS',total,''],['CURRENT STREAK',current+' days',current?`${currentStart} → ${currentEnd}`:'No active streak'],['LONGEST STREAK',longest+' days',longestDates]];
  metrics.forEach(([label,val,dates],i)=>{
    const x=mx+i*155; out+=text(x,112,String(val),25,p.text,800);out+=text(x,137,label,9,p.muted,600);
    if(dates) out+=text(x,158,dates,8,p.muted,400);
  });
  out+=text(mx,190,'Daily activity from GitHub contribution calendar',11,p.muted,400);
  return out;
}
function projects(theme) {
  const p=palettes[theme]; let out=text(38,42,'SELECTED PROJECTS',20,p.text,700);
  (config.projects||[]).slice(0,4).forEach((project,i)=>{
    const col=i%2,row=Math.floor(i/2),x=38+col*610,y=64+row*112;
    out+=rect(x,y,584,96,p.panel,12,`stroke="${p.border}"`);
    out+=text(x+18,y+28,project.name,16,p.text,700);
    out+=text(x+18,y+52,project.description,11,p.muted,400);
    out+=`<circle cx="${x+24}" cy="${y+76}" r="5" fill="${p.accent}"/>`;
    out+=text(x+38,y+80,project.language||'Project',10,p.text,600);
    const tags=(project.tags||[]).slice(0,3).join('  ·  ');
    out+=text(x+170,y+80,tags,10,p.muted,500);
    const matchingRepo=(data.repositories||[]).find(r=>r.name.toLowerCase().replace(/[^a-z0-9]/g,'').includes(project.name.toLowerCase().replace(/[^a-z0-9]/g,'')) || project.name.toLowerCase().replace(/[^a-z0-9]/g,'').includes(r.name.toLowerCase().replace(/[^a-z0-9]/g,'')) );
    const repoUrl=project.repo || matchingRepo?.url || `https://github.com/search?q=user%3A${encodeURIComponent(config.username)}+${encodeURIComponent(project.name)}`;
    out+=`<a xlink:href="${esc(repoUrl)}" target="_blank"><title>Find ${esc(project.name)} on GitHub</title>${text(x+552,y+28,'OPEN',9,p.accent,700,'middle')}</a>`;
  });
  return out;
}
function links(theme) {
  const p=palettes[theme]; const entries=Object.entries(config.links||{}).filter(([,url])=>url);
  let out=text(40,43,'CONNECT WITH ME',20,p.text,700);
  entries.forEach(([name,url],i)=>{
    const x=40+i*300; out+=`<a xlink:href="${esc(url)}" target="_blank"><title>${esc(name)}</title>`;
    out+=rect(x,66,270,58,p.panel,12,`stroke="${p.border}"`);
    out+=`<circle cx="${x+30}" cy="95" r="13" fill="${p.accent}"/>`;
    out+=text(x+30,99,name.slice(0,1).toUpperCase(),12,'#FFFFFF',700,'middle');
    out+=text(x+55,101,name.toUpperCase(),14,p.text,700);
    out+='</a>';
  });
  return out;
}
function footer(theme) {
  const p=palettes[theme]; let out=text(40,55,'$ git push origin main',19,p.text,700);
  for(let i=0;i<32;i++) out+=rect(40+i*25,83,17,17,p.squares[i%5],3,`class="tile" style="animation-delay:${i*.025}s"`);
  out+=text(40,139,'Everything up-to-date',17,p.accent,700);
  return out;
}

for(const theme of ['light','dark']){
  await write('header',theme,1280,420,header(theme),'Priya profile header');
  await write('about',theme,1280,270,about(theme),'About and git log');
  await write('stack',theme,1280,290,stack(theme),'Technology stack');
  await write('stats',theme,630,250,stats(theme),'GitHub statistics');
  await write('languages',theme,630,270,languages(theme),'Programming language distribution');
  await write('streak',theme,1280,230,streak(theme),'GitHub contribution activity and streak');
  await write('projects',theme,1280,300,projects(theme),'Featured projects');
  await write('links',theme,1280,155,links(theme),'Social and contact links');
  await write('footer',theme,1280,170,footer(theme),'Git terminal footer');
}

const names=['header','about','stack','stats','languages','streak','projects','links','footer'];
const picture=(name)=>`<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">\n  <img src="profile/cards/${name}-light.svg" alt="${name} profile card" width="100%">\n</picture>`;
const paired=(name)=>`<picture>\n  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">\n  <img src="profile/cards/${name}-light.svg" alt="${name} profile card" width="49%">\n</picture>`;
const readme=[picture('header'),picture('about'),picture('stack'),`<p align="center">\n  ${paired('stats')}\n  ${paired('languages')}\n</p>`,picture('streak'),picture('projects'),picture('links'),picture('footer')].join('\n\n');
fs.writeFileSync('README.md',readme+'\n');
console.log(`Generated ${names.length*2} SVG cards and README.md (${hasData?'live GitHub data':'sample mode'}).`);
