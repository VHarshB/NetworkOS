import {parseImport} from './core/import.js';
self.onmessage=async e=>{try{self.postMessage({ok:true,data:await parseImport(e.data.buffer,e.data.options)});}catch(err){self.postMessage({ok:false,error:err.message});}};
