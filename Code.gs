const SHEET_NAME="Reports";
const HEADERS=["recordId","reportNumber","dateBuilt","timeBuilt","buildLocation","buildName","preparedBy","team","buildReference","inventoryReference","buildVerification","verifiedBy","buildNotes","dateUsed","timeUsed","location","incidentName","incidentLead","weather","visibility","objective","outcome","incidentSummary","observations","deviations","photos","video","evidenceReference","injuryStatus","propertyDamage","safetyConcerns","notifications","accountability","whatWorked","improvements","recommendations","preparedDate","reviewStatus","reviewedBy","reviewDate","reviewComments","updatedAt","calculationResults","calculationSource","calculatedBy","calculationVerification","calculationVerifiedBy","calculationVerifiedDate","resultLabel1","resultValue1","resultUnit1","resultLabel2","resultValue2","resultUnit2","resultLabel3","resultValue3","resultUnit3","materialRef1","materialVerify1","materialNotes1","materialRef2","materialVerify2","materialNotes2","materialRef3","materialVerify3","materialNotes3","materialRef4","materialVerify4","materialNotes4","metricRef1","metricVerify1","metricNotes1","metricRef2","metricVerify2","metricNotes2","metricRef3","metricVerify3","metricNotes3","tntRecord","tntSource","tntVerifier","newRecord","newSource","newVerifier","actualTntRecord","actualTntSource","actualTntVerifier","distanceRecord","distanceSource","distanceVerifier","pressureRecord","pressureSource","pressureVerifier"];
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
function doGet(e){let result;try{if((e.parameter.action||"list")!=="list")throw Error("Unsupported action");result={ok:true,records:listRecords_()}}catch(err){result={ok:false,error:String(err.message||err)}}const cb=String(e.parameter.callback||"");if(cb&&/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(cb))return ContentService.createTextOutput(cb+"("+JSON.stringify(result)+");").setMimeType(ContentService.MimeType.JAVASCRIPT);return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON)}
function doPost(e){try{const p=JSON.parse((e.parameter&&e.parameter.payload)||"{}");if(p.action!=="save"||!p.record)throw Error("Invalid save request");saveRecord_(p.record);return HtmlService.createHtmlOutput('<script>parent.postMessage({type:"BREACH_REPORT_SAVE",ok:true},"*");</script>')}catch(err){const msg=JSON.stringify(String(err.message||err));return HtmlService.createHtmlOutput('<script>parent.postMessage({type:"BREACH_REPORT_SAVE",ok:false,error:'+msg+'},"*");</script>')}}
function listRecords_(){const sh=SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);if(!sh||sh.getLastRow()<2)return[];return sh.getRange(2,1,sh.getLastRow()-1,HEADERS.length).getValues().map(row=>{const o={};HEADERS.forEach((k,i)=>o[k]=row[i] instanceof Date?Utilities.formatDate(row[i],Session.getScriptTimeZone(),"yyyy-MM-dd"):row[i]);o.photos=o.photos===true||o.photos==="TRUE";o.video=o.video===true||o.video==="TRUE";return o}).filter(o=>o.recordId)}
function saveRecord_(record){const sh=SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);if(!sh)throw Error("Run setup() first");const id=String(record.recordId||Utilities.getUuid());const row=HEADERS.map(k=>record[k]??"");row[0]=id;row[HEADERS.indexOf("updatedAt")]=new Date();const ids=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,1).getValues().flat().map(String):[];const i=ids.indexOf(id);if(i>=0)sh.getRange(i+2,1,1,HEADERS.length).setValues([row]);else sh.appendRow(row)}
