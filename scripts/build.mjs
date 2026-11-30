import {cpSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const raw=process.argv[2]||process.env.SITE_URL||process.env.URL;
rmSync('dist',{recursive:true,force:true});cpSync('site','dist',{recursive:true});
if(!raw){console.log('No public URL: relative previews retained; set SITE_URL to generate sitemap and absolute social metadata.');process.exit(0);}
const parsed=new URL(raw);if(!['https:','http:'].includes(parsed.protocol)||parsed.username||parsed.password||parsed.search||parsed.hash||parsed.pathname!=='/')throw new Error('SITE_URL must be a public origin, e.g. https://your-site.netlify.app');
const origin=parsed.origin;
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const pages=['index.html','subjects/cem.html','subjects/dhs.html','subjects/eeec.html','subjects/phe.html','subjects/dpcs.html','subjects/dss.html','about.html','contact.html','privacy-policy.html','terms.html','disclaimer.html','copyright.html','how-it-works.html'];
const urls=[];
for(const page of pages){const f=join('dist',page);let h=readFileSync(f,'utf8');const url=origin+'/'+(page==='index.html'?'':page);urls.push(url);h=h.replace('<!-- ATLAS_ABSOLUTE_URLS -->',`<link rel="canonical" href="${escape(url)}"><meta property="og:url" content="${escape(url)}">`).replace(/(<meta[^>]*(?:property="og:image"|name="twitter:image")[^>]*content=")[^"]+("[^>]*>)/g,`$1${escape(origin+'/assets/social-preview.jpg')}$2`).replace(/(<meta[^>]*content=")[^"]+("[^>]*(?:property="og:image"|name="twitter:image")[^>]*>)/g,`$1${escape(origin+'/assets/social-preview.jpg')}$2`);if(page.startsWith('subjects/')){
  h=h.replace(/<a\b[^>]*class="tool browse-link"[^>]*>[\s\S]*?<\/a>/,'');
  h=h.replace('</body>','<script src="../assets/disclosures.js"></script></body>');
}
writeFileSync(f,h);}
writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>'+escape(u)+'</loc></url>').join('\n')+'\n</urlset>\n');
writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');console.log('Generated absolute SEO metadata and sitemap for '+origin);
