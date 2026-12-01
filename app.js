const $=id=>document.getElementById(id);
let selectedFile=null, reportRows=[];
const fields=["sponsor","offerId","offerName","sent","spClicks","clicks","rev","conversions"];
const labels=["Sponsor","Offer ID","Offer Name","Sent","Sp_Clicks","Clicks","Rev","Conversions"];

$("fileInput").addEventListener("change",e=>setFile(e.target.files[0]));
function setFile(file){
 if(!file)return;
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)){setStatus("Please upload a PNG, JPG or WEBP image.","error");return}
 selectedFile=file;$("fileName").textContent=file.name;$("readBtn").disabled=false;$("status").textContent="";runOCR();
}
const dz=$("dropZone");
["dragenter","dragover"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.style.borderColor="#477be5"}));
["dragleave","drop"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.style.borderColor=""}));
dz.addEventListener("drop",e=>setFile(e.dataTransfer.files[0]));
$("clearBtn").onclick=()=>{
 selectedFile=null;$("fileInput").value="";$("fileName").textContent="No file selected";
 $("readBtn").disabled=true;$("status").textContent="";$("progressWrap").hidden=true;
 $("inputBody").innerHTML='<tr class="empty"><td colspan="9">Upload a screenshot. Extracted rows will appear here automatically.</td></tr>';
 $("copyBtn").disabled=true;$("csvBtn").disabled=true;reportRows=[];
 $("generateBtn").disabled=false;
};
function setStatus(message,type=""){ $("status").className="status "+type;$("status").textContent=message; }
function cleanText(s){return String(s??"").replace(/\s+/g," ").trim()}
function cleanNum(s){return String(s??"").replace(/[,\s]/g,"").replace(/[^\d.-]/g,"").trim()}
function addInputRow(r={}){
 const body=$("inputBody");if(body.querySelector(".empty"))body.innerHTML="";
 const tr=document.createElement("tr");
 fields.forEach((f,i)=>{
  const td=document.createElement("td"),inp=document.createElement("input");
  inp.className=f;inp.placeholder=labels[i];inp.value=r[f]??"";
  if(f==="offerName")inp.classList.add("name");
  if(f==="sponsor")inp.classList.add("sponsor");
  if(i>=3)inp.inputMode="decimal";
  td.appendChild(inp);tr.appendChild(td);
 });
 const td=document.createElement("td"),b=document.createElement("button");
 b.className="remove";b.textContent="×";b.title="Remove incorrect row";
 b.onclick=()=>{tr.remove();if(!$("inputBody").children.length)$("inputBody").innerHTML='<tr class="empty"><td colspan="9">No rows detected. Upload a clearer screenshot.</td></tr>'};
 td.appendChild(b);tr.appendChild(td);body.appendChild(tr);
}
function wordsInColumn(words, left, right){
 return words.filter(w=>{const x=(w.bbox.x0+w.bbox.x1)/2;return x>=left&&x<right})
 .sort((a,b)=>((a.bbox.y0+a.bbox.y1)-(b.bbox.y0+b.bbox.y1))||a.bbox.x0-b.bbox.x0);
}
function joinWords(words){
 const lines=[];
 words.forEach(w=>{
  const cy=(w.bbox.y0+w.bbox.y1)/2;
  let line=lines.find(l=>Math.abs(l.cy-cy)<Math.max(8,(w.bbox.y1-w.bbox.y0)*0.55));
  if(!line){line={cy,items:[]};lines.push(line)}
  line.items.push(w);
 });
 return lines.sort((a,b)=>a.cy-b.cy).map(l=>l.items.sort((a,b)=>a.bbox.x0-b.bbox.x0).map(w=>w.text).join(" ")).join(" ").replace(/\s+/g," ").trim();
}
function extractRowsFromWords(words,width,height){
 // Column boundaries match the supplied dashboard screenshot.
 // Offer IDs anchor rows; S.NO is not required for row detection.
 const p=[0,.056,.111,.173,.239,.306,.371,.455,.510,.563,.621,.678,.735,.790,.842,.894,.950,1];
 const x=p.map(v=>v*width);
 const valid=words.filter(w=>w.text&&w.bbox&&Number.isFinite(w.bbox.x0));
 const anchors=valid.filter(w=>{
  const cx=(w.bbox.x0+w.bbox.x1)/2,cy=(w.bbox.y0+w.bbox.y1)/2;
  const t=w.text.trim().replace(/[Oo]/g,"0").replace(/[Il]/g,"1");
  return cx>=x[5]&&cx<x[6]&&cy>height*.045&&/^\d{4,6}$/.test(t);
 }).map(w=>({cy:(w.bbox.y0+w.bbox.y1)/2,raw:w.text.trim()})).sort((a,b)=>a.cy-b.cy);
 const unique=[];
 anchors.forEach(a=>{
  const prev=unique[unique.length-1];
  if(!prev||Math.abs(a.cy-prev.cy)>Math.max(12,height*.018))unique.push(a);
  else if(a.raw.length>prev.raw.length)prev.raw=a.raw;
 });
 if(!unique.length)return [];
 const rows=[];
 unique.forEach((a,i)=>{
  const prev=unique[i-1],next=unique[i+1];
  const top=prev?(prev.cy+a.cy)/2:Math.max(height*.045,a.cy-height*.075);
  const bottom=next?(a.cy+next.cy)/2:Math.min(height,a.cy+height*.09);
  const rowWords=valid.filter(w=>{const cy=(w.bbox.y0+w.bbox.y1)/2;return cy>=top&&cy<bottom});
  const col=[];
  for(let c=0;c<17;c++)col.push(joinWords(wordsInColumn(rowWords,x[c],x[c+1])));
  const offerId=cleanNum(a.raw.replace(/[Oo]/g,"0").replace(/[Il]/g,"1"))||cleanNum(col[5]);
  const offerName=cleanText(col[6]);
  if(!offerId||!offerName)return;
  rows.push({sponsor:"ALL",offerId,offerName,sent:cleanNum(col[12]),spClicks:cleanNum(col[7]),clicks:cleanNum(col[8]),rev:cleanNum(col[14]),conversions:cleanNum(col[13])});
 });
 return rows;
}
async function runOCR(){
 if(!selectedFile)return;
 if(!window.Tesseract){setStatus("OCR library could not load. Check your internet connection and refresh.","error");return}
 $("readBtn").disabled=true;$("progressWrap").hidden=false;$("progressBar").style.width="0%";$("progressText").textContent="Reading screenshot…";setStatus("");
 try{
  const bitmap=await createImageBitmap(selectedFile);
  const scale=Math.max(2,Math.min(3,1800/bitmap.width));
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close?.();
  const result=await Tesseract.recognize(canvas,"eng",{
   logger:m=>{
    if(m.status){
     $("progressText").textContent=m.status+(m.progress!=null?" · "+Math.round(m.progress*100)+"%":"");
     if(m.progress!=null)$("progressBar").style.width=(m.progress*100)+"%";
    }
   }
  });
  const rows=extractRowsFromWords(result.data.words||[],canvas.width,canvas.height);
  $("inputBody").innerHTML="";
  if(rows.length){
   rows.forEach(addInputRow);
   setStatus(rows.length+" row(s) read from the screenshot and filled automatically. Review any OCR mistakes, then generate the report.","success");
  }else{
   $("inputBody").innerHTML='<tr class="empty"><td colspan="9">No table rows detected. Try a sharper screenshot showing the full table.</td></tr>';
   setStatus("Could not detect the rows reliably. Make sure the S.NO column and full table are visible, then try again.","error");
  }
 }catch(err){setStatus("OCR failed: "+err.message,"error")}
 finally{$("readBtn").disabled=false}
};
$("readBtn").onclick=runOCR;

