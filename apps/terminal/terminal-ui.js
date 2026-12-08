import{BrowserTerminalRuntime}from'./src/browser-runtime.js?v=receiving-flow-3';
import{bindScannerInputs}from'./scanner-capture.js';
import{pickerOptionsHtml,roleOptionsHtml,taskOptionsHtml,basketListHtml}from'./src/view-html.js';
import{getTerminalShell}from'./src/terminal-shell.js';
import{createNavigationHistory}from'./src/ui-core-nav.js';
import{resolveApiBase,withSubmitLock}from'./src/ui-core-http.js';
import{dtTehran,decodeJwtClaims,ROLE_LABELS_FA,roleLabel,faKg,esc}from'./src/ui-core-format.js';
import{activeScales,resolveSelectedScale,scaleSelectOptionsHtml}from'./src/ui-core-scale.js';
import{openConfirmDialog,openPromptDialog,openFormDialog}from'./src/ui-core-dialog.js';
import{enhanceAllEntitySelects,filterItemsByProduct}from'./src/ui-core-select.js';
import{renderExpectedGradeRowsHtml,readExpectedGradeRows,sumExpectedWeightKg,bindDynamicRows}from'./src/ui-core-rows.js';
import{EXCEPTIONAL_ROUTE_STATUSES,EXCEPTIONAL_DESTINATIONS,exceptionalPolicyFromConfigs,roleCanExceptionalOverride,buildExceptionalOverridePayload,buildPostConfirmBasketEditPayload}from'./src/ui-core-operations.js';
import{terminalDeviceStatusBar}from'./src/ui-core-widgets.js';
import{validatePasswordChangeInput,validateBadgeLoginInput,performLogout,translateOperationalError,findPriorityTaskForScan,preserveScanBasketState}from'./src/ui-core-workflows.js';

const API=resolveApiBase(),$=s=>document.querySelector(s),runtime=new BrowserTerminalRuntime({baseUrl:API});
let weight=12.5,selectedRole=null,delivery=null,baskets=[],catalog={supplierCode:[],product:[],grade:[],size:[]};
const roleNames=ROLE_LABELS_FA;
const navHistory=createNavigationHistory({initialKey:'roleScreen'});
const status=t=>$('#status').textContent=t;
const step=name=>document.querySelectorAll('.workflow-steps span').forEach(x=>{const order=['role','delivery','weigh','complete'];x.classList.toggle('active',x.dataset.step===name);x.classList.toggle('done',order.indexOf(x.dataset.step)<order.indexOf(name))});
function syncScanBackButton(){
  const field=$('#receive [name="containerCode"]'),btn=$('#scanBackBtn');
  if(!field||!btn)return;
  const preserved=preserveScanBasketState({containerCode:field.value,scanVerified:field.dataset.scanVerified==='true',lastScanCode:field.dataset.lastScanCode||''});
  const canRestore=Boolean(preserved.lastScanCode&&(!field.value||field.dataset.scanVerified!=='true'));
  btn.classList.toggle('hidden',!canRestore);
  if(canRestore)btn.textContent=`بازگشت کد سبد قبلی (${preserved.lastScanCode})`;
}
const restore=draft=>{
  if(draft?.values)for(const[name,value]of Object.entries(draft.values)){const field=$(`#receive [name="${name}"]`);if(field)field.value=value}
  const containerField=$('#receive [name="containerCode"]');
  if(containerField){
    const preserved=preserveScanBasketState({containerCode:draft?.values?.containerCode||'',scanVerified:draft?.scanVerified===true,lastScanCode:draft?.lastScanCode||''});
    if(preserved.activeCode&&preserved.scanVerified)containerField.dataset.scanVerified='true';
    if(preserved.lastScanCode)containerField.dataset.lastScanCode=preserved.lastScanCode;
  }
  syncScanBackButton();
};
const scanner=bindScannerInputs(document);

function syncAuthButtons(){
  const loggedIn=Boolean(runtime.token);
  $('#login')?.classList.toggle('hidden',loggedIn);
  $('#changePassword')?.classList.toggle('hidden',!loggedIn);
  $('#logout')?.classList.toggle('hidden',!loggedIn);
}

function updateHardwareStatusBar(devices=[]){
  const bar=terminalDeviceStatusBar(devices,{scaleConnected:Boolean(globalThis.storemeshScaleController)});
  const shortNames={scale:'ترازو',scanner:'اسکنر',printer:'چاپگر'};
  for(const item of bar){
    const pill=$(`[data-device-status="${item.key}"]`);
    if(!pill)continue;
    pill.textContent=`${item.ok?'●':'○'} ${shortNames[item.key]||item.label}`;
    pill.title=item.label;
    pill.style.color=item.ok?'#77dda9':'#fca5a5';
  }
}

