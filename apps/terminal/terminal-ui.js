import{BrowserTerminalRuntime}from'./src/browser-runtime.js?v=receiving-flow-3';
import{bindScannerInputs}from'./scanner-capture.js';
import{pickerOptionsHtml,roleOptionsHtml,taskOptionsHtml,basketListHtml}from'./src/view-html.js';
import{getTerminalShell}from'./src/terminal-shell.js';
import{createNavigationHistory}from'./src/ui-core-nav.js';
import{resolveApiBase}from'./src/ui-core-http.js';
import{dtTehran,decodeJwtClaims,ROLE_LABELS_FA,roleLabel,faKg}from'./src/ui-core-format.js';

const API=resolveApiBase(),$=s=>document.querySelector(s),runtime=new BrowserTerminalRuntime({baseUrl:API});
let weight=12.5,selectedRole=null,delivery=null,baskets=[],catalog={supplierCode:[],product:[],grade:[],size:[]};
const roleNames=ROLE_LABELS_FA;
const navHistory=createNavigationHistory({initialKey:'roleScreen'});
const status=t=>$('#status').textContent=t;
const step=name=>document.querySelectorAll('.workflow-steps span').forEach(x=>{const order=['role','delivery','weigh','complete'];x.classList.toggle('active',x.dataset.step===name);x.classList.toggle('done',order.indexOf(x.dataset.step)<order.indexOf(name))});
const restore=draft=>{if(draft?.values)for(const[name,value]of Object.entries(draft.values)){const field=$(`#receive [name="${name}"]`);if(field)field.value=value}};
const scanner=bindScannerInputs(document);

function syncAuthButtons(){
  const loggedIn=Boolean(runtime.token);
  $('#login')?.classList.toggle('hidden',loggedIn);
  $('#logout')?.classList.toggle('hidden',!loggedIn);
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
  show(prev,{recordHistory:false});
  if(prev==='deliveryScreen'&&delivery){
    status(`بازگشت به تحویل باز ${delivery.code} (اطلاعات حفظ شد)`);
  }else if(prev==='weighScreen'){
    status('بازگشت به توزین سبدها');
  }
}

const shell=getTerminalShell({doc:document,onBack:handleBack});

async function loadCatalog(){const[suppliers,products,grades,sizes]=await Promise.all(['suppliers','products','grades','sizes'].map(x=>runtime.masterData(x)));catalog={supplierCode:suppliers,product:products,grade:grades,size:sizes}}
function openPicker(name){const field=document.querySelector(`[name="${name}"]`),items=catalog[name]??[];$('#pickerTitle').textContent={supplierCode:'تأمین‌کننده',product:'محصول',grade:'گرید',size:'اندازه'}[name]??'انتخاب';$('#pickerOptions').innerHTML=pickerOptionsHtml(items);$('#pickerOptions').querySelectorAll('button').forEach(b=>b.onclick=()=>{field.value=b.dataset.value;document.querySelector(`[data-picker="${name}"]`).textContent=b.textContent;$('#picker').close()});$('#picker').showModal()}
document.querySelectorAll('.picker-trigger').forEach(b=>b.onclick=()=>openPicker(b.dataset.picker));$('#closePicker').onclick=()=>$('#picker').close();

