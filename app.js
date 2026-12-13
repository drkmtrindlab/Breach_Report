const $=id=>document.getElementById(id);
const CONFIG={GAS_WEB_APP_URL:"https://script.google.com/macros/s/AKfycbzONM1temOUwNvBMptBrBAHxlUKR8XfQ1UcFCHuyFyvAxt_OEmPHF150Wc4CI6dZsKDYw/exec"};
let KEY="breach-report-records-v2",form=$("reportForm"),authToken=sessionStorage.getItem("breachAuthToken")||"",currentUser=null;let records=[],installPrompt=null,attachedPhotos=[];
const fields=[...form.querySelectorAll("[name]")].filter(e=>e.name!=="recordId");
function read(){const d={recordId:$("recordId").value};$("recordTypeValue").value=$("recordTypeSelect").value;$("reviewStatusValue").value=$("reviewStatusSelect").value||"Pending";fields.forEach(e=>{if(e.type==="radio"){if(e.checked)d[e.name]=e.value}else if(e.type==="checkbox"){d[e.name]=e.checked}else{d[e.name]=e.value.trim()}});d.updatedAt=new Date().toISOString();return d}
function fill(d={}){form.reset();$("recordId").value=d.recordId||"";fields.forEach(e=>{if(e.type==="checkbox")e.checked=!!d[e.name];else if(e.type==="radio")e.checked=e.value===(d[e.name]||"");else e.value=d[e.name]||""});$("recordTypeSelect").value=d.recordType||"";$("reviewStatusSelect").value=d.reviewStatus||"Pending";$("recordTypeValue").value=d.recordType||"";$("reviewStatusValue").value=d.reviewStatus||"Pending";loadPhotos(d.recordId||"");validate();renderHistory()}
function say(t){$("saveMessage").textContent=t}
const PHOTO_DB="breach-report-photos",PHOTO_STORE="photos";
function openPhotoDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(PHOTO_DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(PHOTO_STORE,{keyPath:"id"});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function photoPut(item){const db=await openPhotoDB();return new Promise((resolve,reject)=>{const tx=db.transaction(PHOTO_STORE,"readwrite");tx.objectStore(PHOTO_STORE).put(item);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}
async function photoGet(recordId){const db=await openPhotoDB();return new Promise((resolve,reject)=>{const req=db.transaction(PHOTO_STORE).objectStore(PHOTO_STORE).getAll();req.onsuccess=()=>resolve(req.result.filter(x=>x.recordId===recordId));req.onerror=()=>reject(req.error)})}
async function photoDelete(id){const db=await openPhotoDB();return new Promise((resolve,reject)=>{const tx=db.transaction(PHOTO_STORE,"readwrite");tx.objectStore(PHOTO_STORE).delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}
function renderPhotos(){const root=$("photoList");if(!root)return;root.replaceChildren();attachedPhotos.forEach(p=>{const card=document.createElement("div");card.className="photo-thumb";const img=document.createElement("img");img.src=p.data;img.alt=p.caption||p.name;const caption=document.createElement("input");caption.placeholder="Photo caption";caption.value=p.caption||"";caption.onchange=async()=>{p.caption=caption.value;await photoPut(p)};const remove=document.createElement("button");remove.type="button";remove.textContent="Remove";remove.onclick=async()=>{await photoDelete(p.id);attachedPhotos=attachedPhotos.filter(x=>x.id!==p.id);renderPhotos()};card.append(img,caption,remove);root.append(card)})}
async function loadPhotos(recordId){attachedPhotos=recordId?await photoGet(recordId).catch(()=>[]):[];renderPhotos()}
async function addPhotos(files){let recordId=$("recordId").value;if(!recordId){recordId=crypto.randomUUID?.()||String(Date.now());$("recordId").value=recordId}for(const file of files){if(!file.type.startsWith("image/"))continue;if(file.size>8*1024*1024){say("Skipped "+file.name+" (maximum 8 MB per image).");continue}const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)});const p={id:recordId+"-"+Date.now()+"-"+Math.random().toString(16).slice(2),recordId,name:file.name,caption:"",data};await photoPut(p);attachedPhotos.push(p)}renderPhotos();say("Pictures attached to this report on this device.")}

function localSave(d){let i=records.findIndex(x=>x.recordId===d.recordId);if(i<0)records.push(d);else records[i]=d;localStorage.setItem(KEY,JSON.stringify(records));renderHistory()}
function renderDashboard(){
 const all=records||[],now=new Date(),monthKey=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0");
 const dateOf=r=>String(r.dateUsed||r.dateBuilt||"").slice(0,10);
 const total=all.length,monthCount=all.filter(r=>dateOf(r).slice(0,7)===monthKey).length;
 const training=all.filter(r=>r.recordType==="Training").length,operational=all.filter(r=>r.recordType==="Operational").length;
 const pending=all.filter(r=>(r.reviewStatus||"Pending")!=="Reviewed").length;
 $("dashTotal").textContent=total;$("dashMonth").textContent=monthCount;$("dashTraining").textContent=training;$("dashOperational").textContent=operational;$("dashPending").textContent=pending;
 const chart=$("monthlyChart");chart.replaceChildren();
 const months=[];for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);months.push({key:d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"),label:d.toLocaleDateString(undefined,{month:"short"})})}
 const counts=months.map(m=>all.filter(r=>dateOf(r).slice(0,7)===m.key).length),max=Math.max(1,...counts);
 months.forEach((m,i)=>{const col=document.createElement("div");col.className="month-column";const value=document.createElement("b");value.textContent=counts[i];const bar=document.createElement("div");bar.className="month-bar";bar.style.height=Math.max(4,counts[i]/max*76)+"px";const label=document.createElement("span");label.textContent=m.label;col.append(value,bar,label);chart.append(col)});
 const reviewed=all.filter(r=>r.reviewStatus==="Reviewed").length,unreviewed=total-reviewed,breakdown=$("reviewBreakdown");breakdown.replaceChildren();
 [["Reviewed",reviewed],["Needs review",unreviewed]].forEach(([label,count])=>{const row=document.createElement("div");row.className="review-row";const name=document.createElement("span"),value=document.createElement("b"),track=document.createElement("div"),fill=document.createElement("i");name.textContent=label;value.textContent=count;track.className="review-track";fill.style.width=(total?count/total*100:0)+"%";track.append(fill);row.append(name,value,track);breakdown.append(row)});
}
function renderHistory(){const q=$("historySearch").value.toLowerCase(),items=records.filter(r=>[r.reportNumber,r.location,r.incidentName,r.team].join(" ").toLowerCase().includes(q)).sort((a,b)=>(b.updatedAt||"").localeCompare(a.updatedAt||""));renderDashboard();$("reportCount").textContent=records.length;$("historyList").replaceChildren();if(!items.length){const p=document.createElement("p");p.className="empty";p.textContent="No matching saved reports."; $("historyList").append(p);return}items.forEach(r=>{const b=document.createElement("button");b.type="button";b.className="history-item"+(r.recordId===$("recordId").value?" active":"");const t=document.createElement("b"),s=document.createElement("small");t.textContent=r.reportNumber||"Untitled report";s.textContent=[r.location,r.dateUsed||r.dateBuilt].filter(Boolean).join(" · ")||"Draft";b.append(t,s);b.onclick=()=>fill(r);$("historyList").append(b)})}
function validate(){const d=read(),missing=[];if(!d.reportNumber)missing.push("Shot number");if(!d.dateBuilt)missing.push("Date built");if(!d.dateUsed)missing.push("Date used");if(!d.location)missing.push("Location of charge used");const el=$("saveMessage");if(el&&missing.length)el.dataset.validation=missing.join(", ");return missing}
async function postAction(action,data={}){return new Promise((resolve,reject)=>{let done=false;const requestId=crypto.randomUUID?.()||String(Date.now())+"-"+Math.random();const handler=e=>{if(e.data?.type!=="BREACH_REPORT_API"||e.data?.requestId!==requestId)return;finish(e.data.ok?null:Error(e.data.error||"Request failed"),e.data)};function finish(err,result){if(done)return;done=true;clearTimeout(timer);removeEventListener("message",handler);err?reject(err):resolve(result)}addEventListener("message",handler);const timer=setTimeout(()=>finish(Error("No response received. Try again.")),90000);$("transportForm").action=CONFIG.GAS_WEB_APP_URL;$("transportPayload").value=JSON.stringify({action,...data,token:authToken,requestId});$("transportForm").submit()})}
async function loadSheets(){setStatus("Connecting…");const x=await postAction("list");records=x.records||[];localStorage.setItem(KEY,JSON.stringify(records));renderHistory();setStatus("Google Sheets connected")}
function setStatus(t){$("connectionStatus").textContent=t}
async function saveSheets(d){await postAction("save",{record:d})}
async function save(){const d=read();if(!d.recordId){d.recordId=crypto.randomUUID?.()||String(Date.now());$("recordId").value=d.recordId}localSave(d);try{await saveSheets(d);say("Saved on this device and Google Sheets.")}catch(e){say("Saved on this device. Sheets sync: "+e.message)}renderHistory()}
function addField(grid,label,value,wide=false){const box=document.createElement("div");box.className="pr-field"+(wide?" wide":"");const l=document.createElement("div"),v=document.createElement("div");l.className="pr-label";l.textContent=label;l.textContent=label;v.className="pr-value";v.textContent=value||"Not recorded";box.append(l,v);grid.append(box)}
function printReport(){
 const root=$("printReport");
 root.replaceChildren();
 const clone=form.cloneNode(true);
 clone.removeAttribute("id");
 clone.classList.add("print-clone");
 const originals=[...form.querySelectorAll("input,select,textarea")];
 const copies=[...clone.querySelectorAll("input,select,textarea")];
 originals.forEach((source,i)=>{
   const target=copies[i];
   if(!target)return;
   if(source.type==="hidden"){target.remove();return}
   if(source.type==="checkbox"||source.type==="radio"){
     target.checked=source.checked;
   }else if(source.tagName==="SELECT"){
     target.value=source.value;
   }else if(source.type!=="file"){
     target.value=source.value;
   }
 });
 clone.querySelectorAll(".photo-attachments,.paper-actions,.no-print").forEach(el=>el.remove());
 root.append(clone);
 if(attachedPhotos.length){
   const ps=document.createElement("section");
   ps.className="photo-print-section";
   const heading=document.createElement("div");
   heading.className="table-caption";
   heading.textContent="PHOTOGRAPHS";
   ps.append(heading);
   const grid=document.createElement("div");
   grid.className="photo-print-grid";
   attachedPhotos.forEach(photo=>{
     const figure=document.createElement("figure");
     const img=document.createElement("img");
     const caption=document.createElement("figcaption");
     img.src=photo.data;
     img.alt=photo.caption||photo.name;
     caption.textContent=photo.caption||photo.name;
     figure.append(img,caption);
     grid.append(figure);
   });
   ps.append(grid);
   root.append(ps);
 }
 window.print();
}
async function enterWorkspace(user){currentUser=user;KEY="breach-report-records-v2-"+user.username.toLowerCase();$("loginScreen").hidden=true;$("appHeader").hidden=false;$("appMain").hidden=false;$("adminPanel").hidden=user.role!=="admin";try{records=JSON.parse(localStorage.getItem(KEY)||"[]")}catch{records=[]}renderHistory();if(user.role==="admin")loadUsers().catch(e=>say("Account list: "+e.message));await loadSheets().catch(e=>{setStatus("Offline");say("Sheets connection: "+e.message)})}
async function loadUsers(){const x=await postAction("users");const root=$("userList");root.replaceChildren();(x.users||[]).forEach(u=>{const row=document.createElement("div");row.className="user-row";const name=document.createElement("strong"),state=document.createElement("span"),actions=document.createElement("div");name.textContent=u.username;state.textContent=u.active?"Active":"Disabled";state.className=u.active?"user-active":"user-disabled";if(u.username.toLowerCase()!=="drkmtrinds@gmail.com"){const toggle=document.createElement("button");toggle.type="button";toggle.className="btn secondary";toggle.textContent=u.active?"Disable":"Enable";toggle.onclick=async()=>{await postAction("setUserActive",{username:u.username,active:!u.active});await loadUsers()};const reset=document.createElement("button");reset.type="button";reset.className="btn secondary";reset.textContent="Reset password";reset.onclick=async()=>{const p=prompt("Enter a temporary password (at least 8 characters):");if(p===null)return;await postAction("resetPassword",{username:u.username,password:p});alert("Password reset. Share the temporary password securely.");};actions.append(toggle,reset)}row.append(name,state,actions);root.append(row)})}
$("addUserButton").onclick=async()=>{const username=prompt("New user's email / username:");if(!username)return;const password=prompt("Set a temporary password (at least 8 characters):");if(password===null)return;try{await postAction("addUser",{username,password});await loadUsers();alert("Account created. Share the temporary password securely.")}catch(e){alert(e.message)}};
$("logoutButton").onclick=()=>{sessionStorage.removeItem("breachAuthToken");authToken="";currentUser=null;records=[];$("appMain").hidden=true;$("appHeader").hidden=true;$("loginScreen").hidden=false;$("loginPassword").value="";$("loginMessage").textContent="Signed out."};
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();const button=$("loginSubmit"),message=$("loginMessage");button.disabled=true;message.textContent="Signing in…";try{const x=await postAction("login",{username:$("loginUsername").value.trim(),password:$("loginPassword").value});authToken=x.token;sessionStorage.setItem("breachAuthToken",authToken);$("loginPassword").value="";message.textContent="";await enterWorkspace(x.user)}catch(err){message.textContent=err.message||"Unable to sign in."}finally{button.disabled=false}});
$("saveButton").onclick=save;$("printButton").onclick=printReport;$("printButtonBottom").onclick=printReport;$("newReportButton").onclick=()=>{fill();say("New report started.")};$("historySearch").oninput=renderHistory;$("photoFiles").onchange=e=>addPhotos([...e.target.files]);form.addEventListener("input",()=>{validate();clearTimeout(window.autoSaveTimer);window.autoSaveTimer=setTimeout(()=>{const d=read();if(d.reportNumber||d.location||d.incidentSummary){if(!d.recordId){d.recordId="draft-"+Date.now();$("recordId").value=d.recordId}localSave(d);say("Draft saved on this device.")}},700)});form.addEventListener("change",validate);
addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installButton").hidden=false});$("installButton").onclick=async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("installButton").hidden=true};if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(()=>{});
if(authToken){postAction("whoami").then(x=>enterWorkspace(x.user)).catch(()=>{sessionStorage.removeItem("breachAuthToken");authToken="";$("loginScreen").hidden=false})}


/* Standalone scientific calculator — deliberately separate from report calculations. */
(()=>{
 const screen=$("calcScreen"),expression=$("calcExpression"),message=$("calcMessage"),keys=$("calculatorKeys");
 const panel=$("calculatorPanel"),toggle=$("calculatorToggle");
 const calcLaunch=$("calculatorLaunch"),formulaLaunch=$("formulaLaunch");
 const formulaPanel=$("formulaPanel"),formulaToggle=$("formulaToggle");
 const phoneView=()=>window.matchMedia("(max-width: 560px)").matches;
 let drawerHistoryActive=false;
 const syncDrawerLabels=()=>{
  toggle?.setAttribute("aria-expanded",String(panel?.classList.contains("is-open")));
  formulaToggle?.setAttribute("aria-expanded",String(formulaPanel?.classList.contains("is-open")));
  if(toggle?.querySelector("span"))toggle.querySelector("span").textContent=panel?.classList.contains("is-open")?"›":"‹";
  if(formulaToggle?.querySelector("span"))formulaToggle.querySelector("span").textContent=formulaPanel?.classList.contains("is-open")?"‹":"›";
 };
 const closeDrawers=()=>{
  panel?.classList.remove("is-open");formulaPanel?.classList.remove("is-open");
  if(panel)panel.style.transform="";syncDrawerLabels();
 };
 const openDrawer=(which)=>{
  const target=which==="formula"?formulaPanel:panel;
  const other=which==="formula"?panel:formulaPanel;
  if(!target)return;
  const wasOpen=target.classList.contains("is-open");
  if(wasOpen){
   closeDrawers();
   if(phoneView()&&drawerHistoryActive){drawerHistoryActive=false;history.back();}
   return;
  }
  other?.classList.remove("is-open");
  target.classList.add("is-open");syncDrawerLabels();
  if(phoneView()&&!drawerHistoryActive){
   history.pushState({...history.state,breachToolDrawer:true},"",location.href);
   drawerHistoryActive=true;
  }
 };
 window.addEventListener("popstate",()=>{
  if(!drawerHistoryActive)return;
  drawerHistoryActive=false;closeDrawers();
 });
 if(panel&&toggle)toggle.addEventListener("click",()=>openDrawer("calculator"));
 if(formulaPanel&&formulaToggle)formulaToggle.addEventListener("click",()=>openDrawer("formula"));
 if(calcLaunch&&panel)calcLaunch.addEventListener("click",()=>openDrawer("calculator"));
 if(formulaLaunch&&formulaPanel)formulaLaunch.addEventListener("click",()=>openDrawer("formula"));
 const dragHandle=$("calculatorDragHandle");
 if(dragHandle&&panel){
  let startY=0,dragY=0,dragging=false;
  dragHandle.addEventListener("pointerdown",e=>{
   if(!panel.classList.contains("is-open")||e.pointerType==="mouse")return;
   dragging=true;startY=e.clientY;dragY=0;panel.classList.add("is-dragging");
   dragHandle.setPointerCapture(e.pointerId);e.preventDefault();
  });
  dragHandle.addEventListener("pointermove",e=>{
   if(!dragging)return;dragY=Math.max(0,e.clientY-startY);
   panel.style.transform="translateY("+dragY+"px)";
  });
  const finishDrag=()=>{
   if(!dragging)return;dragging=false;panel.classList.remove("is-dragging");
   if(dragY>85){
    closeDrawers();
    if(phoneView()&&drawerHistoryActive){drawerHistoryActive=false;history.back();}
   }else panel.style.transform="";
   dragY=0;
  };
  dragHandle.addEventListener("pointerup",finishDrag);
  dragHandle.addEventListener("pointercancel",finishDrag);
 }
 const volumeInputs=["roomLength","roomWidth","roomHeight"].map(id=>$(id));
 const volumeOutput=$("volumeResult");
 const updateVolume=()=>{
  const values=volumeInputs.map(el=>el?Number(el.value):NaN);
  if(values.every((v,i)=>Number.isFinite(v)&&v>0)){
   volumeOutput.textContent=(values[0]*values[1]*values[2]).toLocaleString(undefined,{maximumFractionDigits:2});
  }else volumeOutput.textContent="—";
 };
 volumeInputs.forEach(el=>el?.addEventListener("input",updateVolume));
 const measurementValue=$("measurementValue"),measurementUnit=$("measurementUnit");
 const measurementResult=$("measurementResult"),measurementUnitResult=$("measurementUnitResult");
 const updateMeasurement=()=>{
  const value=measurementValue?.value===""?NaN:Number(measurementValue?.value);
  if(!Number.isFinite(value)){measurementResult.textContent="—";measurementUnitResult.textContent="";return}
  const fromFeet=measurementUnit.value==="feet";
  const converted=fromFeet?value*12:value/12;
  measurementResult.textContent=converted.toLocaleString(undefined,{maximumFractionDigits:4});
  measurementUnitResult.textContent=fromFeet?"inches":"feet";
 };
 measurementValue?.addEventListener("input",updateMeasurement);
 measurementUnit?.addEventListener("change",updateMeasurement);
 const formulaSearch=$("formulaSearch"),formulaList=$("formulaList"),formulaNoResults=$("formulaNoResults");
 if(formulaSearch&&formulaList){
  formulaSearch.addEventListener("input",()=>{
   const query=formulaSearch.value.trim().toLowerCase();let visible=0;
   formulaList.querySelectorAll("article").forEach(item=>{
    const match=!query||item.dataset.search.includes(query)||item.textContent.toLowerCase().includes(query);
    item.hidden=!match;if(match)visible++;
   });
   if(formulaNoResults)formulaNoResults.hidden=visible!==0;
  });
 }
 return;

 let lastAnswer=0;
 const setMessage=t=>{message.textContent=t};
 function tokenize(source){
  const tokens=[];let i=0;
  while(i<source.length){
   if(/\s/.test(source[i])){i++;continue}
   const rest=source.slice(i),number=rest.match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i),word=rest.match(/^[a-z]+/i);
   if(number){tokens.push({type:"number",value:Number(number[0])});i+=number[0].length;continue}
   if(word){tokens.push({type:"word",value:word[0].toLowerCase()});i+=word[0].length;continue}
   if("+-*/^()%".includes(source[i])){tokens.push({type:source[i],value:source[i]});i++;continue}
   throw Error("Unsupported character");
  }
  return tokens;
 }
 function calculate(source){
  const t=tokenize(source);let p=0;
  const peek=()=>t[p],take=()=>t[p++];
  function primary(){
   const x=take();if(!x)throw Error("Incomplete expression");
   if(x.type==="number")return x.value;
   if(x.type==="("){const v=add();if(take()?.type!==")")throw Error("Missing )");return v}
   if(x.type==="word"){
    if(x.value==="ans")return lastAnswer;
    if(take()?.type!=="(")throw Error("Function needs parentheses");
    const v=add();if(take()?.type!==")")throw Error("Missing )");
    const f={
     sqrt:()=>{if(v<0)throw Error("Invalid square root");return Math.sqrt(v)},
     cbrt:()=>Math.cbrt(v),
     abs:()=>Math.abs(v),exp:()=>Math.exp(v)
    };
    if(!f[x.value])throw Error("Unknown function");return f[x.value]();
   }
   throw Error("Check expression");
  }
  function power(){let v=primary();if(peek()?.type==="^"){take();v=Math.pow(v,unary())}return v}
  function unary(){if(peek()?.type==="+"){take();return unary()}if(peek()?.type==="-"){take();return -unary()}return power()}
  function multiply(){let v=unary();while(["*","/","%"].includes(peek()?.type)){const op=take().type,b=unary();if((op==="/"||op==="%")&&b===0)throw Error("Cannot divide by zero");v=op==="*"?v*b:op==="/"?v/b:v%b}return v}
  function add(){let v=multiply();while(["+","-"].includes(peek()?.type)){const op=take().type,b=multiply();v=op==="+"?v+b:v-b}return v}
  if(!t.length)throw Error("Enter a calculation");
  const result=add();if(p!==t.length)throw Error("Check expression");
  if(!Number.isFinite(result))throw Error("Result is outside the valid range");
  return result;
 }
 function format(n){return Number(n.toPrecision(12)).toString()}
 function insert(v){
  if(v==="clear"){screen.value="";expression.textContent="";setMessage("Ready");screen.focus();return}
  if(v==="back"){screen.value=screen.value.slice(0,-1);screen.focus();return}
  if(v==="="){solve();return}
  if(v==="^2")screen.value+="^2";
  else if(v==="ans")screen.value+="ans";
  else screen.value+=v;
  setMessage("Ready");screen.focus();
 }
 function solve(){
  const raw=screen.value;
  try{const result=calculate(raw);lastAnswer=result;expression.textContent=raw+" =";screen.value=format(result);setMessage("Calculated")}
  catch(e){setMessage(e.message||"Unable to calculate")}
 }
 keys.addEventListener("click",e=>{const b=e.target.closest("button[data-calc]");if(b)insert(b.dataset.calc)});
 screen.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key==="="){e.preventDefault();solve()}else if(e.key==="Escape"){e.preventDefault();insert("clear")}});
 screen.addEventListener("input",()=>setMessage("Ready"));
 const formulaSearch=$("formulaSearch"),formulaList=$("formulaList"),formulaNoResults=$("formulaNoResults");
 if(formulaSearch&&formulaList){
  formulaSearch.addEventListener("input",()=>{
   const query=formulaSearch.value.trim().toLowerCase();let visible=0;
   formulaList.querySelectorAll("article").forEach(item=>{
    const match=!query||item.dataset.search.includes(query)||item.textContent.toLowerCase().includes(query);
    item.hidden=!match;if(match)visible++;
   });
   if(formulaNoResults)formulaNoResults.hidden=visible!==0;
  });
 }
})();