function syncDeliveryControls(){
  const hasOpen=Boolean(delivery);
  const emptyOpen=hasOpen&&baskets.length===0;
  const hint=$('#openDeliveryHint');
  if(hint){
    hint.textContent=hasOpen?`تحویل باز فعلی: ${delivery.code} (${faKg(baskets.length)} سبد ثبت‌شده)`:'';
    hint.classList.toggle('hidden',!hasOpen);
  }
  $('#resumeDelivery')?.classList.toggle('hidden',!hasOpen);
  $('#cancelOpenDelivery')?.classList.toggle('hidden',!emptyOpen);
}

function updateExpectedTotal(){
  const badge=$('#expectedTotalBadge');
  if(!badge)return;
  const total=sumExpectedWeightKg(readExpectedGradeRows($('#expectedGradeRows')));
  badge.textContent=`مجموع وزن مورد انتظار: ${faKg(total)} kg`;
}

function renderExpectedGradeRows(rows=[{grade:'',weightKg:''}]){
  const host=$('#expectedGradeRows');
  if(!host)return;
  host.innerHTML=renderExpectedGradeRowsHtml(catalog.grade||[],rows,{esc});
  bindDynamicRows({host,rowSelector:'.expected-grade-row',removeSelector:'.remove-expected-row',onChange:updateExpectedTotal});
  enhanceAllEntitySelects(host,{threshold:25});
}

function readExpectedGradeWeights(){
  return readExpectedGradeRows($('#expectedGradeRows'));
}

async function loadScaleOptions(){
  const select=$('#scaleSelect');
  const devices=await runtime.devices().catch(()=>[]);
  updateHardwareStatusBar(devices);
  if(!select)return;
  const selected=resolveSelectedScale(devices,{preferredId:localStorage.scaleId||runtime.scaleId,station:'RECEIVING'});
  if(selected){await runtime.setScaleId(selected.code);select.innerHTML=scaleSelectOptionsHtml(devices,{station:'RECEIVING',preferredId:selected.code,useCodeAsValue:true})}
  else{select.innerHTML=`<option value="${esc(runtime.scaleId)}">${esc(runtime.scaleId)}</option>`}
  select.onchange=async e=>{await runtime.setScaleId(e.target.value);status(`باسکول فعال تغییر یافت: ${e.target.value}`)};
}

function enterEditBasketMode(batchId){
  const item=baskets.find(x=>x.id===batchId);
  if(!item)return;
  $('#editingBatchId').value=item.id;
  $('#basketFormMode').textContent='حالت ویرایش سبد ثبت‌شده';
  $('#basketFormTitle').textContent=`ویرایش ${item.rootBatchCode||item.code}`;
  $('#receiveSubmitBtn').textContent='ذخیره ویرایش سبد ✓';
  $('#cancelBasketEdit')?.classList.remove('hidden');
  for(const name of['product','grade','size']){
    const input=$(`#receive [name="${name}"]`),btn=$(`#receive [data-picker="${name}"]`),found=(catalog[name]||[]).find(x=>x.code===item[name]);
    if(input)input.value=item[name]||'';
    if(btn)btn.textContent=found?.name||item[name]||name;
  }
  $('#receive [name="containerCode"]').required=false;
  status(`در حال ویرایش ${item.code} — در صورت نیاز سبد جدید یا وزن باسکول را ثبت کنید`);
}

function exitEditBasketMode(){
  $('#editingBatchId').value='';
  $('#basketFormMode').textContent='توزین تکرارشونده · اسکن سبد روی باسکول الزامی است';
  $('#basketFormTitle').textContent='ثبت سبد بعدی';
  $('#receiveSubmitBtn').textContent='ثبت سبد و ادامه ←';
  $('#cancelBasketEdit')?.classList.add('hidden');
  $('#receive [name="containerCode"]').required=true;
}

function renderBasketList(){
  $('#basketCount').textContent=faKg(baskets.length);
  $('#basketList').innerHTML=basketListHtml(baskets);
  $('#basketList').querySelectorAll('[data-edit-basket]').forEach(b=>b.onclick=()=>enterEditBasketMode(b.dataset.editBasket));
  $('#basketList').querySelectorAll('[data-delete-basket]').forEach(b=>b.onclick=async()=>{
    try{
      const reasonInput=await openPromptDialog({title:'حذف / لغو سبد دریافتی',label:'دلیل حذف/لغو این سبد را ثبت کنید',placeholder:'ثبت توسط اپراتور ترمینال'});
      if(reasonInput===null)return;
      const reason=reasonInput||'حذف توسط اپراتور ترمینال';
      await runtime.cancelReceivingBasket(b.dataset.deleteBasket,reason.trim());
      baskets=baskets.filter(x=>x.id!==b.dataset.deleteBasket);
      if($('#editingBatchId').value===b.dataset.deleteBasket)exitEditBasketMode();
      renderBasketList();
      status('سبد حذف و ظرف آزاد شد');
    }catch(err){status('خطا: '+err.message)}
  });
}

