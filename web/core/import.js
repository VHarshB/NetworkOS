// Strict, bounded reader for ordinary, non-encrypted, non-ZIP64 LinkedIn archives.
const MAX_FILE=50*1024*1024, MAX_EXPANDED=200*1024*1024, MAX_ROWS=100000;
const allowed=new Set(['connections.csv','messages.csv','profile.csv','jobs/job applications.csv','jobs/saved jobs.csv']);
const decoder=new TextDecoder('utf-8',{fatal:true});
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc32(a){let c=0xffffffff;for(const b of a)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
export async function sha(text){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof text==='string'?new TextEncoder().encode(text):text)),x=>x.toString(16).padStart(2,'0')).join('');}
export async function unzip(buf,includeMessages=false){
 const a=new Uint8Array(buf),v=new DataView(a.buffer,a.byteOffset,a.byteLength); if(a.length>MAX_FILE||a.length<22)throw Error('Archive exceeds limit or is invalid.');
 const u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);let end=-1;
 for(let p=a.length-22;p>=Math.max(0,a.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===a.length){end=p;break;}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw Error('Unsupported ZIP directory.');
 const count=u16(end+10),size=u32(end+12),start=u32(end+16);if(count>1000||start+size!==end)throw Error('Unsupported ZIP layout.');
 let p=start,total=0;const files=new Map(),seen=new Set();
 for(let i=0;i<count;i++){
  if(p+46>end||u32(p)!==0x02014b50)throw Error('Invalid ZIP entry.');
  const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),packed=u32(p+20),raw=u32(p+24),nl=u16(p+28),xl=u16(p+30),cl=u16(p+32),disk=u16(p+34),offset=u32(p+42);
  if(p+46+nl+xl+cl>end||disk)throw Error('Invalid ZIP bounds.');
  const name=decoder.decode(a.subarray(p+46,p+46+nl)).toLowerCase();p+=46+nl+xl+cl;
  if(name.startsWith('/')||name.includes('\\')||name.includes(':')||name.split('/').some(x=>x==='..'||x==='.')||name.includes('\0'))throw Error('Unsafe ZIP path.');
  if(!allowed.has(name)||(!includeMessages&&name==='messages.csv'))continue;
  if(seen.has(name))throw Error('Duplicate import entry: '+name);seen.add(name);
  total+=raw;if(total>MAX_EXPANDED||raw>MAX_EXPANDED||flags&1||![0,8].includes(method))throw Error('Unsupported or oversized ZIP entry.');
  if(offset+30>start||u32(offset)!==0x04034b50||u16(offset+8)!==method||u16(offset+6)!==flags)throw Error('Invalid local ZIP entry.');
  const localNameLen=u16(offset+26),dataStart=offset+30+localNameLen+u16(offset+28);
  if(dataStart+packed>start||decoder.decode(a.subarray(offset+30,offset+30+localNameLen)).toLowerCase()!==name)throw Error('Invalid ZIP data bounds.');
  let bytes;if(method===0){bytes=a.subarray(dataStart,dataStart+packed);}else{
   const reader=new Blob([a.subarray(dataStart,dataStart+packed)]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let n=0;const chunks=[];
   try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>raw||n>MAX_EXPANDED){await reader.cancel();throw Error('ZIP expansion exceeds declared size.');}chunks.push(value);}}finally{reader.releaseLock();}
   bytes=new Uint8Array(n);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length;}
  }
  if(bytes.length!==raw||crc32(bytes)!==crc)throw Error('ZIP integrity check failed.');files.set(name,decoder.decode(bytes));
 }
 if(p!==end)throw Error('Invalid central directory length.');return files;
}
export function parseCSV(text){
 if(typeof text!=='string'||text.length>MAX_EXPANDED)throw Error('CSV exceeds size limit.');
 const rows=[];let row=[],field='',quoted=false,closed=false;const append=c=>{field+=c;if(field.length>4*1024*1024)throw Error('CSV field too large.');};const push=()=>{if(row.length>=256)throw Error('Too many CSV columns.');row.push(field);field='';closed=false;};const line=()=>{push();if(row.some(Boolean))rows.push(row);row=[];if(rows.length>MAX_ROWS+20)throw Error('Too many CSV rows.');};
 text=text.replace(/^\uFEFF/,'');for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){append('"');i++;}else{quoted=false;closed=true;}}else append(c);continue;}if(c==='"'&&!field&&!closed){quoted=true;continue;}if(c===','){push();continue;}if(c==='\r'||c==='\n'){if(c==='\r'&&text[i+1]==='\n')i++;line();continue;}if(closed||c==='"')throw Error('Malformed quoted CSV field.');append(c);}
 if(quoted)throw Error('Unclosed CSV quote.');if(field||row.length||closed)line();return rows;
}
export function records(text,headers){const rows=parseCSV(text);const at=rows.findIndex(r=>headers.every(h=>r.includes(h)));if(at<0)throw Error('Required CSV headers not found: '+headers.join(', '));const cols=rows[at];if(new Set(cols).size!==cols.length)throw Error('Duplicate CSV headers.');return rows.slice(at+1).map((r,i)=>{if(r.length!==cols.length)throw Error('Malformed CSV row '+(at+i+2));return Object.fromEntries(cols.map((c,j)=>[c,r[j]??'']));});}
export function profileURL(value){try{const u=new URL(value.trim());if(u.protocol!=='https:'||!['linkedin.com','www.linkedin.com'].includes(u.hostname)||u.port||u.username||u.password||!/^\/in\/[a-z0-9_%.-]+\/?$/i.test(u.pathname))return '';const slug=decodeURIComponent(u.pathname.split('/')[2]);if(!slug||slug==='.'||slug==='..'||! /^[\p{L}\p{N}_.-]+$/u.test(slug))return '';return 'https://www.linkedin.com/in/'+encodeURIComponent(slug)+'/';}catch{return '';}}
export function safeURL(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}}
export const clean=(s,n=300)=>String(s??'').trim().slice(0,n);
export const companyKey=s=>clean(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+(inc|llc|ltd|corp|corporation|limited)$/,'').trim();
export function categories(t){let a=[];if(/\b(recruit|recruiter|recruiting|talent acquisition|human resources|hr)\b/i.test(t))a.push('Recruiters');if(/\b(founder|co-founder|ceo|chief executive)\b/i.test(t))a.push('Founders');if(/\b(engineer|engineering|developer|programmer|architect|software|sde|swe)\b/i.test(t))a.push('Engineers');if(/\b(manager|director|lead|vp|head)\b/i.test(t))a.push('Leaders');return a.length?a:['Other'];}
function date(s){if(!s)return null;const iso=/^\d{4}-\d{2}-\d{2}(?:T.*(?:Z|[+-]\d\d:\d\d))?$/.test(s)||/^(?:\d{1,2} [A-Za-z]{3} \d{4}|\d{4}-\d{2}-\d{2} \d\d:\d\d:\d\d UTC)$/.test(s);if(!iso)return null;const d=Date.parse(s);return Number.isFinite(d)?new Date(d).toISOString():null;}
const yes=s=>/^(true|yes|1)$/i.test(s??'');
export async function parseImport(buf,{includeMessages=false}={}){
 if(buf.byteLength>MAX_FILE)throw Error('File exceeds 50 MiB.');const a=new Uint8Array(buf);const files=a[0]===80&&a[1]===75?await unzip(buf,includeMessages):new Map([['connections.csv',decoder.decode(a)]]);if(!files.has('connections.csv'))throw Error('Connections.csv is required.');
 const source=records(files.get('connections.csv'),['First Name','Last Name','URL','Company','Position']);const importedAt=new Date().toISOString(),contacts=[],warnings=[],seen=new Map();let unresolved=0,duplicate=0;
 for(const r of source){const name=clean(`${r['First Name']} ${r['Last Name']}`),url=profileURL(r.URL),company=clean(r.Company),title=clean(r.Position);if(!name){unresolved++;continue;}const id=await sha(url||JSON.stringify([name,company,title]));const item={id,name,url,company,title,categories:categories(title),connectedAt:date(r['Connected On']),observedAt:importedAt,ambiguous:!url};if(seen.has(id)){duplicate++;const prev=seen.get(id);if(prev.name!==name||prev.company!==company||prev.title!==title||!url)prev.ambiguous=true;continue;}seen.set(id,item);contacts.push(item);if(!url)unresolved++;}
 if(duplicate)warnings.push(`${duplicate} repeated identity rows consolidated; conflicting identities excluded from queue.`);if(unresolved)warnings.push(`${unresolved} rows have missing name or unverified profile URL.`);
 let identity='';if(files.has('profile.csv')){const r=records(files.get('profile.csv'),['First Name','Last Name'])[0];if(r)identity=clean(`${r['First Name']} ${r['Last Name']}`);}
 const messages=[];let messageRows=0;if(files.has('messages.csv')){const rows=records(files.get('messages.csv'),['CONVERSATION ID','FROM','CONTENT','DATE','SENDER PROFILE URL']);messageRows=rows.length;const ids=new Set();for(const r of rows){if(yes(r['IS MESSAGE DRAFT'])||yes(r['IS CONVERSATION DRAFT']))continue;const sender=profileURL(r['SENDER PROFILE URL']),recipient=profileURL(r['RECIPIENT PROFILE URLS']??''),body=clean(r.CONTENT,20000),sentAt=date(r.DATE),thread=clean(r['CONVERSATION ID']);const id=await sha(JSON.stringify([thread,sender,r.FROM,r.DATE,r.SUBJECT,r.CONTENT]));if(ids.has(id))continue;ids.add(id);messages.push({id,thread,sender,recipient,from:clean(r.FROM),body,sentAt});}}
 const jobs=[];let applicationRows=0;for(const file of ['jobs/job applications.csv','jobs/saved jobs.csv'])if(files.has(file)){const rows=records(files.get(file),['Company Name','Job Title','Job Url']);if(file.includes('applications'))applicationRows=rows.length;for(const r of rows){const company=clean(r['Company Name']),title=clean(r['Job Title']),url=safeURL(r['Job Url']);if(!company||!title)continue;jobs.push({id:await sha(JSON.stringify([companyKey(company),title,url])),company,title,url,status:'unknown',applicationStatus:file.includes('applications')?'historical_record':'not_confirmed',source:'LinkedIn export'});}}
 return {hash:await sha(a),contacts,messages,jobs,identity,importedAt,warnings,counts:{connectionRows:source.length,contacts:contacts.length,messageRows,applicationRows}};
}
