import fs from 'node:fs';
if(fs.existsSync('.openai/hosting.json')){
 const manifest=JSON.parse(fs.readFileSync('.openai/hosting.json','utf8'));
 if(manifest.static)throw new Error('Za API je potreban Worker. Provjeri postavke hostinga.');
 fs.mkdirSync('dist/.openai',{recursive:true});
 fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
}
fs.mkdirSync('dist/server',{recursive:true});
const html=fs.readFileSync('dist/client/index.html','utf8');
const live=fs.readFileSync('worker/live.mjs','utf8').replace("if(url.pathname!='/api/sati')",`if(url.pathname==='/'||url.pathname==='/index.html')return new Response(${JSON.stringify(html)},{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-cache'}});
 if(url.pathname!='/api/sati')`);
fs.writeFileSync('dist/server/index.js',live)