async function renderCompletedBaskets(deliveryId){
  const listEl=$('#completedBasketsList'),boxEl=$('#completedFulfillmentBox');
  if(!listEl)return;
  const configs=await runtime.configurations().catch(()=>[]);
  const recCfg=configs.find(x=>x.scope==='RECEIVING'&&x.status==='ACTIVE')?.values||{};
  const excPol=exceptionalPolicyFromConfigs(configs);
  const allowedRoles=Array.isArray(recCfg.postConfirmEditAllowedRoles)&&recCfg.postConfirmEditAllowedRoles.length?recCfg.postConfirmEditAllowedRoles:['RECEIVING_OPERATOR','STORAGE_OPERATOR','SUPERVISOR','MANAGER','ADMIN'];
  const requireReason=recCfg.requirePostConfirmEditReason===true;
  const myRoles=[...new Set([...(runtime.roles()||[]),selectedRole].filter(Boolean))];
  const canEdit=myRoles.includes('ADMIN')||myRoles.some(r=>allowedRoles.includes(r));
  const canExceptional=roleCanExceptionalOverride(excPol,myRoles);
  listEl.innerHTML=baskets.map((b,i)=>`<div class="basket-row"><div><b>#${i+1} ${esc(b.rootBatchCode||b.code)}</b><small>${esc(b.code)} · گرید ${esc(b.grade)} / ${esc(b.size)} · ${faKg(b.weightKg)} kg</small></div><div class="actions">${canEdit?`<button type="button" class="ghost" data-post-edit-basket="${esc(b.id)}">ویرایش پس از تأیید</button>`:''}${canExceptional?`<button type="button" class="secondary" data-terminal-exceptional-override="${esc(b.id)}">تغییر دستی (مبدا/مسیر/مقصد)</button>`:''}</div></div>`).join('');
  if(boxEl&&deliveryId){
    const scorecard=await runtime.deliveryFulfillment(deliveryId).catch(()=>null);
    if(scorecard){
      boxEl.className='fulfillment-card';
      boxEl.innerHTML=`<b>تطابق تأمین‌کننده (${esc(scorecard.supplierName)}):</b> <small>وزن واقعی دریافتی: ${faKg(scorecard.receivedTotalKg)} kg ${scorecard.expectedTotalKg!=null?`از ${faKg(scorecard.expectedTotalKg)} kg (${scorecard.receivingFulfillmentPercent??'—'}%)`:''}</small>`;
    }else{boxEl.className='hidden';boxEl.innerHTML=''}
  }
  listEl.querySelectorAll('[data-post-edit-basket]').forEach(btn=>btn.onclick=async()=>{
    const item=baskets.find(x=>x.id===btn.dataset.postEditBasket);
    if(!item)return;
    const grades=(catalog.grade||[]).map(g=>({value:g.code,label:`${g.name} (${g.code})`}));
    const v=await openFormDialog({
      title:`ویرایش سبد تأییدشده ${item.code}`,
      fields:[
        grades.length?{name:'grade',label:'گرید جدید',type:'select',value:item.grade,options:grades,required:true}:{name:'grade',label:'گرید جدید',value:item.grade,required:true},
        {name:'weightKg',label:'وزن جدید (kg)',type:'number',min:0.001,step:'0.001',value:item.weightKg,required:true},
        {name:'reason',label:`دلیل اصلاح (${requireReason?'الزامی طبق تنظیم مدیر':'اختیاری'})`,required:requireReason},
      ],
    });
    if(!v)return;
    try{
      const body=buildPostConfirmBasketEditPayload({item,grade:v.grade,weightKg:v.weightKg,reason:v.reason,scaleId:$('#scaleSelect')?.value||runtime.scaleId});
      const updated=await runtime.editConfirmedReceivingBasket(item.id,body);
      baskets=baskets.map(x=>x.id===item.id?updated:x);
      await renderCompletedBaskets(deliveryId);
      status(`سبد ${updated.code} پس از تأیید اصلاح شد`);
    }catch(err){status('خطا: '+err.message)}
  });
  listEl.querySelectorAll('[data-terminal-exceptional-override]').forEach(btn=>btn.onclick=async()=>{
    const item=baskets.find(x=>x.id===btn.dataset.terminalExceptionalOverride);
    if(!item)return;
    const suppliers=(catalog.supplierCode||[]);
    const zones=await runtime.masterData('zones').catch(()=>[]);
    const v=await openFormDialog({
      title:`تغییر دستی استثنایی — ${item.code}`,
      fields:[
        {name:'supplier',label:'تغییر تأمین‌کننده / مبدا (اختیاری)',type:'select',value:'',options:[{value:'',label:'بدون تغییر'},...suppliers.map(s=>({value:s.code,label:`${s.name} (${s.code})`}))]},
        {name:'rootBatchCode',label:'اصلاح کد ریشه بچ (اختیاری)',value:''},
        {name:'targetStatus',label:'پرش مرحله / مسیر فرآیند (اختیاری)',type:'select',value:'',options:[{value:'',label:'بدون تغییر'},...EXCEPTIONAL_ROUTE_STATUSES]},
        {name:'targetZone',label:'زون مقصد مسیر (اختیاری)',type:'select',value:'',options:[{value:'',label:'خودکار بر اساس مرحله / بدون تغییر'},...zones.map(z=>({value:z.code,label:`${z.name} (${z.code})`}))]},
        {name:'destination',label:'تغییر مقصد نهایی (اختیاری)',type:'select',value:'',options:[{value:'',label:'بدون تغییر'},...EXCEPTIONAL_DESTINATIONS]},
        {name:'reason',label:`دلیل تغییر (${excPol.requireReason?'الزامی':'اختیاری'})`,required:excPol.requireReason},
      ],
      validate:vals=>(!vals.supplier&&!vals.rootBatchCode&&!vals.targetStatus&&!vals.targetZone&&!vals.destination)?'حداقل یکی از موارد مبدا، مسیر یا مقصد را مشخص کنید':null,
    });
    if(!v)return;
    try{
      const body=buildExceptionalOverridePayload(v);
      const res=await runtime.exceptionalOverrideBatch(item.id,body);
      if(res?.batch)baskets=baskets.map(x=>x.id===item.id?res.batch:x);
      await renderCompletedBaskets(deliveryId);
      status(res?.mode==='PENDING_APPROVAL'?'درخواست تغییر استثنایی برای تأیید ارسال شد':`تغییر استثنایی روی ${item.code} اعمال شد`);
    }catch(err){status('خطا: '+err.message)}
  });
}

