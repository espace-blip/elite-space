/* Elite Space: pemisah orang dan latar untuk latar virtual video call. Berjalan di worker supaya halaman tetap ringan.
   Memakai MediaPipe Tasks Vision (Apache 2.0) dan model selfie segmenter. Pesan: init -> ready/err, seg (gambar kecil) -> mask (0..255). */
let seg=null,prev=null;
self.onmessage=async e=>{const m=e.data||{};
 if(m.t==='init'){try{importScripts(m.base+'/vision_bundle.js');const fs=await Vision.FilesetResolver.forVisionTasks(m.base+'/wasm');
   const mk=d=>Vision.ImageSegmenter.createFromOptions(fs,{baseOptions:{modelAssetPath:m.model,delegate:d},runningMode:'VIDEO',outputConfidenceMasks:true,outputCategoryMask:false});
   /* CPU di worker: tidak berebut kartu grafis dengan video call, dan cepat siap */
   try{seg=await mk('CPU')}catch(x){seg=await mk('GPU')}postMessage({t:'ready'})}catch(x){postMessage({t:'err',e:String(x&&x.message||x)})}return}
 if(m.t==='seg'){const bmp=m.bmp;let out=null,w=0,h=0;
  try{if(seg){const r=seg.segmentForVideo(bmp,m.ts);const q=r&&r.confidenceMasks&&r.confidenceMasks[0];
    if(q){const f=q.getAsFloat32Array();w=q.width;h=q.height;out=new Uint8Array(w*h);
     /* sedikit dihaluskan dengan hasil sebelumnya supaya tepi tidak berkedip */
     if(m.keep&&prev&&prev.length===out.length)for(let i=0;i<f.length;i++)out[i]=prev[i]*.35+f[i]*165.75;else for(let i=0;i<f.length;i++)out[i]=f[i]*255;prev=out.slice()}
    if(r&&r.confidenceMasks)r.confidenceMasks.forEach(z=>z.close&&z.close());if(r&&r.close)r.close()}}catch(x){}
  try{bmp.close()}catch(x){}
  if(out)postMessage({t:'mask',w,h,buf:out.buffer},[out.buffer]);else postMessage({t:'mask',w:0})}};