async function chooseRole({recordHistory=true}={}){
  syncAuthButtons();
  const roles=runtime.roles().filter(x=>roleNames[x]||x==='ADMIN'||x==='MANAGER'),taskActions={IN_PROGRESS:[['complete','تکمیل'],['pause','توقف'],['fail','شکست']],PAUSED:[['resume','ادامه']],FAILED:[['reopen','بازگشایی']]};
  show('roleScreen',{recordHistory});
  navHistory.reset('roleScreen');
  $('#roleOptions').innerHTML=roleOptionsHtml(roles,roleNames);
  const tasks=await runtime.myTasks().catch(()=>[]);
  $('#taskOptions').innerHTML=taskOptionsHtml(tasks,taskActions);
  $('#taskOptions').querySelectorAll('[data-task]').forEach(b=>b.onclick=async()=>{await runtime.claimTask(b.dataset.task);status('وظیفه به شما تخصیص یافت');chooseRole()});
  $('#taskOptions').querySelectorAll('[data-task-action]').forEach(b=>b.onclick=async()=>{const reason=['fail','pause'].includes(b.dataset.taskAction)?prompt('علت را ثبت کنید')||'ثبت توسط اپراتور':undefined;await runtime.transitionTask(b.dataset.taskId,b.dataset.taskAction,reason);status('وضعیت وظیفه ثبت شد');chooseRole()});
  $('#roleOptions').querySelectorAll('button').forEach(b=>b.onclick=async()=>{
    selectedRole=b.dataset.role;
    if(!['RECEIVING_OPERATOR','ADMIN','MANAGER'].includes(selectedRole)){status(`گردش ${roleLabel(selectedRole)} هنوز روی این دستگاه فعال نیست`);return}
    await runtime.session(restore,selectedRole);
    await loadCatalog();
    show('deliveryScreen');
    $('#stationLabel').textContent=`نقش: ${roleLabel(selectedRole)}`;
    status('تأمین‌کننده تحویل را انتخاب کنید');
  });
}

$('#login').onclick=()=>$('#auth').showModal();
$('#logout')?.addEventListener('click',async()=>{
  const jti=decodeJwtClaims(runtime.token).jti;
  try{if(jti)await runtime.request(`/api/auth/sessions/${jti}/revoke`,{method:'POST'})}catch{}
  sessionStorage.clear();
  runtime.token='';runtime.sessionId='';
  selectedRole=null;delivery=null;baskets=[];
  navHistory.reset('roleScreen');
  shell.closeModules();
  syncAuthButtons();
  $('#operator').textContent='اپراتور: وارد نشده';
  $('#stationLabel').textContent='ترمینال عملیاتی';
  for(const x of['roleScreen','deliveryScreen','weighScreen','completeScreen'])$('#'+x).classList.add('hidden');
  shell.syncBackButton({visible:false});
  status('خروج اپراتور انجام شد');
  $('#auth').showModal();
});

document.querySelectorAll('[data-auth]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-auth]').forEach(x=>x.classList.toggle('active',x===b));$('#authForm').classList.toggle('hidden',b.dataset.auth!=='password');$('#badgeForm').classList.toggle('hidden',b.dataset.auth!=='badge')});
$('#authForm').onsubmit=async e=>{e.preventDefault();try{const v=Object.fromEntries(new FormData(e.target));await runtime.login(v.username,v.password);$('#operator').textContent='اپراتور: '+v.username;$('#auth').close();chooseRole()}catch(x){$('#authError').textContent=x.message}};
$('#badgeForm').onsubmit=async e=>{e.preventDefault();try{const field=e.target.elements.badgeCode,pin=e.target.elements.pin.value;if(!scanner.isVerified(field))throw Error('اسکن سخت‌افزاری کارت الزامی است');if(!/^\d{6}$/.test(pin))throw Error('PIN شش‌رقمی الزامی است');await runtime.loginBadge(field.value,pin);$('#operator').textContent='اپراتور: '+runtime.claims().username;$('#auth').close();chooseRole()}catch(x){$('#badgeError').textContent=x.message}};