function show(id,{recordHistory=true}={}){
  shell.closeModules();
  for(const x of['roleScreen','deliveryScreen','weighScreen','completeScreen'])$('#'+x).classList.toggle('hidden',x!==id);
  const stepMap={roleScreen:'role',deliveryScreen:'delivery',weighScreen:'weigh',completeScreen:'complete'};
  if(stepMap[id])step(stepMap[id]);
  if(recordHistory)navHistory.push(id);
  if(id==='deliveryScreen')syncDeliveryControls();
  shell.syncBackButton({visible:id!=='roleScreen',disabled:false});
}

function handleBack(){
  const activeModule=document.querySelector('[data-module-screen]');
  if(activeModule){
    shell.closeModules();
    const target=navHistory.current()||'roleScreen';
    show(target,{recordHistory:false});
    status('بازگشت به صفحه عملیات');
    return;
  }
  const prev=navHistory.back();
  if(prev==='roleScreen'){
    chooseRole({recordHistory:false});
    return;
  }
  const containerField=$('#receive [name="containerCode"]');
  const preserved=preserveScanBasketState({containerCode:containerField?.value||'',scanVerified:containerField?scanner.isVerified(containerField):false,lastScanCode:containerField?.dataset?.lastScanCode||''});
  show(prev,{recordHistory:false});
  if(prev==='deliveryScreen'&&delivery){
    status(preserved.basketCode?`بازگشت به تحویل باز ${delivery.code} — کد سبد ${preserved.basketCode} حفظ شد`:`بازگشت به تحویل باز ${delivery.code} (اطلاعات حفظ شد)`);
  }else if(prev==='weighScreen'){
    if(containerField&&preserved.basketCode&&!containerField.value&&preserved.scanVerified){containerField.value=preserved.basketCode;containerField.dataset.scanVerified='true';containerField.dataset.lastScanCode=preserved.basketCode}
    syncScanBackButton();
    status(preserved.basketCode?`بازگشت به توزین سبدها با حفظ کد سبد ${preserved.basketCode}`:'بازگشت به توزین سبدها');
  }
}

const shell=getTerminalShell({doc:document,onBack:handleBack});

