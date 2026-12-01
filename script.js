const $=id=>document.getElementById(id);
let selectedFile=null, reportRows=[];
const fields=["sponsor","offerId","offerName","sent","spClicks","clicks","rev","conversions"];
const labels=["Sponsor","Offer ID","Offer Name","Sent","Sp_Clicks","Clicks","Rev","Conversions"];
$("fileInput").addEventListener("change",e=>setFile(e.target.files[0]));
function setFile(file){if(!file)return;selectedFile=file;$("fileName").textContent=file.name;$("readBtn").disabled=false;$("status").textContent="";}
const dz=$("dropZone");
["dragenter","dragover"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.style.borderColor="#477be5"}));
["dragleave","drop"].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.style.borderColor=""}));
dz.addEventListener("drop",e=>setFile(e.dataTransfer.files[0]));
$("clearBtn").onclick=()=>{selectedFile=null;$("fileInput").value="";$("fileName").textContent="No file selected";$("readBtn").disabled=true;$("status").textContent="";$("progressWrap").hidden=true;};
function cleanNum(s){return String(s??"").replace(/,/g,"").trim()}
function addInputRow(r={}){const body=$("inputBody");if(body.querySelector(".empty"))body.innerHTML="";const tr=document.createElement("tr");fields.forEach((f,i)=>{const td=document.createElement("td"),inp=document.createElement("input");inp.className=f;inp.placeholder=labels[i];inp.value=r[f]??(f==="sponsor"?"ALL":"");if(f==="offerName")inp.classList.add("name");if(f==="sponsor")inp.classList.add("sponsor");if(i>=3)inp.inputMode="decimal";td.appendChild(inp);tr.appendChild(td)});const td=document.createElement("td"),b=document.createElement("button");b.className="remove";b.textContent="×";b.title="Remove row";b.onclick=()=>{tr.remove();if(!$("inputBody").children.length)showEmptyInput()};td.appendChild(b);tr.appendChild(td);body.appendChild(tr)}
function showEmptyInput(){$("inputBody").innerHTML='<tr class="empty"><td colspan="9">No rows yet. Upload a screenshot or add a row manually.</td></tr>'}
$("addRowBtn").onclick=()=>addInputRow();
function parseOcr(text){
  const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean), starts=[];
  const startRe=/^\s*\d{1,4}\s+(?:hotmail|yahoo|aol|comcast|gmail|outlook|icloud|rr|att|verizon|charter|spectrum)\b/i;
  lines.forEach((line,i)=>{if(startRe.test(line))starts.push(i)});
  if(!starts.length){ // Fallback: rows beginning with serial, ISP, web ID, date, DG ID and offer ID
    lines.forEach((line,i)=>{if(/^\d+\s+\S+\s+\d{5,}\s+\d{4}-\d{2}-\d{2}\s+\S+\s+\d+/.test(line))starts.push(i)});
  }
  const records=[];
  starts.forEach((start,k)=>{
    const chunk=lines.slice(start,starts[k+1]??lines.length).join(" ");
    const prefix=chunk.match(/^\s*(\d+)\s+(\S+)\s+(\d{5,})\s+(\d{4}-\d{2}-\d{2})\s+(\S+)\s+(\d+)\s+/);
    if(!prefix)return;
    const rest=chunk.slice(prefix[0].length);
    const nums=[...rest.matchAll(/(?<![A-Za-z])\d[\d,]*(?:\.\d+)?/g)];
    if(nums.length<10)return;
    const last=nums.slice(-10), firstMetric=last[0].index;
    let offerName=rest.slice(0,firstMetric).replace(/^[\s\-|]+|[\s\-|]+$/g,"").replace(/\s+/g," ");
    const v=last.map(m=>cleanNum(m[0]));
    // Source metric order: Sp_Clicks, Clicks, Opens, Unsubs, Optout, Sent, CNV, Revenue, EPC, CPM
    records.push({sponsor:"ALL",offerId:prefix[6],offerName,sent:v[5],spClicks:v[0],clicks:v[1],rev:v[7],conversions:v[6]});
  });
  return records;
}
$("readBtn").onclick=async()=>{
 if(!selectedFile)return;
 if(!window.Tesseract){$("status").textContent="OCR library could not load. Check your internet connection and refresh.";return}
 $("readBtn").disabled=true;$("progressWrap").hidden=false;$("progressBar").style.width="0%";$("progressText").textContent="Starting OCR…";$("status").textContent="";
 try{
  const result=await Tesseract.recognize(selectedFile,"eng",{logger:m=>{if(m.status){$("progressText").textContent=m.status+(m.progress!=null?" · "+Math.round(m.progress*100)+"%":"");if(m.progress!=null)$("progressBar").style.width=(m.progress*100)+"%"}}});
  const rows=parseOcr(result.data.text);
  $("inputBody").innerHTML="";
  rows.forEach(addInputRow);
  if(!rows.length){showEmptyInput();$("status").className="status error";$("status").textContent="Could not reliably detect table rows. Try a clearer screenshot, or add rows manually. OCR text: "+result.data.text.slice(0,500)}
  else{$("status").className="status success";$("status").textContent=rows.length+" row(s) extracted. Please review the values before generating."}
 }catch(err){$("status").className="status error";$("status").textContent="OCR failed: "+err.message}
 finally{$("readBtn").disabled=false}
};
function readInput(){return [...$("inputBody").querySelectorAll("tr")].filter(tr=>!tr.classList.contains("empty")).map(tr=>{const o={};fields.forEach(f=>o[f]=tr.querySelector("."+f)?.value.trim()||"");return o}).filter(r=>r.offerId)}
function n(v){const x=Number(cleanNum(v));return Number.isFinite(x)?x:0}
function fmt(v){return Number.isInteger(v)?String(v):v.toFixed(2).replace(/0+$/,"").replace(/\.$/,"")}
$("generateBtn").onclick=()=>{
 let rows=readInput();
 if(!rows.length){$("status").className="status error";$("status").textContent="No valid rows. Upload a screenshot or add a row first.";return}
 if($("combineCheck").checked){
  const map=new Map();
  rows.forEach(r=>{const key=r.offerId; if(!map.has(key))map.set(key,{...r,sponsors:new Set([r.sponsor||"ALL"])});else{const a=map.get(key);a.sponsors.add(r.sponsor||"ALL");["sent","spClicks","clicks","rev","conversions"].forEach(f=>a[f]=n(a[f])+n(r[f]));if(!a.offerName)a.offerName=r.offerName}});
  rows=[...map.values()].map(r=>({...r,sponsor:[...r.sponsors].join(", ")}));
 }
 reportRows=rows;
 const sums={sent:0,spClicks:0,clicks:0,rev:0,conversions:0};
 rows.forEach(r=>Object.keys(sums).forEach(f=>sums[f]+=n(r[f])));
 const body=$("reportBody");body.innerHTML="";
 rows.forEach(r=>{const tr=document.createElement("tr");[r.sponsor||"ALL",r.offerId,r.offerName,r.sent,r.spClicks,r.clicks,r.rev,r.conversions].forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.appendChild(td)});body.appendChild(tr)});
 const total=document.createElement("tr");total.className="total-row";["","TOTAL","",fmt(sums.sent),fmt(sums.spClicks),fmt(sums.clicks),fmt(sums.rev),fmt(sums.conversions)].forEach(v=>{const td=document.createElement("td");td.textContent=v;total.appendChild(td)});body.appendChild(total);
 $("copyBtn").disabled=false;$("csvBtn").disabled=false;
};
function tableText(){const rows=[["Sponsor","Offer Id","Offer Name","Sent","Sp_Clicks","Clicks","Rev","Conversions"],...reportRows.map(r=>[r.sponsor,r.offerId,r.offerName,r.sent,r.spClicks,r.clicks,r.rev,r.conversions])];const sums={sent:0,spClicks:0,clicks:0,rev:0,conversions:0};reportRows.forEach(r=>Object.keys(sums).forEach(f=>sums[f]+=n(r[f])));rows.push(["","TOTAL","",fmt(sums.sent),fmt(sums.spClicks),fmt(sums.clicks),fmt(sums.rev),fmt(sums.conversions)]);return rows}
$("copyBtn").onclick=async()=>{const t=tableText().map(r=>r.join("\t")).join("\n");try{await navigator.clipboard.writeText(t);$("copyBtn").textContent="Copied!"}catch(e){$("status").textContent="Clipboard access was blocked by the browser."}};
$("csvBtn").onclick=()=>{const csv=tableText().map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="offer-report.csv";a.click();URL.revokeObjectURL(a.href)};
