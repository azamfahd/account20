const v=(p,e="طباعة مستند")=>{var a;const m=document.getElementById("app-print-frame");if(m)try{m.remove()}catch{}const c=document.getElementById("direct-fallback-print-container");if(c)try{c.remove()}catch{}const l=`
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${e}</title>
      <style>
        @font-face {
          font-family: 'Cairo';
          font-style: normal;
          font-weight: 400 900;
          font-display: swap;
          src: url('/fonts/font_16.woff2') format('woff2');
        }
        @font-face {
          font-family: 'Cairo';
          font-style: normal;
          font-weight: 400 900;
          font-display: swap;
          src: url('/fonts/font_18.woff2') format('woff2');
        }

        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          color-adjust: exact !important;
        }

        body {
          margin: 0;
          padding: 16px;
          font-family: 'Cairo', Arial, sans-serif;
          background: #ffffff;
          color: #0f172a;
          direction: rtl;
          text-align: right;
          font-size: 13px;
          line-height: 1.5;
        }

        @page {
          margin: 8mm 10mm;
          size: auto;
        }

        h1, h2, h3, h4, p {
          margin: 0;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 12px;
          margin-bottom: 12px;
        }

        th, td {
          border: 1px solid #cbd5e1;
          padding: 8px 10px;
          font-size: 12px;
        }

        th {
          background-color: #f1f5f9 !important;
          color: #0f172a;
          font-weight: 800;
        }

        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .font-bold { font-weight: bold; }
        .font-black { font-weight: 900; }
        .font-mono { font-family: monospace; }
        .text-muted { color: #64748b; }
        .badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: bold;
        }
        .badge-danger { background-color: #fee2e2 !important; color: #991b1b !important; }
        .badge-success { background-color: #dcfce7 !important; color: #166534 !important; }
        .badge-warning { background-color: #fef3c7 !important; color: #92400e !important; }

        @media print {
          body {
            padding: 0;
          }
          .no-print {
            display: none !important;
          }
        }
      </style>
    </head>
    <body>
      ${p}
    </body>
    </html>
  `;(()=>{try{return window.self!==window.top}catch{return!0}})();const s=()=>{try{const i=window.open("","_blank","width=800,height=900,menubar=no,toolbar=no,location=no,status=no");if(i){i.document.open(),i.document.write(l),i.document.close(),i.focus(),setTimeout(()=>{try{i.print()}catch{}},400);return}}catch(i){console.warn("Popup print blocked or failed:",i)}const o=document.createElement("div");o.id="direct-fallback-print-container",o.innerHTML=l;const f=document.createElement("style");f.id="direct-fallback-print-style",f.innerHTML=`
      @media print {
        body > :not(#direct-fallback-print-container) {
          display: none !important;
        }
        #direct-fallback-print-container {
          display: block !important;
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          background: white !important;
        }
      }
      @media screen {
        #direct-fallback-print-container {
          display: none !important;
        }
      }
    `,document.head.appendChild(f),document.body.appendChild(o);try{window.print()}catch(i){console.warn("Direct window.print error:",i)}setTimeout(()=>{try{o.remove(),f.remove()}catch{}},2e3)},t=document.createElement("iframe");t.id="app-print-frame",t.style.position="fixed",t.style.left="-9999px",t.style.top="-9999px",t.style.width="1024px",t.style.height="768px",t.style.border="none",t.style.opacity="0",t.style.zIndex="-9999",t.setAttribute("aria-hidden","true"),document.body.appendChild(t);let d=!1;const g=()=>{if(!d){d=!0;try{t.contentWindow?(t.contentWindow.focus(),t.contentWindow.print()):s()}catch(o){console.warn("Iframe print error, using fallback:",o),s()}finally{setTimeout(()=>{try{const o=document.getElementById("app-print-frame");o&&o.remove()}catch{}},4e3)}}};try{const o=((a=t.contentWindow)==null?void 0:a.document)||t.contentDocument;o?(o.open(),o.write(l),o.close(),setTimeout(g,250)):s()}catch(o){console.warn("Failed to access print iframe doc:",o),s()}},$=p=>{if(!p)return"";const e=new Date(p);if(isNaN(e.getTime()))return String(p);const c=["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"][e.getDay()],l=e.getFullYear(),s=String(e.getMonth()+1).padStart(2,"0"),t=String(e.getDate()).padStart(2,"0");let d=e.getHours();const g=String(e.getMinutes()).padStart(2,"0"),a=d>=12?"م":"ص";return d=d%12||12,`${c} ${l}/${s}/${t} - ${d}:${g} ${a}`},S=p=>{const{customer:e,entries:m=[],stats:c={totalPurchased:0,totalPaid:0},storeName:l="متجرنا",storePhone:s="",currency:t="ر.س",monthLabel:d="كشف الحساب الكامل"}=p,g=$(new Date),a=e.balance||0,o=a>0?`<span style="color: #b91c1c; font-weight: 800;">مديونية مستحقة: ${a.toLocaleString("en-US")} ${t}</span>`:a<0?`<span style="color: #15803d; font-weight: 800;">رصيد دائن مقدّم: ${Math.abs(a).toLocaleString("en-US")} ${t}</span>`:`<span style="color: #475569; font-weight: 800;">الرصيد خالص تماماً (0 ${t})</span>`,f=m.length===0?'<tr><td colspan="5" style="text-align: center; padding: 20px; color: #64748b;">لا توجد عمليات مسجلة في هذا الكشف</td></tr>':m.map((n,u)=>{let r="",h="-",w="-";if(n.entryType==="sale"){let b="";if(n.items)try{const x=typeof n.items=="string"?JSON.parse(n.items):n.items;Array.isArray(x)&&x.length>0&&(b=x.map(y=>`${y.name||y.product_name} (${y.quantity} × ${y.price||y.price_at_sale||0})`).join("، "))}catch{}r=`<strong>فاتورة مبيعات #${n.id||u+1}</strong>`,b&&(r+=`<div style="font-size: 11px; color: #64748b; margin-top: 3px;">الأصناف: ${b}</div>`),h=`${(n.total_amount||0).toLocaleString("en-US")} ${t}`}else n.amount===0?r=n.notes||"ملاحظة إدارية":n.type==="purchase"?(r=`<strong>زيادة مديونية</strong>${n.notes?` - ${n.notes}`:""}`,h=`${(n.amount||0).toLocaleString("en-US")} ${t}`):(r=`<strong>سداد دفعة مالية</strong>${n.notes?` - ${n.notes}`:""}`,w=`${(n.amount||0).toLocaleString("en-US")} ${t}`);return`
          <tr>
            <td style="text-align: center; width: 40px; font-weight: bold;">${u+1}</td>
            <td style="text-align: center; width: 140px; font-size: 11px; color: #475569;">${$(n.created_at)}</td>
            <td style="text-align: right;">${r}</td>
            <td style="text-align: center; font-weight: 800; font-family: monospace; color: #b91c1c; width: 110px;">${h}</td>
            <td style="text-align: center; font-weight: 800; font-family: monospace; color: #15803d; width: 110px;">${w}</td>
          </tr>
        `}).join(""),i=`
    <div style="max-width: 800px; margin: 0 auto;">
      <!-- Header -->
      <div style="border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <h1 style="font-size: 22px; font-weight: 900; color: #0f172a; margin-bottom: 4px;">${l}</h1>
          <p style="font-size: 13px; color: #475569; font-weight: bold;">كشف حساب عميل رسمي (${d})</p>
        </div>
        <div style="text-align: left; font-size: 11px; color: #64748b;">
          <p><strong>تاريخ الطباعة:</strong> ${g}</p>
          ${s?`<p><strong>هاتف المتجر:</strong> ${s}</p>`:""}
        </div>
      </div>

      <!-- Customer Summary Box -->
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-size: 15px; font-weight: 900; color: #0f172a; margin-bottom: 2px;">
            العميل: ${e.name}
          </div>
          <div style="font-size: 12px; color: #64748b;">
            رقم الهاتف: <strong>${e.phone||"غير مسجل"}</strong>
          </div>
        </div>
        <div style="text-align: left;">
          <div style="font-size: 11px; color: #64748b; margin-bottom: 2px;">حالة الرصيد الصافي:</div>
          <div style="font-size: 14px;">${o}</div>
        </div>
      </div>

      <!-- Ledger Table -->
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr>
            <th style="width: 40px; text-align: center;">#</th>
            <th style="width: 140px; text-align: center;">التاريخ والوقت</th>
            <th style="text-align: right;">البيان والتفاصيل</th>
            <th style="width: 110px; text-align: center;">مدين (+)</th>
            <th style="width: 110px; text-align: center;">دائن (-)</th>
          </tr>
        </thead>
        <tbody>
          ${f}
        </tbody>
      </table>

      <!-- Summary Footer -->
      <div style="display: flex; justify-content: flex-end; margin-top: 20px;">
        <div style="width: 280px; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; background: #ffffff;">
          <div style="display: flex; justify-content: space-between; padding: 8px 12px; border-bottom: 1px solid #f1f5f9; font-size: 12px;">
            <span style="color: #64748b; font-weight: bold;">إجمالي المشتريات / المدين:</span>
            <span style="font-weight: 800; font-family: monospace;">${(c.totalPurchased||0).toLocaleString("en-US")} ${t}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 8px 12px; border-bottom: 1px solid #f1f5f9; font-size: 12px;">
            <span style="color: #64748b; font-weight: bold;">إجمالي المسدد / الدائن:</span>
            <span style="font-weight: 800; font-family: monospace; color: #15803d;">${(c.totalPaid||0).toLocaleString("en-US")} ${t}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 10px 12px; background: #f8fafc; font-size: 13px; font-weight: 900;">
            <span>الرصيد المتبقي المستحق:</span>
            <span style="font-family: monospace; color: ${a>0?"#b91c1c":a<0?"#15803d":"#0f172a"};">
              ${a.toLocaleString("en-US")} ${t}
            </span>
          </div>
        </div>
      </div>

      <!-- Footer / Seal -->
      <div style="margin-top: 40px; padding-top: 15px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: #94a3b8;">
        <div>وثيقة حسابية رسمية صادرة من نظام ${l}</div>
        <div>صفحة 1 من 1</div>
      </div>
    </div>
  `;v(i,`كشف_حساب_${e.name}`)},k=p=>{const{sale:e,customerName:m,storeName:c="متجرنا",storePhone:l="",currency:s="ر.س"}=p;let t=[];try{t=typeof e.items=="string"?JSON.parse(e.items):e.items||[]}catch{t=[]}const d=m||e.customer_name||"زبون نقدي",g=e.id||"N/A",a=$(e.created_at||new Date),o=Number(e.total_amount)||0,f=e.paid_amount!==void 0?Number(e.paid_amount):e.payment_type==="cash"?o:0,i=o-f,n=t.length===0?'<tr><td colspan="4" style="text-align: center; padding: 10px; color: #64748b;">لا توجد أصناف</td></tr>':t.map((r,h)=>{const w=r.name||r.product_name||`صنف ${h+1}`,b=r.quantity||1,x=Number(r.price||r.price_at_sale||0),y=b*x;return`
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 6px 4px; text-align: right; font-weight: bold;">${w}</td>
            <td style="padding: 6px 4px; text-align: center; font-family: monospace;">${b}</td>
            <td style="padding: 6px 4px; text-align: center; font-family: monospace;">${x.toLocaleString("en-US")}</td>
            <td style="padding: 6px 4px; text-align: left; font-family: monospace; font-weight: bold;">${y.toLocaleString("en-US")}</td>
          </tr>
        `}).join(""),u=`
    <div style="max-width: 320px; margin: 0 auto; font-family: 'Cairo', Arial, sans-serif; direction: rtl; text-align: right; color: #0f172a; padding: 10px;">
      <!-- Store Header -->
      <div style="text-align: center; border-bottom: 2px dashed #0f172a; padding-bottom: 10px; margin-bottom: 12px;">
        <h2 style="font-size: 18px; font-weight: 900; margin-bottom: 2px;">${c}</h2>
        ${l?`<p style="font-size: 11px; color: #475569;">هاتف: ${l}</p>`:""}
        <p style="font-size: 12px; font-weight: bold; margin-top: 4px; background: #f1f5f9; display: inline-block; padding: 2px 10px; border-radius: 4px;">
          فاتورة مبيعات #${g}
        </p>
      </div>

      <!-- Info Meta -->
      <div style="font-size: 11px; margin-bottom: 12px; line-height: 1.6; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #64748b;">التاريخ:</span>
          <span style="font-weight: bold;">${a}</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #64748b;">الزبون:</span>
          <span style="font-weight: 900;">${d}</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #64748b;">طريقة الدفع:</span>
          <span style="font-weight: bold;">${e.payment_type==="cash"?"نقداً (كاش)":"آجل (دين)"}</span>
        </div>
      </div>

      <!-- Items Table -->
      <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 12px;">
        <thead>
          <tr style="border-bottom: 1px solid #0f172a; background: #f8fafc;">
            <th style="padding: 6px 4px; text-align: right; font-weight: 800;">الصنف</th>
            <th style="padding: 6px 4px; text-align: center; font-weight: 800; width: 35px;">الكمية</th>
            <th style="padding: 6px 4px; text-align: center; font-weight: 800; width: 50px;">السعر</th>
            <th style="padding: 6px 4px; text-align: left; font-weight: 800; width: 55px;">المجموع</th>
          </tr>
        </thead>
        <tbody>
          ${n}
        </tbody>
      </table>

      <!-- Totals Box -->
      <div style="border-top: 2px solid #0f172a; padding-top: 8px; margin-bottom: 12px; font-size: 12px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 14px; font-weight: 900;">
          <span>الإجمالي النهائي:</span>
          <span style="font-family: monospace;">${o.toLocaleString("en-US")} ${s}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px; color: #15803d; font-weight: bold;">
          <span>المبلغ المدفوع:</span>
          <span style="font-family: monospace;">${f.toLocaleString("en-US")} ${s}</span>
        </div>
        ${i>0?`
          <div style="display: flex; justify-content: space-between; color: #b91c1c; font-weight: 900; background: #fef2f2; padding: 4px 6px; border-radius: 4px;">
            <span>المتبقي دَيْن:</span>
            <span style="font-family: monospace;">${i.toLocaleString("en-US")} ${s}</span>
          </div>
        `:""}
      </div>

      ${e.notes?`
        <div style="font-size: 10px; color: #475569; background: #f8fafc; padding: 6px 8px; border-radius: 6px; margin-bottom: 12px; border: 1px solid #e2e8f0;">
          <strong>ملاحظات:</strong> ${e.notes}
        </div>
      `:""}

      <!-- Footer Message -->
      <div style="text-align: center; font-size: 11px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 10px;">
        <p style="font-weight: bold; margin-bottom: 2px;">شكراً لتعاملكم معنا ونسعد بزيارتكم دائماً 🌹</p>
        <p style="font-size: 9px; color: #94a3b8;">تم الإصدار إلكترونياً</p>
      </div>
    </div>
  `;v(u,`فاتورة_${g}`)};export{S as a,v as e,k as p};