async function loadCatalog(){const[suppliers,products,grades,sizes]=await Promise.all(['suppliers','products','grades','sizes'].map(x=>runtime.masterData(x)));catalog={supplierCode:suppliers,product:products,grade:grades,size:sizes};renderExpectedGradeRows();await loadScaleOptions();enhanceAllEntitySelects(document,{threshold:25})}
function openPicker(name){const field=document.querySelector(`[name="${name}"]`),selectedProduct=$('#receive [name="product"]')?.value||'',items=['grade','size'].includes(name)?filterItemsByProduct(catalog[name]??[],selectedProduct):catalog[name]??[];$('#pickerTitle').textContent={supplierCode:'تأمین‌کننده',product:'محصول',grade:'گرید',size:'اندازه'}[name]??'انتخاب';$('#pickerOptions').innerHTML=pickerOptionsHtml(items);$('#pickerOptions').querySelectorAll('button').forEach(b=>b.onclick=()=>{field.value=b.dataset.value;document.querySelector(`[data-picker="${name}"]`).textContent=b.textContent;if(name==='product'){for(const dim of['grade','size']){const cur=$(`#receive [name="${dim}"]`);if(cur?.value&&!filterItemsByProduct(catalog[dim]??[],b.dataset.value).some(x=>x.code===cur.value)){cur.value='';const btn=$(`#receive [data-picker="${dim}"]`);if(btn)btn.textContent=dim==='grade'?'گرید':'اندازه'}}}$('#picker').close()});$('#picker').showModal()}
document.querySelectorAll('.picker-trigger').forEach(b=>b.onclick=()=>openPicker(b.dataset.picker));$('#closePicker').onclick=()=>$('#picker').close();
$('#addExpectedGradeRow')?.addEventListener('click',()=>{const rows=readExpectedGradeWeights();renderExpectedGradeRows([...rows,{grade:'',weightKg:''}])});
$('#cancelBasketEdit')?.addEventListener('click',()=>{exitEditBasketMode();syncScanBackButton();status('ویرایش سبد لغو شد')});
$('#scanBackBtn')?.addEventListener('click',()=>{
  const field=$('#receive [name="containerCode"]');
  if(!field)return;
  const res=scanner.restoreLastScan(field);
  syncScanBackButton();
  if(res.restored)status(`کد سبد قبلی (${res.code}) در اسکن بازیابی شد`);
});
$('#receive [name="containerCode"]')?.addEventListener('focus',()=>setTimeout(syncScanBackButton,0));
$('#receive [name="containerCode"]')?.addEventListener('pointerdown',()=>setTimeout(syncScanBackButton,0));
$('#receive [name="containerCode"]')?.addEventListener('change',syncScanBackButton);

async function ensureRegisteredDeviceInteractive(err){
  if(!/DEVICE_NOT_ACTIVE|DEVICE_ID_REQUIRED|registered and active/i.test(String(err?.message||err||'')))return false;
  const devices=await runtime.devices().catch(()=>[]);
  const activeTerminals=devices.filter(x=>x.type==='TERMINAL'&&x.status==='ACTIVE');
  const fields=[activeTerminals.length
    ?{name:'deviceCode',label:'شناسه دستگاه ثبت‌شده در سرور را انتخاب کنید',type:'select',value:activeTerminals[0].code,options:activeTerminals.map(d=>({value:d.code,label:`${d.code}${d.assignedStation?` (${d.assignedStation})`:''}`})),required:true}
    :{name:'deviceCode',label:'شناسه دستگاه ثبت‌شده (در پنل وب تعریف شده باشد)',placeholder:'مثلاً TEST-TERMINAL-01',required:true}];
  const v=await openFormDialog({title:'تنظیم دستگاه ترمینال فعال',message:'شناسه دستگاه فعلی در سرور ثبت نشده است. یک دستگاه فعال را انتخاب کنید:',submitLabel:'ثبت دستگاه و ادامه',fields});
  if(!v?.deviceCode?.trim())return false;
  runtime.deviceId=v.deviceCode.trim();
  if(runtime.localStore)runtime.localStore.deviceId=runtime.deviceId;
  runtime.sessionId='';
  return true;
}

async function activateRoleSession(roleCode){
  selectedRole=roleCode;
  if(!['RECEIVING_OPERATOR','SUPERVISOR','ADMIN','MANAGER'].includes(selectedRole)){status(`گردش ${roleLabel(selectedRole)} هنوز روی این دستگاه فعال نیست`);return false}
  try{
    await runtime.session(restore,selectedRole);
  }catch(err){
    const recovered=await ensureRegisteredDeviceInteractive(err);
    if(!recovered)throw err;
    await runtime.session(restore,selectedRole);
  }
  await loadCatalog();
  show('deliveryScreen');
  $('#stationLabel').textContent=`نقش: ${roleLabel(selectedRole)}`;
  status('تأمین‌کننده تحویل را انتخاب کنید');
  return true;
}

