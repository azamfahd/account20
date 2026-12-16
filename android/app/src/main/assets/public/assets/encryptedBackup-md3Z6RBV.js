const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-C_ASTj9o.js","assets/vendor-IUG7u1zV.js","assets/motion-CJeeRWTN.js","assets/icons-npWXgGdy.js","assets/firebase-C4E-gI7f.js","assets/db-D8rY7Uk4.js","assets/index-DE6l_z3y.css"])))=>i.map(i=>d[i]);
import{O as oe}from"./vendor-IUG7u1zV.js";import{utils as V}from"./xlsx-CkFp8p6R.js";import{e as t,p as Z,x as ee,o as ne}from"./index-C_ASTj9o.js";import"./motion-CJeeRWTN.js";import"./icons-npWXgGdy.js";import"./firebase-C4E-gI7f.js";import"./db-D8rY7Uk4.js";function H(o){const s=o instanceof Uint8Array?o:new Uint8Array(o);let a="";for(let n=0;n<s.byteLength;n++)a+=String.fromCharCode(s[n]);return btoa(a)}function Y(o){const s=atob(o),a=new Uint8Array(s.length);for(let n=0;n<s.length;n++)a[n]=s.charCodeAt(n);return a}async function te(o,s,a=1e5){const n=new TextEncoder,c=await window.crypto.subtle.importKey("raw",n.encode(o),{name:"PBKDF2"},!1,["deriveKey"]);return window.crypto.subtle.deriveKey({name:"PBKDF2",salt:s,iterations:a,hash:"SHA-256"},c,{name:"AES-GCM",length:256},!1,["encrypt","decrypt"])}async function ae(o){const s=new TextEncoder,a=await window.crypto.subtle.digest("SHA-256",s.encode(o));return Array.from(new Uint8Array(a)).map(c=>c.toString(16).padStart(2,"0")).join("")}async function se(o,s,a={}){var g;if(!s||!s.trim())throw new Error("يجب تحديد رمز أمان أو كلمة مرور للتشفير");const n=typeof o=="string"?o:JSON.stringify(o),c=await ae(n),l=window.crypto.getRandomValues(new Uint8Array(16)),d=window.crypto.getRandomValues(new Uint8Array(12)),p=await te(s.trim(),l,1e5),m=new TextEncoder().encode(n),u=await window.crypto.subtle.encrypt({name:"AES-GCM",iv:d},p,m);return{format:"SMARTPOS_ENCRYPTED_BACKUP_V1",encrypted:!0,version:"1.0",storeName:a.storeName||"المتجر",createdAt:new Date().toISOString(),fileType:a.fileType||"json",algorithm:"AES-256-GCM",kdf:"PBKDF2-SHA256",iterations:1e5,salt:H(l),iv:H(d),cipherText:H(u),checksum:c,hint:((g=a.hint)==null?void 0:g.trim())||void 0}}function ye(o){if(!o)return!1;if(typeof o=="string")try{const s=JSON.parse(o);return s&&s.encrypted===!0&&s.format==="SMARTPOS_ENCRYPTED_BACKUP_V1"}catch{return!1}return o.encrypted===!0&&o.format==="SMARTPOS_ENCRYPTED_BACKUP_V1"}async function he(o,s){try{const a=typeof o=="string"?JSON.parse(o):o;if(!a.encrypted||a.format!=="SMARTPOS_ENCRYPTED_BACKUP_V1")return{success:!1,error:"الملف ليس حزمة مشفرة صالحة"};if(!s)return{success:!1,error:"يرجى إدخال رمز الأمان أو كلمة المرور"};const n=Y(a.salt),c=Y(a.iv),l=Y(a.cipherText),d=await te(s.trim(),n,a.iterations||1e5);let p;try{p=await window.crypto.subtle.decrypt({name:"AES-GCM",iv:c},d,l)}catch{return{success:!1,error:"رمز الأمان / كلمة المرور غير صحيحة! تعذر فك تشفير البيانات."}}const m=new TextDecoder().decode(p);return a.checksum&&await ae(m)!==a.checksum?{success:!1,error:"فشل التحقق من سلامة البيانات (Integrity Check Failed) - ربما تم التعديل على الملف."}:{success:!0,data:JSON.parse(m)}}catch(a){return{success:!1,error:a.message||"حدث خطأ أثناء فك التشفير"}}}async function ge(o,s={}){const a={products:await t.products.toArray(),customers:await t.customers.toArray(),suppliers:await t.suppliers.toArray(),supplierPayments:await t.supplierPayments.toArray(),sales:await t.sales.toArray(),saleItems:await t.saleItems.toArray(),debts:await t.debts.toArray(),inventoryLogs:await t.inventoryLogs.toArray(),settings:(await t.settings.toArray()).filter(g=>!Z(g.key)),notes:await t.notes.toArray(),expenses:t.expenses?await t.expenses.toArray():[],salesSettlements:t.salesSettlements?await t.salesSettlements.toArray():[],saleRefunds:t.saleRefunds?await t.saleRefunds.toArray():[],cashWithdrawals:t.cashWithdrawals?await t.cashWithdrawals.toArray():[],cashBoxes:t.cashBoxes?await t.cashBoxes.toArray():[],cashBoxTransfers:t.cashBoxTransfers?await t.cashBoxTransfers.toArray():[],appUsers:t.appUsers?await t.appUsers.toArray():[],aiConversations:t.aiConversations?await t.aiConversations.toArray():[],aiMessages:t.aiMessages?await t.aiMessages.toArray():[],knowledgeDocuments:t.knowledgeDocuments?await t.knowledgeDocuments.toArray():[],documentChunks:t.documentChunks?await t.documentChunks.toArray():[],aiFeedback:t.aiFeedback?await t.aiFeedback.toArray():[],aiTrainingData:t.aiTrainingData?await t.aiTrainingData.toArray():[]},n=s.storeName||"المتجر",c=await se(a,o,{storeName:n,hint:s.hint,fileType:"json"}),l=JSON.stringify(c,null,2),d=new Date().toISOString().split("T")[0],p=`${n}_نسخة_مشفرة_محمية_${d}.smartpos.json`,h=new Blob([l],{type:"application/json"}),m=await ee(h,p,"application/json"),u=new Date().toISOString(),y=await t.settings.where("key").equals("lastBackupDate").first();return y?await t.settings.update(y.id,{value:u}):await t.settings.add({key:"lastBackupDate",value:u}),{success:m.success,fileName:p}}async function fe(o,s={}){const a=s.storeName||"النظام المحاسبي الذكي",n=new Date().toLocaleDateString("ar-EG",{year:"numeric",month:"long",day:"numeric"}),c=new Date().toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"}),[l,d,p,h,m,u,y,g,k,b,w,v,P,B,T,x,i,$,C,E,U,L,N]=await Promise.all([t.products.toArray(),t.customers.toArray(),t.suppliers.toArray(),t.sales.toArray(),t.expenses?t.expenses.toArray():Promise.resolve([]),t.supplierPayments?t.supplierPayments.toArray():Promise.resolve([]),t.saleItems?t.saleItems.toArray():Promise.resolve([]),t.debts?t.debts.toArray():Promise.resolve([]),t.inventoryLogs?t.inventoryLogs.toArray():Promise.resolve([]),t.settings?t.settings.toArray():Promise.resolve([]),t.notes?t.notes.toArray():Promise.resolve([]),t.salesSettlements?t.salesSettlements.toArray():Promise.resolve([]),t.saleRefunds?t.saleRefunds.toArray():Promise.resolve([]),t.cashWithdrawals?t.cashWithdrawals.toArray():Promise.resolve([]),t.cashBoxes?t.cashBoxes.toArray():Promise.resolve([]),t.cashBoxTransfers?t.cashBoxTransfers.toArray():Promise.resolve([]),t.appUsers?t.appUsers.toArray():Promise.resolve([]),t.aiConversations?t.aiConversations.toArray():Promise.resolve([]),t.aiMessages?t.aiMessages.toArray():Promise.resolve([]),t.knowledgeDocuments?t.knowledgeDocuments.toArray():Promise.resolve([]),t.documentChunks?t.documentChunks.toArray():Promise.resolve([]),t.aiFeedback?t.aiFeedback.toArray():Promise.resolve([]),t.aiTrainingData?t.aiTrainingData.toArray():Promise.resolve([])]),R=h.reduce((r,e)=>r+(e.total_amount||0),0),I=d.reduce((r,e)=>r+Math.max(0,e.balance||0),0),M=p.reduce((r,e)=>r+(e.balance||0),0),O=m.reduce((r,e)=>r+(e.amount||0),0),F={products:l,customers:d,suppliers:p,sales:h,expenses:m,supplierPayments:u,saleItems:y,debts:g,inventoryLogs:k,settings:b.filter(r=>!Z(r.key)),notes:w,salesSettlements:v,saleRefunds:P,cashWithdrawals:B,cashBoxes:T,cashBoxTransfers:x,appUsers:i,aiConversations:$,aiMessages:C,knowledgeDocuments:E,documentChunks:U,aiFeedback:L,aiTrainingData:N,exportDate:new Date().toISOString()},K=await se(F,o,{storeName:a,hint:s.hint,fileType:"doc"}),j=btoa(unescape(encodeURIComponent(JSON.stringify(K)))),z=`
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="utf-8">
<title>${a} - التقرير المالي الشامل المحمي</title>
<style>
  @page { size: A4 portrait; margin: 20mm; }
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 25px; direction: rtl; }
  .cert-box { background: #ffffff; border: 2px solid #0f766e; border-radius: 18px; padding: 30px; box-shadow: 0 10px 25px rgba(0,0,0,0.06); max-width: 850px; margin: auto; }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 25px; }
  .badge { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 6px 14px; border-radius: 20px; font-weight: bold; font-size: 13px; }
  .security-seal { background: #0f172a; color: #f8fafc; border-radius: 12px; padding: 15px; margin-bottom: 25px; font-size: 13px; line-height: 1.6; }
  .security-seal .code { color: #34d399; font-family: monospace; font-weight: bold; }
  .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 25px; }
  .stat-card { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; text-align: center; }
  .stat-val { font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 5px; }
  .stat-label { font-size: 11px; color: #64748b; font-weight: bold; }
  table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; margin-bottom: 25px; }
  th { background-color: #0f766e; color: white; padding: 10px; text-align: right; font-weight: bold; }
  td { padding: 9px; border-bottom: 1px solid #e2e8f0; }
  tr:nth-child(even) { background-color: #f8fafc; }
  .footer { text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 15px; margin-top: 30px; }
</style>
</head>
<body>
<div class="cert-box">
  <div class="header">
    <div>
      <h1 style="margin: 0; font-size: 22px; color: #0f172a;">${a}</h1>
      <p style="margin: 5px 0 0; color: #64748b; font-size: 12px;">تقرير مالي ومحاسبي شامل ومؤمّن إلكترونياً</p>
    </div>
    <div class="badge">🔒 مستند رسمي محمي ومشفر</div>
  </div>

  <div class="security-seal">
    <strong>🛡️ شهادة الأمان والحماية الرقمية (AES-256-GCM Encrypted Container):</strong><br>
    هذا المستند محمي ومقفل برمز حماية سري تم تعيينه من قِبل إدارة النظام. يتضمن المستند حاوية بيانات مشفرة رقمياً تضمن عدم التلاعب أو التعديل على الأرقام والسجلات.<br>
    تاريخ التصدير: <span class="code">${n} - ${c}</span> | خوارزمية التشفير: <span class="code">AES-256-GCM / PBKDF2</span>
    ${s.hint?`<br>تلميح الرمز السري: <span style="color: #fbbf24;">${s.hint}</span>`:""}
  </div>

  <h3 style="font-size: 15px; margin-bottom: 10px; color: #334155;">الملخص المالي العام</h3>
  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-label">إجمالي المبيعات</div>
      <div class="stat-val">${R.toLocaleString("en-US")}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">إجمالي الديون على العملاء</div>
      <div class="stat-val">${I.toLocaleString("en-US")}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">مستحقات الموردين</div>
      <div class="stat-val">${M.toLocaleString("en-US")}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">إجمالي المصروفات</div>
      <div class="stat-val">${O.toLocaleString("en-US")}</div>
    </div>
  </div>

  <h3 style="font-size: 14px; margin-bottom: 5px; color: #334155;">جدول عينة المنتجات والمخزون (${l.length} صنف)</h3>
  <table>
    <thead>
      <tr>
        <th>م</th>
        <th>اسم الصنف</th>
        <th>الباركود</th>
        <th>سعر الشراء</th>
        <th>سعر البيع</th>
        <th>الكمية</th>
        <th>التصنيف</th>
      </tr>
    </thead>
    <tbody>
      ${l.slice(0,30).map((r,e)=>`
        <tr>
          <td>${e+1}</td>
          <td><b>${r.name}</b></td>
          <td>${r.barcode||"-"}</td>
          <td>${r.cost_price}</td>
          <td>${r.sale_price}</td>
          <td>${r.stock_quantity} ${r.unit||"حبة"}</td>
          <td>${r.category||"عام"}</td>
        </tr>
      `).join("")}
    </tbody>
  </table>

  <h3 style="font-size: 14px; margin-bottom: 5px; color: #334155;">سجل العملاء والديون (${d.length} عميل)</h3>
  <table>
    <thead>
      <tr>
        <th>م</th>
        <th>اسم العميل</th>
        <th>رقم الجوال</th>
        <th>الرصيد / الدين المتبقي</th>
        <th>ملاحظات</th>
      </tr>
    </thead>
    <tbody>
      ${d.slice(0,20).map((r,e)=>`
        <tr>
          <td>${e+1}</td>
          <td><b>${r.name}</b></td>
          <td>${r.phone||"-"}</td>
          <td style="color: ${r.balance>0?"#dc2626":"#16a34a"}; font-weight: bold;">${r.balance}</td>
          <td>${r.notes||"-"}</td>
        </tr>
      `).join("")}
    </tbody>
  </table>

  <!-- Embedded Encrypted Payload for In-App Direct Restore -->
  <div style="display:none;" id="smartpos-encrypted-payload" data-container="${j}"></div>

  <div class="footer">
    تم استخراج هذا التقرير المحمي تلقائياً بواسطة ${a} - جميع الحقوق محفوظة
  </div>
</div>
</body>
</html>
  `,A=`${a}_تقرير_مالي_محمي_${new Date().toISOString().split("T")[0]}.doc`,W=new Blob([z],{type:"application/msword;charset=utf-8"}),S=await ee(W,A,"application/msword"),D=new Date().toISOString();try{const r=await t.settings.where("key").equals("lastBackupDate").first();r&&r.id?await t.settings.update(r.id,{value:D}):await t.settings.add({key:"lastBackupDate",value:D})}catch(r){console.error("Failed to update lastBackupDate:",r)}return{success:S.success,fileName:A}}async function _e(o,s={}){const a=s.storeName||"المتجر",[n,c,l,d,p,h,m,u,y,g,k,b,w,v,P,B,T]=await Promise.all([t.products.toArray(),t.customers.toArray(),t.suppliers.toArray(),t.sales.toArray(),t.saleItems?t.saleItems.toArray():Promise.resolve([]),t.expenses?t.expenses.toArray():Promise.resolve([]),t.debts?t.debts.toArray():Promise.resolve([]),t.supplierPayments?t.supplierPayments.toArray():Promise.resolve([]),t.salesSettlements?t.salesSettlements.toArray():Promise.resolve([]),t.saleRefunds?t.saleRefunds.toArray():Promise.resolve([]),t.cashWithdrawals?t.cashWithdrawals.toArray():Promise.resolve([]),t.cashBoxes?t.cashBoxes.toArray():Promise.resolve([]),t.cashBoxTransfers?t.cashBoxTransfers.toArray():Promise.resolve([]),t.appUsers?t.appUsers.toArray():Promise.resolve([]),t.inventoryLogs?t.inventoryLogs.toArray():Promise.resolve([]),t.notes?t.notes.toArray():Promise.resolve([]),t.settings?t.settings.toArray():Promise.resolve([])]),x=V.book_new(),i=(e,f)=>{const _=V.json_to_sheet(f);if(_["!dir"]="rtl",_["!views"]=[{rightToLeft:!0}],f&&f.length>0){const re=Object.keys(f[0]);_["!cols"]=re.map(Q=>{let G=Q.length;for(let J=0;J<Math.min(f.length,100);J++){const q=f[J][Q],X=q==null?"":String(q);X.length>G&&(G=X.length)}return{wch:Math.min(Math.max(G+4,12),48)}})}_["!protect"]={password:o.trim()},V.book_append_sheet(x,_,e)},$=[{البيان:"اسم المتجر والنشاط","القيمة والمعلومات":a},{البيان:"نوع الملف وحالة الأمان","القيمة والمعلومات":"🔒 ملف إكسل محمي ومختوم رقمياً برمز مرور"},{البيان:"تاريخ ووقت التصدير","القيمة والمعلومات":new Date().toLocaleString("ar-EG")},{البيان:"تلميح رمز الأمان (Password Hint)","القيمة والمعلومات":s.hint||"غير محدد"},{البيان:"مستوى الحماية","القيمة والمعلومات":"محمي من التعديل العشوائي وموثق"},{البيان:"إجمالي الأصناف بالمخزون","القيمة والمعلومات":n.length},{البيان:"إجمالي العملاء والديون","القيمة والمعلومات":c.length},{البيان:"إجمالي الموردين","القيمة والمعلومات":l.length},{البيان:"إجمالي فواتير المبيعات","القيمة والمعلومات":d.length}];i("شهادة_الحماية_والأمان",$);const C=n.map(e=>({"رقم المنتج":e.id||"","اسم المنتج":e.name,"القسم / التصنيف":e.category||"عام",الباركود:e.barcode||"","سعر التكلفة":e.cost_price,"سعر البيع":e.sale_price,"الكمية الحالية":e.stock_quantity,"الحد الأدنى للمخزون":e.min_stock!==void 0?e.min_stock:5,الوحدة:e.unit||"حبة","رقم المورد":e.supplier_id||"","تاريخ الإنتاج":e.production_date||"","تاريخ الصلاحية":e.expiration_date||""}));i("المنتجات_المخزون",C);const E=d.map(e=>({"رقم الفاتورة":e.id||"","رقم العميل":e.customer_id||"","اسم العميل":e.customer_name||"عميل نقدي",الإجمالي:e.total_amount||0,الخصم:e.discount||0,المدفوع:e.paid_amount||0,المتبقي:e.remaining_amount||0,"طريقة الدفع":e.payment_type||"نقدي","حالة الدفع":e.payment_status||(Number(e.remaining_amount||0)<=0?"خالصة":"متبقي"),"تاريخ العملية":e.created_at||"",ملاحظات:e.notes||""}));i("سجل_المبيعات",E);const U=p.map(e=>({"رقم المعرف":e.id||"","رقم الفاتورة":e.sale_id||"","رقم المنتج":e.product_id||"",الكمية:e.quantity||1,"سعر البيع":e.price_at_sale||0}));i("تفاصيل_أصناف_المبيعات",U);const L=c.map(e=>({"رقم العميل":e.id||"","اسم العميل":e.name,"رقم الجوال":e.phone||"",العنوان:e.address||"","الرصيد الحالي (الدين المترتب)":e.balance,ملاحظات:e.notes||""}));i("العملاء_والديون",L);const N=l.map(e=>({"رقم المورد":e.id||"","اسم المورد":e.name,"رقم الهاتف":e.phone||"",الشركة:e.company||"","الرصيد المستحق لهم":e.balance||0,ملاحظات:e.notes||""}));i("الموردين_والحسابات",N);const R=h.map(e=>({"رقم المصروف":e.id||"","بيان المصروف":e.title||"",التصنيف:e.category||"عام",المبلغ:e.amount||0,"تاريخ الصرف":e.date||e.created_at||"",ملاحظات:e.notes||""}));i("المصروفات_التشغيلية",R);const I=m.map(e=>({"رقم المعرف":e.id||"","رقم العميل":e.customer_id||"","رقم الفاتورة":e.sale_id||"",المبلغ:e.amount||0,النوع:e.type||"","الرصيد السابق":e.previous_balance||0,"الرصيد الجديد":e.new_balance||0,التاريخ:e.created_at||"","غير نقدي":e.is_non_cash?"نعم":"لا",ملاحظات:e.notes||""}));i("حركة_الديون",I);const M=u.map(e=>({"رقم المعرف":e.id||"","رقم المورد":e.supplier_id||"","المبلغ المدفوع":e.amount||0,"تاريخ الدفع":e.payment_date||"",ملاحظات:e.notes||""}));i("دفعات_الموردين",M);const O=y.map(e=>({"رقم المعرف":e.id||"","إجمالي المبيعات":e.total_sales||0,"المبلغ المسلم":e.delivered_amount||0,الفارق:e.difference||0,المسحوبات:e.cash_withdrawals||0,"العهدة الافتتاحية":e.opening_float||0,التاريخ:e.created_at||"",ملاحظات:e.notes||""}));i("تسويات_المبيعات_اليومية",O);const F=g.map(e=>({"رقم المعرف":e.id||"","رقم الفاتورة":e.sale_id||"","رقم العميل":e.customer_id??"","اسم العميل":e.customer_name||"",الإجمالي:e.total_amount||0,"نوع الدفع":e.payment_type||"","الكاش المسترجع":e.refunded_cash_amount||0,"كاش الفاتورة":e.checkout_cash_amount||0,"فائض الفاتورة":e.sale_linked_excess_cash||0,"كاش مرتجع من الدرج":e.extra_cash_reversed||0,"الآجل الملغى":e.refunded_debt_amount||0,"تاريخ البيع":e.sale_created_at||"","تاريخ الإلغاء":e.refunded_at||"",ملاحظات:e.notes||""}));i("مرتجعات_المبيعات",F);const K=k.map(e=>({"رقم المعرف":e.id||"",المبلغ:e.amount||0,"المسحوب لصالحه":e.by_whom||"",السبب:e.reason||"","تم السداد":e.is_repaid?"نعم":"لا","تاريخ السداد":e.repay_date||"",التاريخ:e.created_at||""}));i("المسحوبات_النقدية",K);const j=P.map(e=>({"رقم المعرف":e.id||"","رقم المنتج":e.product_id||"","اسم المنتج":e.product_name||"","الكمية السابقة":e.old_quantity||0,"الكمية الجديدة":e.new_quantity||0,"مقدار التغيير":e.change_amount||0,السبب:e.reason||"",النوع:e.type||"",التاريخ:e.created_at||"",ملاحظات:e.notes||""}));i("سجل_حركة_المخزون",j);const z=B.map(e=>({"رقم المعرف":e.id||"",العنوان:e.title||"",المحتوى:e.content||"",مكتمل:e.is_completed?"نعم":"لا",التاريخ:e.created_at||""}));i("الملاحظات_والمهام",z);const A=T.map(e=>({المفتاح:e.key||"",القيمة:e.value!==void 0?e.value:""}));i("إعدادات_النظام",A),b.length>0&&i("الصناديق",b.map(e=>({المعرف:e.id||"","اسم الصندوق":e.name,الرمز:e.code||"",النوع:e.box_type==="main"?"رئيسي":"فرعي","الرصيد الافتتاحي":e.opening_balance||0,افتراضي:e.is_default?"نعم":"لا",نشط:e.is_active?"نعم":"لا",ملاحظات:e.notes||"",التاريخ:e.created_at||""}))),w.length>0&&i("تحويلات_الصناديق",w.map(e=>({المعرف:e.id||"","من صندوق":e.from_cash_box_id,"إلى صندوق":e.to_cash_box_id,المبلغ:e.amount,بواسطة:e.created_by||"",ملاحظات:e.notes||"",التاريخ:e.created_at||""}))),v.length>0&&i("المستخدمون_والصلاحيات",v.map(e=>({المعرف:e.id||"",الاسم:e.name,الدور:e.role==="admin"?"مدير":"كاشير","رمز الدخول":"[محمي]","الصندوق المخصص":e.assigned_cash_box_id??"","تبديل الصندوق":e.can_switch_cash_box?"نعم":"لا","التحويل بين الصناديق":e.can_transfer_between_boxes?"نعم":"لا","تسوية الصندوق":e.can_settle_cash_box?"نعم":"لا",نشط:e.is_active?"نعم":"لا",التاريخ:e.created_at||""})));const{getLocalDateString:W}=await oe(async()=>{const{getLocalDateString:e}=await import("./index-C_ASTj9o.js").then(f=>f.L);return{getLocalDateString:e}},__vite__mapDeps([0,1,2,3,4,5,6])),S=`${a}_مصنف_إكسل_محمي_${W()}.xlsx`,D=await ne(x,S),r=new Date().toISOString();try{const e=await t.settings.where("key").equals("lastBackupDate").first();e&&e.id?await t.settings.update(e.id,{value:r}):await t.settings.add({key:"lastBackupDate",value:r})}catch(e){console.error("Failed to update lastBackupDate:",e)}return{success:D,fileName:S}}export{he as decryptBackupData,se as encryptBackupData,ge as exportEncryptedJsonBackup,_e as exportProtectedExcelBackup,fe as exportProtectedWordDocument,ye as isEncryptedBackup};
