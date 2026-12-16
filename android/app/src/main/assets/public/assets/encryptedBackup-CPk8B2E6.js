import{utils as q}from"./xlsx-CkFp8p6R.js";import{e as t,o as X,s as Z,n as re}from"./index-CY6KwCZ5.js";import"./vendor-IUG7u1zV.js";import"./motion-CJeeRWTN.js";import"./icons-npWXgGdy.js";import"./firebase-C4E-gI7f.js";import"./db-D8rY7Uk4.js";function H(r){const s=r instanceof Uint8Array?r:new Uint8Array(r);let a="";for(let o=0;o<s.byteLength;o++)a+=String.fromCharCode(s[o]);return btoa(a)}function V(r){const s=atob(r),a=new Uint8Array(s.length);for(let o=0;o<s.length;o++)a[o]=s.charCodeAt(o);return a}async function ee(r,s,a=1e5){const o=new TextEncoder,c=await window.crypto.subtle.importKey("raw",o.encode(r),{name:"PBKDF2"},!1,["deriveKey"]);return window.crypto.subtle.deriveKey({name:"PBKDF2",salt:s,iterations:a,hash:"SHA-256"},c,{name:"AES-GCM",length:256},!1,["encrypt","decrypt"])}async function te(r){const s=new TextEncoder,a=await window.crypto.subtle.digest("SHA-256",s.encode(r));return Array.from(new Uint8Array(a)).map(c=>c.toString(16).padStart(2,"0")).join("")}async function ae(r,s,a={}){var g;if(!s||!s.trim())throw new Error("يجب تحديد رمز أمان أو كلمة مرور للتشفير");const o=typeof r=="string"?r:JSON.stringify(r),c=await te(o),l=window.crypto.getRandomValues(new Uint8Array(16)),d=window.crypto.getRandomValues(new Uint8Array(12)),p=await ee(s.trim(),l,1e5),m=new TextEncoder().encode(o),y=await window.crypto.subtle.encrypt({name:"AES-GCM",iv:d},p,m);return{format:"SMARTPOS_ENCRYPTED_BACKUP_V1",encrypted:!0,version:"1.0",storeName:a.storeName||"المتجر",createdAt:new Date().toISOString(),fileType:a.fileType||"json",algorithm:"AES-256-GCM",kdf:"PBKDF2-SHA256",iterations:1e5,salt:H(l),iv:H(d),cipherText:H(y),checksum:c,hint:((g=a.hint)==null?void 0:g.trim())||void 0}}function me(r){if(!r)return!1;if(typeof r=="string")try{const s=JSON.parse(r);return s&&s.encrypted===!0&&s.format==="SMARTPOS_ENCRYPTED_BACKUP_V1"}catch{return!1}return r.encrypted===!0&&r.format==="SMARTPOS_ENCRYPTED_BACKUP_V1"}async function ye(r,s){try{const a=typeof r=="string"?JSON.parse(r):r;if(!a.encrypted||a.format!=="SMARTPOS_ENCRYPTED_BACKUP_V1")return{success:!1,error:"الملف ليس حزمة مشفرة صالحة"};if(!s)return{success:!1,error:"يرجى إدخال رمز الأمان أو كلمة المرور"};const o=V(a.salt),c=V(a.iv),l=V(a.cipherText),d=await ee(s.trim(),o,a.iterations||1e5);let p;try{p=await window.crypto.subtle.decrypt({name:"AES-GCM",iv:c},d,l)}catch{return{success:!1,error:"رمز الأمان / كلمة المرور غير صحيحة! تعذر فك تشفير البيانات."}}const m=new TextDecoder().decode(p);return a.checksum&&await te(m)!==a.checksum?{success:!1,error:"فشل التحقق من سلامة البيانات (Integrity Check Failed) - ربما تم التعديل على الملف."}:{success:!0,data:JSON.parse(m)}}catch(a){return{success:!1,error:a.message||"حدث خطأ أثناء فك التشفير"}}}async function ue(r,s={}){const a={products:await t.products.toArray(),customers:await t.customers.toArray(),suppliers:await t.suppliers.toArray(),supplierPayments:await t.supplierPayments.toArray(),sales:await t.sales.toArray(),saleItems:await t.saleItems.toArray(),debts:await t.debts.toArray(),inventoryLogs:await t.inventoryLogs.toArray(),settings:(await t.settings.toArray()).filter(g=>!X(g.key)),notes:await t.notes.toArray(),expenses:t.expenses?await t.expenses.toArray():[],salesSettlements:t.salesSettlements?await t.salesSettlements.toArray():[],saleRefunds:t.saleRefunds?await t.saleRefunds.toArray():[],cashWithdrawals:t.cashWithdrawals?await t.cashWithdrawals.toArray():[],cashBoxes:t.cashBoxes?await t.cashBoxes.toArray():[],cashBoxTransfers:t.cashBoxTransfers?await t.cashBoxTransfers.toArray():[],appUsers:t.appUsers?await t.appUsers.toArray():[],aiConversations:t.aiConversations?await t.aiConversations.toArray():[],aiMessages:t.aiMessages?await t.aiMessages.toArray():[],knowledgeDocuments:t.knowledgeDocuments?await t.knowledgeDocuments.toArray():[],documentChunks:t.documentChunks?await t.documentChunks.toArray():[],aiFeedback:t.aiFeedback?await t.aiFeedback.toArray():[],aiTrainingData:t.aiTrainingData?await t.aiTrainingData.toArray():[]},o=s.storeName||"المتجر",c=await ae(a,r,{storeName:o,hint:s.hint,fileType:"json"}),l=JSON.stringify(c,null,2),d=new Date().toISOString().split("T")[0],p=`${o}_نسخة_مشفرة_محمية_${d}.smartpos.json`,h=new Blob([l],{type:"application/json"}),m=await Z(h,p,"application/json"),y=new Date().toISOString(),u=await t.settings.where("key").equals("lastBackupDate").first();return u?await t.settings.update(u.id,{value:y}):await t.settings.add({key:"lastBackupDate",value:y}),{success:m.success,fileName:p}}async function he(r,s={}){const a=s.storeName||"النظام المحاسبي الذكي",o=new Date().toLocaleDateString("ar-EG",{year:"numeric",month:"long",day:"numeric"}),c=new Date().toLocaleTimeString("ar-EG",{hour:"2-digit",minute:"2-digit"}),[l,d,p,h,m,y,u,g,D,b,w,v,k,P,B,x,n,T,$,C,E,U,N]=await Promise.all([t.products.toArray(),t.customers.toArray(),t.suppliers.toArray(),t.sales.toArray(),t.expenses?t.expenses.toArray():Promise.resolve([]),t.supplierPayments?t.supplierPayments.toArray():Promise.resolve([]),t.saleItems?t.saleItems.toArray():Promise.resolve([]),t.debts?t.debts.toArray():Promise.resolve([]),t.inventoryLogs?t.inventoryLogs.toArray():Promise.resolve([]),t.settings?t.settings.toArray():Promise.resolve([]),t.notes?t.notes.toArray():Promise.resolve([]),t.salesSettlements?t.salesSettlements.toArray():Promise.resolve([]),t.saleRefunds?t.saleRefunds.toArray():Promise.resolve([]),t.cashWithdrawals?t.cashWithdrawals.toArray():Promise.resolve([]),t.cashBoxes?t.cashBoxes.toArray():Promise.resolve([]),t.cashBoxTransfers?t.cashBoxTransfers.toArray():Promise.resolve([]),t.appUsers?t.appUsers.toArray():Promise.resolve([]),t.aiConversations?t.aiConversations.toArray():Promise.resolve([]),t.aiMessages?t.aiMessages.toArray():Promise.resolve([]),t.knowledgeDocuments?t.knowledgeDocuments.toArray():Promise.resolve([]),t.documentChunks?t.documentChunks.toArray():Promise.resolve([]),t.aiFeedback?t.aiFeedback.toArray():Promise.resolve([]),t.aiTrainingData?t.aiTrainingData.toArray():Promise.resolve([])]),I=h.reduce((e,i)=>e+(i.total_amount||0),0),M=d.reduce((e,i)=>e+Math.max(0,i.balance||0),0),R=p.reduce((e,i)=>e+(i.balance||0),0),L=m.reduce((e,i)=>e+(i.amount||0),0),O={products:l,customers:d,suppliers:p,sales:h,expenses:m,supplierPayments:y,saleItems:u,debts:g,inventoryLogs:D,settings:b.filter(e=>!X(e.key)),notes:w,salesSettlements:v,saleRefunds:k,cashWithdrawals:P,cashBoxes:B,cashBoxTransfers:x,appUsers:n,aiConversations:T,aiMessages:$,knowledgeDocuments:C,documentChunks:E,aiFeedback:U,aiTrainingData:N,exportDate:new Date().toISOString()},F=await ae(O,r,{storeName:a,hint:s.hint,fileType:"doc"}),K=btoa(unescape(encodeURIComponent(JSON.stringify(F)))),j=`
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
    تاريخ التصدير: <span class="code">${o} - ${c}</span> | خوارزمية التشفير: <span class="code">AES-256-GCM / PBKDF2</span>
    ${s.hint?`<br>تلميح الرمز السري: <span style="color: #fbbf24;">${s.hint}</span>`:""}
  </div>

  <h3 style="font-size: 15px; margin-bottom: 10px; color: #334155;">الملخص المالي العام</h3>
  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-label">إجمالي المبيعات</div>
      <div class="stat-val">${I.toLocaleString("en-US")}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">إجمالي الديون على العملاء</div>
      <div class="stat-val">${M.toLocaleString("en-US")}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">مستحقات الموردين</div>
      <div class="stat-val">${R.toLocaleString("en-US")}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">إجمالي المصروفات</div>
      <div class="stat-val">${L.toLocaleString("en-US")}</div>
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
      ${l.slice(0,30).map((e,i)=>`
        <tr>
          <td>${i+1}</td>
          <td><b>${e.name}</b></td>
          <td>${e.barcode||"-"}</td>
          <td>${e.cost_price}</td>
          <td>${e.sale_price}</td>
          <td>${e.stock_quantity} ${e.unit||"حبة"}</td>
          <td>${e.category||"عام"}</td>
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
      ${d.slice(0,20).map((e,i)=>`
        <tr>
          <td>${i+1}</td>
          <td><b>${e.name}</b></td>
          <td>${e.phone||"-"}</td>
          <td style="color: ${e.balance>0?"#dc2626":"#16a34a"}; font-weight: bold;">${e.balance}</td>
          <td>${e.notes||"-"}</td>
        </tr>
      `).join("")}
    </tbody>
  </table>

  <!-- Embedded Encrypted Payload for In-App Direct Restore -->
  <div style="display:none;" id="smartpos-encrypted-payload" data-container="${K}"></div>

  <div class="footer">
    تم استخراج هذا التقرير المحمي تلقائياً بواسطة ${a} - جميع الحقوق محفوظة
  </div>
</div>
</body>
</html>
  `,A=`${a}_تقرير_مالي_محمي_${new Date().toISOString().split("T")[0]}.doc`,S=new Blob([j],{type:"application/msword;charset=utf-8"}),z=await Z(S,A,"application/msword"),f=new Date().toISOString();try{const e=await t.settings.where("key").equals("lastBackupDate").first();e&&e.id?await t.settings.update(e.id,{value:f}):await t.settings.add({key:"lastBackupDate",value:f})}catch(e){console.error("Failed to update lastBackupDate:",e)}return{success:z.success,fileName:A}}async function ge(r,s={}){const a=s.storeName||"المتجر",[o,c,l,d,p,h,m,y,u,g,D,b,w,v,k,P,B]=await Promise.all([t.products.toArray(),t.customers.toArray(),t.suppliers.toArray(),t.sales.toArray(),t.saleItems?t.saleItems.toArray():Promise.resolve([]),t.expenses?t.expenses.toArray():Promise.resolve([]),t.debts?t.debts.toArray():Promise.resolve([]),t.supplierPayments?t.supplierPayments.toArray():Promise.resolve([]),t.salesSettlements?t.salesSettlements.toArray():Promise.resolve([]),t.saleRefunds?t.saleRefunds.toArray():Promise.resolve([]),t.cashWithdrawals?t.cashWithdrawals.toArray():Promise.resolve([]),t.cashBoxes?t.cashBoxes.toArray():Promise.resolve([]),t.cashBoxTransfers?t.cashBoxTransfers.toArray():Promise.resolve([]),t.appUsers?t.appUsers.toArray():Promise.resolve([]),t.inventoryLogs?t.inventoryLogs.toArray():Promise.resolve([]),t.notes?t.notes.toArray():Promise.resolve([]),t.settings?t.settings.toArray():Promise.resolve([])]),x=q.book_new(),n=(e,i)=>{const _=q.json_to_sheet(i);if(_["!dir"]="rtl",_["!views"]=[{rightToLeft:!0}],i&&i.length>0){const se=Object.keys(i[0]);_["!cols"]=se.map(Y=>{let W=Y.length;for(let G=0;G<Math.min(i.length,100);G++){const J=i[G][Y],Q=J==null?"":String(J);Q.length>W&&(W=Q.length)}return{wch:Math.min(Math.max(W+4,12),48)}})}_["!protect"]={password:r.trim()},q.book_append_sheet(x,_,e)},T=[{البيان:"اسم المتجر والنشاط","القيمة والمعلومات":a},{البيان:"نوع الملف وحالة الأمان","القيمة والمعلومات":"🔒 ملف إكسل محمي ومختوم رقمياً برمز مرور"},{البيان:"تاريخ ووقت التصدير","القيمة والمعلومات":new Date().toLocaleString("ar-EG")},{البيان:"تلميح رمز الأمان (Password Hint)","القيمة والمعلومات":s.hint||"غير محدد"},{البيان:"مستوى الحماية","القيمة والمعلومات":"محمي من التعديل العشوائي وموثق"},{البيان:"إجمالي الأصناف بالمخزون","القيمة والمعلومات":o.length},{البيان:"إجمالي العملاء والديون","القيمة والمعلومات":c.length},{البيان:"إجمالي الموردين","القيمة والمعلومات":l.length},{البيان:"إجمالي فواتير المبيعات","القيمة والمعلومات":d.length}];n("شهادة_الحماية_والأمان",T);const $=o.map(e=>({"رقم المنتج":e.id||"","اسم المنتج":e.name,"القسم / التصنيف":e.category||"عام",الباركود:e.barcode||"","سعر التكلفة":e.cost_price,"سعر البيع":e.sale_price,"الكمية الحالية":e.stock_quantity,"الحد الأدنى للمخزون":e.min_stock!==void 0?e.min_stock:5,الوحدة:e.unit||"حبة","رقم المورد":e.supplier_id||"","تاريخ الإنتاج":e.production_date||"","تاريخ الصلاحية":e.expiration_date||""}));n("المنتجات_المخزون",$);const C=d.map(e=>({"رقم الفاتورة":e.id||"","رقم العميل":e.customer_id||"","اسم العميل":e.customer_name||"عميل نقدي",الإجمالي:e.total_amount||0,الخصم:e.discount||0,المدفوع:e.paid_amount||0,المتبقي:e.remaining_amount||0,"طريقة الدفع":e.payment_type||"نقدي","حالة الدفع":e.payment_status||(Number(e.remaining_amount||0)<=0?"خالصة":"متبقي"),"تاريخ العملية":e.created_at||"",ملاحظات:e.notes||""}));n("سجل_المبيعات",C);const E=p.map(e=>({"رقم المعرف":e.id||"","رقم الفاتورة":e.sale_id||"","رقم المنتج":e.product_id||"",الكمية:e.quantity||1,"سعر البيع":e.price_at_sale||0}));n("تفاصيل_أصناف_المبيعات",E);const U=c.map(e=>({"رقم العميل":e.id||"","اسم العميل":e.name,"رقم الجوال":e.phone||"",العنوان:e.address||"","الرصيد الحالي (الدين المترتب)":e.balance,ملاحظات:e.notes||""}));n("العملاء_والديون",U);const N=l.map(e=>({"رقم المورد":e.id||"","اسم المورد":e.name,"رقم الهاتف":e.phone||"",الشركة:e.company||"","الرصيد المستحق لهم":e.balance||0,ملاحظات:e.notes||""}));n("الموردين_والحسابات",N);const I=h.map(e=>({"رقم المصروف":e.id||"","بيان المصروف":e.title||"",التصنيف:e.category||"عام",المبلغ:e.amount||0,"تاريخ الصرف":e.date||e.created_at||"",ملاحظات:e.notes||""}));n("المصروفات_التشغيلية",I);const M=m.map(e=>({"رقم المعرف":e.id||"","رقم العميل":e.customer_id||"","رقم الفاتورة":e.sale_id||"",المبلغ:e.amount||0,النوع:e.type||"","الرصيد السابق":e.previous_balance||0,"الرصيد الجديد":e.new_balance||0,التاريخ:e.created_at||"","غير نقدي":e.is_non_cash?"نعم":"لا",ملاحظات:e.notes||""}));n("حركة_الديون",M);const R=y.map(e=>({"رقم المعرف":e.id||"","رقم المورد":e.supplier_id||"","المبلغ المدفوع":e.amount||0,"تاريخ الدفع":e.payment_date||"",ملاحظات:e.notes||""}));n("دفعات_الموردين",R);const L=u.map(e=>({"رقم المعرف":e.id||"","إجمالي المبيعات":e.total_sales||0,"المبلغ المسلم":e.delivered_amount||0,الفارق:e.difference||0,المسحوبات:e.cash_withdrawals||0,"العهدة الافتتاحية":e.opening_float||0,التاريخ:e.created_at||"",ملاحظات:e.notes||""}));n("تسويات_المبيعات_اليومية",L);const O=g.map(e=>({"رقم المعرف":e.id||"","رقم الفاتورة":e.sale_id||"","رقم العميل":e.customer_id??"","اسم العميل":e.customer_name||"",الإجمالي:e.total_amount||0,"نوع الدفع":e.payment_type||"","الكاش المسترجع":e.refunded_cash_amount||0,"كاش الفاتورة":e.checkout_cash_amount||0,"فائض الفاتورة":e.sale_linked_excess_cash||0,"كاش مرتجع من الدرج":e.extra_cash_reversed||0,"الآجل الملغى":e.refunded_debt_amount||0,"تاريخ البيع":e.sale_created_at||"","تاريخ الإلغاء":e.refunded_at||"",ملاحظات:e.notes||""}));n("مرتجعات_المبيعات",O);const F=D.map(e=>({"رقم المعرف":e.id||"",المبلغ:e.amount||0,"المسحوب لصالحه":e.by_whom||"",السبب:e.reason||"","تم السداد":e.is_repaid?"نعم":"لا","تاريخ السداد":e.repay_date||"",التاريخ:e.created_at||""}));n("المسحوبات_النقدية",F);const K=k.map(e=>({"رقم المعرف":e.id||"","رقم المنتج":e.product_id||"","اسم المنتج":e.product_name||"","الكمية السابقة":e.old_quantity||0,"الكمية الجديدة":e.new_quantity||0,"مقدار التغيير":e.change_amount||0,السبب:e.reason||"",النوع:e.type||"",التاريخ:e.created_at||"",ملاحظات:e.notes||""}));n("سجل_حركة_المخزون",K);const j=P.map(e=>({"رقم المعرف":e.id||"",العنوان:e.title||"",المحتوى:e.content||"",مكتمل:e.is_completed?"نعم":"لا",التاريخ:e.created_at||""}));n("الملاحظات_والمهام",j);const A=B.map(e=>({المفتاح:e.key||"",القيمة:e.value!==void 0?e.value:""}));n("إعدادات_النظام",A),b.length>0&&n("الصناديق",b.map(e=>({المعرف:e.id||"","اسم الصندوق":e.name,الرمز:e.code||"",النوع:e.box_type==="main"?"رئيسي":"فرعي","الرصيد الافتتاحي":e.opening_balance||0,افتراضي:e.is_default?"نعم":"لا",نشط:e.is_active?"نعم":"لا",ملاحظات:e.notes||"",التاريخ:e.created_at||""}))),w.length>0&&n("تحويلات_الصناديق",w.map(e=>({المعرف:e.id||"","من صندوق":e.from_cash_box_id,"إلى صندوق":e.to_cash_box_id,المبلغ:e.amount,بواسطة:e.created_by||"",ملاحظات:e.notes||"",التاريخ:e.created_at||""}))),v.length>0&&n("المستخدمون_والصلاحيات",v.map(e=>({المعرف:e.id||"",الاسم:e.name,الدور:e.role==="admin"?"مدير":"كاشير","رمز الدخول":e.pin_hash||"","الصندوق المخصص":e.assigned_cash_box_id??"","تبديل الصندوق":e.can_switch_cash_box?"نعم":"لا","التحويل بين الصناديق":e.can_transfer_between_boxes?"نعم":"لا","تسوية الصندوق":e.can_settle_cash_box?"نعم":"لا",نشط:e.is_active?"نعم":"لا",التاريخ:e.created_at||""})));const S=`${a}_مصنف_إكسل_محمي_${new Date().toISOString().split("T")[0]}.xlsx`,z=await re(x,S),f=new Date().toISOString();try{const e=await t.settings.where("key").equals("lastBackupDate").first();e&&e.id?await t.settings.update(e.id,{value:f}):await t.settings.add({key:"lastBackupDate",value:f})}catch(e){console.error("Failed to update lastBackupDate:",e)}return{success:z,fileName:S}}export{ye as decryptBackupData,ae as encryptBackupData,ue as exportEncryptedJsonBackup,ge as exportProtectedExcelBackup,he as exportProtectedWordDocument,me as isEncryptedBackup};