async function handlePriorityScanStart(){
  const input=$('#priorityScanCode');
  if(!input)return;
  try{
    if(!scanner.isVerified(input)||!input.value.trim())throw Error('برای شروع کار اولویت‌دار، اسکن سخت‌افزاری کد سبد یا بچ الزامی است');
    const [tasks,recommended,containers,inventory]=await Promise.all([
      runtime.myTasks(selectedRole).catch(()=>[]),
      runtime.recommendedTask(selectedRole).catch(()=>null),
      runtime.containers().catch(()=>[]),
      runtime.inventory().catch(()=>[]),
    ]);
    const match=findPriorityTaskForScan({scanCode:input.value,tasks,containers,batches:inventory,recommendedTask:recommended});
    if(!match)throw Error(`کار اولویت‌دار فعالی برای کد ${input.value.trim()} پیدا نشد`);
    if(match.task.status==='OPEN'){
      await runtime.claimTask(match.task.id,match.task.requiredRole||selectedRole);
    }
    const targetRole=match.task.requiredRole||selectedRole||(runtime.roles()||[])[0];
    if(match.container?.code){
      const field=$('#receive [name="containerCode"]');
      if(field){field.value=match.container.code;field.dataset.scanVerified='true';field.dataset.lastScanCode=match.container.code;syncScanBackButton()}
    }
    if(targetRole&&['RECEIVING_OPERATOR','SUPERVISOR','ADMIN','MANAGER'].includes(targetRole)){
      await activateRoleSession(targetRole);
      status(`کار اولویت‌دار (${match.priorityTier}) «${match.task.title}» با اسکن ${input.value.trim()} شروع شد`);
    }else{
      status(`وظیفه اولویت‌دار «${match.task.title}» تخصیص یافت (${match.task.zone})`);
      chooseRole({recordHistory:false});
    }
  }catch(err){status('خطا: '+translateOperationalError(err))}
}

async function chooseRole({recordHistory=true}={}){
  syncAuthButtons();
  status('نقش عملیاتی خود را انتخاب کنید');
  const roles=runtime.roles().filter(x=>roleNames[x]||x==='ADMIN'||x==='MANAGER'),taskActions={IN_PROGRESS:[['complete','تکمیل'],['pause','توقف'],['fail','شکست']],PAUSED:[['resume','ادامه']],FAILED:[['reopen','بازگشایی']]};
  show('roleScreen',{recordHistory});
  navHistory.reset('roleScreen');
  $('#roleOptions').innerHTML=roleOptionsHtml(roles,roleNames);
  const [tasks,recommended]=await Promise.all([
    runtime.myTasks(selectedRole).catch(()=>[]),
    runtime.recommendedTask(selectedRole).catch(()=>null),
  ]);
  const badge=$('#recommendedTaskBadge');
  if(badge){
    badge.classList.toggle('hidden',!recommended);
    if(recommended)badge.textContent=`پیشنهاد اولویت‌دار: ${recommended.title} (اولویت ${recommended.priority})`;
  }
  $('#taskOptions').innerHTML=taskOptionsHtml(tasks,taskActions);
  $('#startPriorityScan')?.addEventListener('click',handlePriorityScanStart);
  if($('#startPriorityScan'))$('#startPriorityScan').onclick=handlePriorityScanStart;
  if($('#priorityScanCode'))$('#priorityScanCode').onchange=handlePriorityScanStart;
  $('#taskOptions').querySelectorAll('[data-task]').forEach(b=>b.onclick=async()=>{try{await runtime.claimTask(b.dataset.task,selectedRole);status('وظیفه به شما تخصیص یافت');chooseRole()}catch(err){status('خطا: '+translateOperationalError(err))}});
  $('#taskOptions').querySelectorAll('[data-task-action]').forEach(b=>b.onclick=async()=>{try{const reason=['fail','pause'].includes(b.dataset.taskAction)?((await openPromptDialog({title:'ثبت علت تغییر وضعیت وظیفه',label:'علت'}))||'ثبت توسط اپراتور'):undefined;await runtime.transitionTask(b.dataset.taskId,b.dataset.taskAction,reason);status('وضعیت وظیفه ثبت شد');chooseRole()}catch(err){status('خطا: '+translateOperationalError(err))}});
  $('#roleOptions').querySelectorAll('button').forEach(b=>b.onclick=async()=>{try{await activateRoleSession(b.dataset.role)}catch(err){status('خطا: '+translateOperationalError(err))}});
}