$('#startDelivery').onclick=async()=>{try{const supplierCode=$('#supplierCode').value;if(!supplierCode)throw Error('تأمین‌کننده را انتخاب کنید');delivery=await runtime.startDelivery(supplierCode);baskets=[];$('#deliveryCode').textContent=delivery.code;$('#basketCount').textContent='۰';$('#basketList').innerHTML='';show('weighScreen');status('سبد اول را اسکن و توزین کنید')}catch(x){status('خطا: '+x.message)}};
$('#resumeDelivery')?.addEventListener('click',()=>{if(!delivery)return;show('weighScreen');status(`ادامه تحویل باز ${delivery.code}`)});
$('#cancelOpenDelivery')?.addEventListener('click',async()=>{try{if(!delivery||baskets.length>0)return;const sessionId=await runtime.session(restore,selectedRole);await runtime.request(`/api/deliveries/${delivery.id}/cancel`,{method:'POST',key:runtime.key(),body:{sessionId,reason:'لغو توسط اپراتور برای اصلاح تأمین‌کننده'}});delivery=null;baskets=[];syncDeliveryControls();status('تحویل خالی لغو شد؛ تأمین‌کننده صحیح را انتخاب کنید')}catch(x){status('خطا: '+x.message)}});

const scaleController=globalThis.storemeshScaleController,updateScale=reading=>{weight=Number(reading.weightKg);$('#weight').textContent=weight.toFixed(3)};for(const id of['zero','tare'])$('#'+id).disabled=!scaleController?.[id];$('#zero').onclick=async()=>{try{await scaleController.zero();updateScale(await scaleController.readStable());status('فرمان ZERO توسط ترازوی فیزیکی تأیید شد')}catch(x){status('خطای ZERO: '+x.message)}};$('#tare').onclick=async()=>{try{await scaleController.tare();updateScale(await scaleController.readStable());status('فرمان TARE توسط ترازوی فیزیکی تأیید شد')}catch(x){status('خطای TARE: '+x.message)}};
let draftTimer;$('#receive').oninput=e=>{clearTimeout(draftTimer);draftTimer=setTimeout(async()=>{if(!runtime.token)return;const draft={step:'DELIVERY_BASKET',deliveryId:delivery?.id,values:Object.fromEntries(new FormData(e.currentTarget)),weightKg:weight};try{const id=await runtime.session(restore,selectedRole);await runtime.request(`/api/sessions/${id}/draft`,{method:'POST',body:{draft}});status('پیش‌نویس ذخیره شد')}catch{status('ذخیره پیش‌نویس ناموفق') }},500)};
$('#receive').onsubmit=async e=>{e.preventDefault();try{if(!delivery)throw Error('ابتدا تحویل را شروع کنید');const field=e.target.elements.containerCode;if(!scanner.isVerified(field))throw Error('اسکن سخت‌افزاری ظرف الزامی است');const v=Object.fromEntries(new FormData(e.target));for(const name of['product','grade','size'])if(!v[name])throw Error(`${name} را انتخاب کنید`);const batch=await runtime.receive({...v,supplier:delivery.supplierCode,deliveryId:delivery.id,scanVerified:true,weightKg:weight});baskets.push(batch);$('#basketCount').textContent=faKg(baskets.length);$('#basketList').innerHTML=basketListHtml(baskets);e.target.elements.containerCode.value='';e.target.elements.containerCode.dataset.scanVerified='false';status(batch.printRequired?'سبد ثبت شد؛ برچسب در صف چاپ است':'سبد ثبت شد؛ برچسب دائمی ظرف موجود است')}catch(x){status('خطا: '+x.message)}};
$('#finishDelivery').onclick=async()=>{try{const result=await runtime.completeDelivery(delivery.id);show('completeScreen');$('#completionSummary').textContent=`${result.delivery.code} با ${result.baskets.length} سبد و وزن کل ${faKg(result.receivingBatch.weightKg)} کیلوگرم تکمیل شد. تسک انتقال به سردخانه ایجاد شد.`;status('تحویل تکمیل و تسک سردخانه ایجاد شد')}catch(x){status('خطا: '+x.message)}};
$('#nextDelivery').onclick=()=>{delivery=null;baskets=[];show('deliveryScreen');status('تحویل بعدی را شروع کنید')};
setInterval(()=>$('#clock').textContent=dtTehran(new Date()),1000);
syncAuthButtons();
if(runtime.token){$('#operator').textContent='اپراتور: '+(runtime.claims().username||'فعال');chooseRole()}
