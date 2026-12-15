/* Elite Space: hapus latar foto full body kandidat. Berjalan di browser kandidat (worker), foto tidak dikirim ke layanan lain.
   Memakai MediaPipe Tasks Vision (Apache 2.0) dan model selfie multiclass. Pesan: init -> ready/err, seg (gambar 256x256) -> mask (peluang orang 0..255). */
let seg=null;
self.onmessage=async e=>{const m=e.data||{};
 if(m.t==='init'){try{importScripts(m.base+'/vision_bundle.js');const fs=await Vision.FilesetResolver.forVisionTasks(m.base+'/wasm');
   seg=await Vision.ImageSegmenter.createFromOptions(fs,{baseOptions:{modelAssetPath:m.model,delegate:'CPU'},runningMode:'IMAGE',outputConfidenceMasks:true,outputCategoryMask:false});
   postMessage({t:'ready'})}catch(x){postMessage({t:'err',e:String(x&&x.message||x)})}return}
 if(m.t==='seg'){let out=null,w=0,h=0;
  try{const r=seg.segment(m.bmp);const q=r&&r.confidenceMasks&&r.confidenceMasks[0];
   /* kategori 0 = latar; orang = 1 - latar */
   if(q){const f=q.getAsFloat32Array();w=q.width;h=q.height;out=new Uint8Array(w*h);for(let i=0;i<f.length;i++)out[i]=Math.round((1-f[i])*255)}
   if(r&&r.confidenceMasks)r.confidenceMasks.forEach(z=>z.close&&z.close());if(r&&r.close)r.close()}catch(x){}
  try{m.bmp.close()}catch(x){}
  if(out)postMessage({t:'mask',w,h,buf:out.buffer},[out.buffer]);else postMessage({t:'mask',w:0})}};