$('#login').onclick=()=>$('#auth').showModal();
$('#changePassword')?.addEventListener('click',async()=>{
  const v=await openFormDialog({
    title:'تغییر رمز عبور اپراتور',
    submitLabel:'ذخیره رمز جدید',
    fields:[
      {name:'currentPassword',label:'رمز عبور فعلی',type:'password',required:true},
      {name:'newPassword',label:'رمز عبور جدید (حداقل ۸ کاراکتر)',type:'password',required:true},
      {name:'confirmPassword',label:'تکرار رمز عبور جدید',type:'password',required:true},
    ],
    validate:vals=>{try{validatePasswordChangeInput(vals);return null}catch(err){return err.message}},
  });
  if(!v)return;
  try{
    const body=validatePasswordChangeInput(v);
    await runtime.request('/api/auth/password/change',{method:'POST',key:runtime.key(),body});
    status('رمز عبور با موفقیت تغییر یافت');
  }catch(err){status('خطا: '+translateOperationalError(err))}
});
$('#logout')?.addEventListener('click',()=>performLogout({
  token:runtime.token,
  jti:decodeJwtClaims(runtime.token).jti,
  request:(path,opts)=>runtime.request(path,opts),
  onDone:()=>{
    sessionStorage.clear();
    runtime.token='';runtime.sessionId='';
    selectedRole=null;delivery=null;baskets=[];exitEditBasketMode();
    navHistory.reset('roleScreen');
    shell.closeModules();
    syncAuthButtons();
  status('نقش عملیاتی خود را انتخاب کنید');
    $('#operator').textContent='اپراتور: وارد نشده';
    $('#stationLabel').textContent='ترمینال عملیاتی';
    for(const x of['roleScreen','deliveryScreen','weighScreen','completeScreen'])$('#'+x).classList.add('hidden');
    shell.syncBackButton({visible:false});
    status('خروج اپراتور انجام شد');
    $('#auth').showModal();
  },
}));

document.querySelectorAll('[data-auth]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-auth]').forEach(x=>x.classList.toggle('active',x===b));$('#authForm').classList.toggle('hidden',b.dataset.auth!=='password');$('#badgeForm').classList.toggle('hidden',b.dataset.auth!=='badge')});
$('#authForm').onsubmit=async e=>{e.preventDefault();try{const v=Object.fromEntries(new FormData(e.target));await runtime.login(v.username,v.password);$('#operator').textContent='اپراتور: '+v.username;$('#auth').close();chooseRole()}catch(x){$('#authError').textContent=x.message}};
$('#badgeForm').onsubmit=async e=>{e.preventDefault();try{const field=e.target.elements.badgeCode,pin=e.target.elements.pin.value;validateBadgeLoginInput({badgeCode:field.value,pin,badgeVerified:scanner.isVerified(field)});await runtime.loginBadge(field.value,pin);$('#operator').textContent='اپراتور: '+runtime.claims().username;$('#auth').close();chooseRole()}catch(x){$('#badgeError').textContent=translateOperationalError(x)}};

$('#startDelivery').onclick=e=>withSubmitLock(e.currentTarget,async()=>{try{const supplierCode=$('#supplierCode').value;if(!supplierCode)throw Error('تأمین‌کننده را انتخاب کنید');const expectedGradeWeights=readExpectedGradeWeights();delivery=await runtime.startDelivery(supplierCode,expectedGradeWeights);baskets=[];exitEditBasketMode();$('#deliveryCode').textContent=delivery.code;renderBasketList();show('weighScreen');status('باسکول فعال و آماده اسکن سبد اول')}catch(x){status('خطا: '+x.message)}});
$('#resumeDelivery')?.addEventListener('click',()=>{if(!delivery)return;show('weighScreen');status(`ادامه تحویل باز ${delivery.code}`)});
$('#cancelOpenDelivery')?.addEventListener('click',async()=>{try{if(!delivery||baskets.length>0)return;const sessionId=await runtime.session(restore,selectedRole);await runtime.request(`/api/deliveries/${delivery.id}/cancel`,{method:'POST',key:runtime.key(),body:{sessionId,reason:'لغو توسط اپراتور برای اصلاح تأمین‌کننده'}});delivery=null;baskets=[];syncDeliveryControls();status('تحویل خالی لغو شد؛ تأمین‌کننده صحیح را انتخاب کنید')}catch(x){status('خطا: '+x.message)}});