function readInput(){
 return [...$("inputBody").querySelectorAll("tr")].filter(tr=>!tr.classList.contains("empty")).map(tr=>{
  const o={};fields.forEach(f=>o[f]=tr.querySelector("."+f)?.value.trim()||"");return o;
 }).filter(r=>r.offerId);
}
function n(v){const x=Number(cleanNum(v));return Number.isFinite(x)?x:0}
function fmt(v){return Number.isInteger(v)?String(v):v.toFixed(2).replace(/0+$/,"").replace(/\.$/,"")}
$("generateBtn").onclick=()=>{
 let rows=readInput();
 if(!rows.length){setStatus("No rows were extracted. Upload a screenshot first.","error");return}
 if($("combineCheck").checked){
  const map=new Map();
  rows.forEach(r=>{
   const key=r.offerId;
   if(!map.has(key))map.set(key,{...r});
   else{
    const a=map.get(key);
    ["sent","spClicks","clicks","rev","conversions"].forEach(f=>a[f]=n(a[f])+n(r[f]));
    if(!a.offerName)a.offerName=r.offerName;
   }
  });
  rows=[...map.values()];
 }
 reportRows=rows;
 const sums={sent:0,spClicks:0,clicks:0,rev:0,conversions:0};
 rows.forEach(r=>Object.keys(sums).forEach(f=>sums[f]+=n(r[f])));
 // Keep the entire result in the Extracted rows table; append totals as its last row.
 const body=$("inputBody");body.innerHTML="";
 rows.forEach(r=>{
  const tr=document.createElement("tr");
  [r.sponsor||"ALL",r.offerId,r.offerName,r.sent,r.spClicks,r.clicks,r.rev,r.conversions].forEach((v,i)=>{
   const td=document.createElement("td");
   if(i<fields.length){
    const inp=document.createElement("input");inp.className=fields[i];inp.value=v??"";
    if(fields[i]==="offerName")inp.classList.add("name");
    if(fields[i]==="sponsor")inp.classList.add("sponsor");
    if(i>=3)inp.inputMode="decimal";
    td.appendChild(inp);
   }
   tr.appendChild(td);
  });
  const td=document.createElement("td");tr.appendChild(td);body.appendChild(tr);
 });
 const total=document.createElement("tr");total.className="total-row";
 ["","TOTAL","",fmt(sums.sent),fmt(sums.spClicks),fmt(sums.clicks),fmt(sums.rev),fmt(sums.conversions)," "].forEach(v=>{
  const td=document.createElement("td");td.textContent=v;total.appendChild(td);
 });body.appendChild(total);
 $("copyBtn").disabled=false;$("csvBtn").disabled=false;
 setStatus("Combined report and totals are ready in Extracted rows.","success");
};
function tableText(){
 const rows=[["Sponsor","Offer Id","Offer Name","Sent","Sp_Clicks","Clicks","Rev","Conversions"],
 ...reportRows.map(r=>[r.sponsor||"ALL",r.offerId,r.offerName,r.sent,r.spClicks,r.clicks,r.rev,r.conversions])];
 const sums={sent:0,spClicks:0,clicks:0,rev:0,conversions:0};
 reportRows.forEach(r=>Object.keys(sums).forEach(f=>sums[f]+=n(r[f])));
 rows.push(["","TOTAL","",fmt(sums.sent),fmt(sums.spClicks),fmt(sums.clicks),fmt(sums.rev),fmt(sums.conversions)]);
 return rows;
}
$("copyBtn").onclick=async()=>{
 const t=tableText().map(r=>r.join("\t")).join("\n");
 try{await navigator.clipboard.writeText(t);$("copyBtn").textContent="Copied!"}
 catch(e){setStatus("Clipboard access was blocked by the browser.","error")}
};
$("csvBtn").onclick=()=>{
 const csv=tableText().map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="offer-report.csv";a.click();URL.revokeObjectURL(a.href);
};
