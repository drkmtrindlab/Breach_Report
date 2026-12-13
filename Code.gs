const SHEET_NAME="Reports";
const HEADERS=["recordId","reportNumber","dateBuilt","timeBuilt","buildLocation","buildName","preparedBy","team","buildReference","inventoryReference","buildVerification","verifiedBy","buildNotes","dateUsed","timeUsed","location","incidentName","incidentLead","weather","visibility","objective","outcome","incidentSummary","observations","deviations","photos","video","evidenceReference","injuryStatus","propertyDamage","safetyConcerns","notifications","accountability","whatWorked","improvements","recommendations","preparedDate","reviewStatus","reviewedBy","reviewDate","reviewComments","updatedAt","calculationResults","calculationSource","calculatedBy","calculationVerification","calculationVerifiedBy","calculationVerifiedDate","resultLabel1","resultValue1","resultUnit1","resultLabel2","resultValue2","resultUnit2","resultLabel3","resultValue3","resultUnit3","materialRef1","materialVerify1","materialNotes1","materialRef2","materialVerify2","materialNotes2","materialRef3","materialVerify3","materialNotes3","materialRef4","materialVerify4","materialNotes4","metricRef1","metricVerify1","metricNotes1","metricRef2","metricVerify2","metricNotes2","metricRef3","metricVerify3","metricNotes3","tntRecord","tntSource","tntVerifier","newRecord","newSource","newVerifier","actualTntRecord","actualTntSource","actualTntVerifier","distanceRecord","distanceSource","distanceVerifier","pressureRecord","pressureSource","pressureVerifier","photosNo","videoNo","chargeType","firingSystem","constructionMaterial","attachmentMethod","placement","expType1","expAmount1","expActualGrain1","expRE1","expNEW1","expTNTEquiv1","expType2","expAmount2","expActualGrain2","expRE2","expNEW2","expTNTEquiv2","expType3","expAmount3","expActualGrain3","expRE3","expNEW3","expTNTEquiv3","expType4","expAmount4","expActualGrain4","expRE4","expNEW4","expTNTEquiv4","expType5","expAmount5","expActualGrain5","expRE5","expNEW5","expTNTEquiv5","expType6","expAmount6","expActualGrain6","expRE6","expNEW6","expTNTEquiv6","expType7","expAmount7","expActualGrain7","expRE7","expNEW7","expTNTEquiv7","expType8","expAmount8","expActualGrain8","expRE8","expNEW8","expTNTEquiv8","metricSize1","metricGrams1","metricFactor1","metricActualGrains1","metricRE1","metricNEW1","metricSize2","metricGrams2","metricFactor2","metricActualGrains2","metricRE2","metricNEW2","metricSize3","metricGrams3","metricFactor3","metricActualGrains3","metricRE3","metricNEW3","metricSize4","metricGrams4","metricFactor4","metricActualGrains4","metricRE4","metricNEW4","metricSize5","metricGrams5","metricFactor5","metricActualGrains5","metricRE5","metricNEW5","metricSize6","metricGrams6","metricFactor6","metricActualGrains6","metricRE6","metricNEW6","tntUnit","tntNotes","newUnit","newNotes","actualTntUnit","actualTntNotes","distanceUnit","distanceNotes","pressureUnit","pressureNotes","recordType"];
function setup(){
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  let sh=ss.getSheetByName(SHEET_NAME);
  if(!sh)sh=ss.insertSheet(SHEET_NAME);
  const lastCol=sh.getLastColumn();
  const existing=lastCol?sh.getRange(1,1,1,lastCol).getDisplayValues()[0].filter(String):[];
  if(!existing.length){
    if(sh.getMaxColumns()<HEADERS.length)sh.insertColumnsAfter(sh.getMaxColumns(),HEADERS.length-sh.getMaxColumns());
    sh.getRange(1,1,1,HEADERS.length).setValues([HEADERS]);
    sh.setFrozenRows(1);
    sh.getRange(1,1,1,HEADERS.length).setFontWeight("bold").setBackground("#152536").setFontColor("#fff");
    sh.autoResizeColumns(1,HEADERS.length);
    return;
  }
  const missing=HEADERS.filter(h=>!existing.includes(h));
  if(missing.length){
    const firstNew=sh.getLastColumn()+1;
    if(sh.getMaxColumns()<firstNew+missing.length-1)sh.insertColumnsAfter(sh.getMaxColumns(),firstNew+missing.length-1-sh.getMaxColumns());
    sh.getRange(1,firstNew,1,missing.length).setValues([missing]);
    sh.getRange(1,firstNew,1,missing.length).setFontWeight("bold").setBackground("#152536").setFontColor("#fff");
    sh.autoResizeColumns(firstNew,missing.length);
  }
  sh.setFrozenRows(1);
}
const USERS_SHEET="ApprovedUsers";
const SESSION_TTL=21600;
const PASSWORD_ROUNDS=12000;
function setupInitialAdmin(){
  const ui=SpreadsheetApp.getUi();
  const email="drkmtrinds@gmail.com";
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  let sh=ss.getSheetByName(USERS_SHEET);
  if(!sh){sh=ss.insertSheet(USERS_SHEET);sh.appendRow(["username","salt","passwordHash","role","active","createdAt","updatedAt"]);sh.setFrozenRows(1);sh.getRange(1,1,1,7).setFontWeight("bold").setBackground("#152536").setFontColor("#fff");}
  const found=findUser_(email);
  if(found&&found.active){ui.alert("The administrator account already exists.");return;}
  const a=ui.prompt("Create administrator password","Enter a password with at least 12 characters.",ui.ButtonSet.OK_CANCEL);
  if(a.getSelectedButton()!==ui.Button.OK)return;
  const b=ui.prompt("Confirm administrator password","Enter the same password again.",ui.ButtonSet.OK_CANCEL);
  if(b.getSelectedButton()!==ui.Button.OK)return;
  const password=a.getResponseText();
  if(password.length<12||password!==b.getResponseText()){ui.alert("Passwords must match and be at least 12 characters.");return;}
  writeUser_(email,password,"admin",true);
  ui.alert("Administrator account created for "+email+". You can now sign in to Breach Report.");
}
function doGet(){return ContentService.createTextOutput("Breach Report API. Sign in through the application.").setMimeType(ContentService.MimeType.TEXT);}
function doPost(e){
  let out;
  try{
    const p=JSON.parse((e.parameter&&e.parameter.payload)||"{}");
    out=handleAction_(p);
  }catch(err){out={ok:false,error:String(err.message||err)};}
  out.type="BREACH_REPORT_API";
  const payload=JSON.stringify(out).replace(/</g,"\\u003c");
  return HtmlService.createHtmlOutput("<script>parent.postMessage("+payload.replace(/</g,"\\u003c")+",'*');</script>");
}
function handleAction_(p){
  const action=String(p.action||"");
  if(action==="login")return login_(p.username,p.password);
  if(action==="whoami"){const user=requireAuth_(p.token);return{ok:true,user:{username:user.username,role:user.role}};}
  const user=requireAuth_(p.token);
  if(action==="list")return{ok:true,records:listRecords_()};
  if(action==="save"){if(!p.record)throw Error("Invalid save request");saveRecord_(p.record);return{ok:true};}
  if(action==="users"){requireAdmin_(user);return{ok:true,users:listUsers_()};}
  if(action==="addUser"){requireAdmin_(user);const username=normalizeUsername_(p.username);validatePassword_(p.password);if(findUser_(username))throw Error("That account already exists.");writeUser_(username,p.password,"user",true);return{ok:true};}
  if(action==="setUserActive"){requireAdmin_(user);const username=normalizeUsername_(p.username);if(username==="drkmtrinds@gmail.com")throw Error("The administrator account cannot be disabled here.");const target=findUser_(username);if(!target)throw Error("User not found.");target.sheet.getRange(target.row,5).setValue(!!p.active);target.sheet.getRange(target.row,7).setValue(new Date());return{ok:true};}
  if(action==="resetPassword"){requireAdmin_(user);const username=normalizeUsername_(p.username);validatePassword_(p.password);const target=findUser_(username);if(!target)throw Error("User not found.");const salt=Utilities.getUuid()+Utilities.getUuid();target.sheet.getRange(target.row,2,1,2).setValues([[salt,passwordHash_(p.password,salt)]]);target.sheet.getRange(target.row,7).setValue(new Date());return{ok:true};}
  throw Error("Unsupported action.");
}
function login_(username,password){
  const name=normalizeUsername_(username),u=findUser_(name);
  if(!u||!u.active||!password||passwordHash_(String(password),u.salt)!==u.passwordHash)throw Error("Invalid username or password.");
  const token=Utilities.getUuid()+Utilities.getUuid();
  const key=tokenKey_(token);
  CacheService.getScriptCache().put("session_"+key,JSON.stringify({username:u.username}),SESSION_TTL);
  return{ok:true,token,user:{username:u.username,role:u.role}};
}
function requireAuth_(token){
  if(!token)throw Error("Please sign in again.");
  const cache=CacheService.getScriptCache(),key=tokenKey_(String(token)),raw=cache.get("session_"+key);
  if(!raw)throw Error("Your session expired. Please sign in again.");
  const session=JSON.parse(raw),u=findUser_(session.username);
  if(!u||!u.active){cache.remove("session_"+key);throw Error("This account is disabled.");}
  return{username:u.username,role:u.role};
}
function requireAdmin_(u){if(u.role!=="admin")throw Error("Administrator access required.");}
function tokenKey_(token){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,token,Utilities.Charset.UTF_8)).replace(/=+$/,"");}
function normalizeUsername_(value){const s=String(value||"").trim().toLowerCase();if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(s))throw Error("Enter a valid email address as the username.");return s;}
function validatePassword_(p){if(typeof p!=="string"||p.length<12)throw Error("Passwords must be at least 12 characters.");}
function passwordHash_(password,salt){
  let value=salt+password;
  for(let i=0;i<PASSWORD_ROUNDS;i++)value=Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,value,Utilities.Charset.UTF_8));
  return value;
}
function usersSheet_(){const ss=SpreadsheetApp.getActiveSpreadsheet();let sh=ss.getSheetByName(USERS_SHEET);if(!sh){sh=ss.insertSheet(USERS_SHEET);sh.appendRow(["username","salt","passwordHash","role","active","createdAt","updatedAt"]);sh.setFrozenRows(1);}return sh;}
function findUser_(username){
  const sh=usersSheet_(),last=sh.getLastRow();if(last<2)return null;
  const rows=sh.getRange(2,1,last-1,7).getValues();
  for(let i=0;i<rows.length;i++)if(String(rows[i][0]).toLowerCase()===String(username).toLowerCase())return{sheet:sh,row:i+2,username:String(rows[i][0]),salt:String(rows[i][1]),passwordHash:String(rows[i][2]),role:String(rows[i][3]),active:rows[i][4]===true||String(rows[i][4]).toUpperCase()==="TRUE"};
  return null;
}
function writeUser_(username,password,role,active){
  const sh=usersSheet_(),salt=Utilities.getUuid()+Utilities.getUuid(),hash=passwordHash_(String(password),salt),existing=findUser_(username),row=[username,salt,hash,role,!!active,new Date(),new Date()];
  if(existing)sh.getRange(existing.row,1,1,7).setValues([row]);else sh.appendRow(row);
}
function listUsers_(){
  const sh=usersSheet_(),last=sh.getLastRow();if(last<2)return[];
  return sh.getRange(2,1,last-1,7).getValues().map(r=>({username:String(r[0]),role:String(r[3]),active:r[4]===true||String(r[4]).toUpperCase()==="TRUE"})).filter(u=>u.username);
}
function listRecords_(){const sh=SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);if(!sh||sh.getLastRow()<2)return[];return sh.getRange(2,1,sh.getLastRow()-1,HEADERS.length).getValues().map(row=>{const o={};HEADERS.forEach((k,i)=>o[k]=row[i] instanceof Date?Utilities.formatDate(row[i],Session.getScriptTimeZone(),"yyyy-MM-dd"):row[i]);o.photos=o.photos===true||o.photos==="TRUE";o.video=o.video===true||o.video==="TRUE";return o}).filter(o=>o.recordId)}
function saveRecord_(record){const sh=SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);if(!sh)throw Error("Run setup() first");const id=String(record.recordId||Utilities.getUuid());const row=HEADERS.map(k=>record[k]??"");row[0]=id;row[HEADERS.indexOf("updatedAt")]=new Date();const ids=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,1).getValues().flat().map(String):[];const i=ids.indexOf(id);if(i>=0)sh.getRange(i+2,1,1,HEADERS.length).setValues([row]);else sh.appendRow(row)}