const scaleController=globalThis.storemeshScaleController,updateScale=reading=>{weight=Number(reading.weightKg);$('#weight').textContent=weight.toFixed(3)};for(const id of['zero','tare'])$('#'+id).disabled=!scaleController?.[id];$('#zero').onclick=async()=>{try{await scaleController.zero();updateScale(await scaleController.readStable());status('فرمان ZERO توسط ترازوی فیزیکی تأیید شد')}catch(x){status('خطای ZERO: '+x.message)}};$('#tare').onclick=async()=>{try{await scaleController.tare();updateScale(await scaleController.readStable());status('فرمان TARE توسط ترازوی فیزیکی تأیید شد')}catch(x){status('خطای TARE: '+x.message)}};
let draftTimer;const saveDraft=()=>{clearTimeout(draftTimer);draftTimer=setTimeout(async()=>{if(!runtime.token)return;const cf=$('#receive [name="containerCode"]');const draft={step:'DELIVERY_BASKET',deliveryId:delivery?.id,editingBatchId:$('#editingBatchId')?.value||'',scanVerified:cf?scanner.isVerified(cf):false,lastScanCode:cf?.dataset?.lastScanCode||'',values:Object.fromEntries(new FormData($('#receive'))),weightKg:weight};try{const id=await runtime.session(restore,selectedRole);await runtime.request(`/api/sessions/${id}/draft`,{method:'POST',body:{draft}});status('پیش‌نویس ذخیره شد')}catch{status('ذخیره پیش‌نویس ناموفق')}},300)};$('#receive').oninput=saveDraft;$('#receive').addEventListener('change',saveDraft);
$('#receive').onsubmit=e=>{e.preventDefault();const form=e.currentTarget;return withSubmitLock(form,async()=>{try{if(!delivery)throw Error('ابتدا تحویل را شروع کنید');const v=Object.fromEntries(new FormData(form)),field=form.elements.containerCode,editingId=v.editingBatchId;if(editingId){for(const name of['product','grade','size'])if(!v[name])throw Error(`${name} را انتخاب کنید`);const hasNewScan=Boolean(field.value?.trim());if(hasNewScan&&!scanner.isVerified(field))throw Error('اسکن سخت‌افزاری ظرف الزامی است');const updated=await runtime.updateReceivingBasket(editingId,{product:v.product,grade:v.grade,size:v.size,containerCode:hasNewScan?field.value:'',scanVerified:hasNewScan,weightKg:weight,reweigh:hasNewScan});baskets=baskets.map(x=>x.id===editingId?updated:x);exitEditBasketMode();renderBasketList();form.elements.containerCode.value='';form.elements.containerCode.dataset.scanVerified='false';status(`سبد ${updated.code} ویرایش شد`);return}if(!scanner.isVerified(field))throw Error('اسکن سخت‌افزاری ظرف الزامی است');for(const name of['product','grade','size'])if(!v[name])throw Error(`${name} را انتخاب کنید`);const batch=await runtime.receive({...v,supplier:delivery.supplierCode,deliveryId:delivery.id,scanVerified:true,weightKg:weight,scaleId:$('#scaleSelect')?.value||runtime.scaleId});baskets.push(batch);renderBasketList();form.elements.containerCode.value='';form.elements.containerCode.dataset.scanVerified='false';status(batch.printRequired?'سبد ثبت شد؛ برچسب در صف چاپ است':'سبد ثبت شد؛ برچسب دائمی ظرف موجود است')}catch(x){status('خطا: '+x.message)}})};
$('#finishDelivery').onclick=e=>withSubmitLock(e.currentTarget,async()=>{try{const result=await runtime.completeDelivery(delivery.id);baskets=result.baskets||baskets;show('completeScreen');$('#completionSummary').textContent=`${result.delivery.code} (${result.delivery.rootBatchCode||''}) با ${result.baskets.length} سبد مستقل و مجموع وزن ${faKg(result.delivery.receivedTotalKg??result.receivingBatch?.weightKg??0)} کیلوگرم تکمیل شد. تسک انتقال به سردخانه ایجاد شد.`;const alertEl=$('#completionShortageAlert');if(alertEl){if(result.criticalShortage){alertEl.textContent=`هشدار کمبود بحرانی (${result.criticalShortage.nonBlocking?'غیرمسدودکننده':'مسدودکننده'}): ${result.criticalShortage.note||''}`;alertEl.className='shortage-alert'}else{alertEl.className='hidden';alertEl.textContent=''}}await renderCompletedBaskets(result.delivery.id);status('تحویل تکمیل و تسک سردخانه ایجاد شد')}catch(x){status('خطا: '+x.message)}});
$('#nextDelivery').onclick=()=>{delivery=null;baskets=[];exitEditBasketMode();show('deliveryScreen');status('تحویل بعدی را شروع کنید')};
setInterval(()=>$('#clock').textContent=dtTehran(new Date()),1000);
syncAuthButtons();
if(runtime.token){$('#operator').textContent='اپراتور: '+(runtime.claims().username||'فعال');chooseRole()}else if(typeof $('#auth')?.showModal==='function'){$('#auth').showModal()}
