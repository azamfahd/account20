import{n as e}from"./index-C_ASTj9o.js";const N=(l,o="طباعة مستند")=>{var i;const c=document.getElementById("app-print-frame");if(c)try{c.remove()}catch{}const d=document.getElementById("direct-fallback-print-container");if(d)try{d.remove()}catch{}const f=`
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${e(o)}</title>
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
      ${l}
    </body>
    </html>
  `;(()=>{try{return window.self!==window.top}catch{return!0}})();const r=()=>{try{const t=window.open("","_blank","width=800,height=900,menubar=no,toolbar=no,location=no,status=no");if(t){t.document.open(),t.document.write(f),t.document.close(),t.focus(),setTimeout(()=>{try{t.print()}catch{}},400);return}}catch(t){console.warn("Popup print blocked or failed:",t)}try{window.print()}catch(t){console.warn("Direct window.print error:",t)}},n=document.createElement("iframe");n.id="app-print-frame",n.style.position="fixed",n.style.left="-9999px",n.style.top="-9999px",n.style.width="1024px",n.style.height="768px",n.style.border="none",n.style.opacity="0",n.style.zIndex="-9999",n.setAttribute("aria-hidden","true"),document.body.appendChild(n);let s=!1;const m=()=>{if(!s){s=!0;try{n.contentWindow?(n.contentWindow.focus(),n.contentWindow.print()):r()}catch(t){console.warn("Iframe print error, using fallback:",t),r()}finally{setTimeout(()=>{try{const t=document.getElementById("app-print-frame");t&&t.remove()}catch{}},4e3)}}};try{const t=((i=n.contentWindow)==null?void 0:i.document)||n.contentDocument;t?(t.open(),t.write(f),t.close(),setTimeout(m,250)):r()}catch(t){console.warn("Failed to access print iframe doc:",t),r()}},_=l=>{if(!l)return"";const o=new Date(l);if(isNaN(o.getTime()))return String(l);const d=["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"][o.getDay()],f=o.getFullYear(),r=String(o.getMonth()+1).padStart(2,"0"),n=String(o.getDate()).padStart(2,"0");let s=o.getHours();const m=String(o.getMinutes()).padStart(2,"0"),i=s>=12?"م":"ص";return s=s%12||12,`${d} ${f}/${r}/${n} - ${s}:${m} ${i}`},P=l=>{const{customer:o,entries:c=[],stats:d={totalPurchased:0,totalPaid:0},storeName:f="متجرنا",storePhone:r="",currency:n="ر.س",monthLabel:s="كشف الحساب الكامل"}=l,m=_(new Date),i=o.balance||0,t=e(n),y=e(f),h=e(r),z=e(s),v=i>0?`<span style="color: #b91c1c; font-weight: 800;">مديونية مستحقة: ${e(i.toLocaleString("en-US"))} ${t}</span>`:i<0?`<span style="color: #15803d; font-weight: 800;">رصيد دائن مقدّم: ${e(Math.abs(i).toLocaleString("en-US"))} ${t}</span>`:`<span style="color: #475569; font-weight: 800;">الرصيد خالص تماماً (0 ${t})</span>`,u=c.length===0?'<tr><td colspan="5" style="text-align: center; padding: 20px; color: #64748b;">لا توجد عمليات مسجلة في هذا الكشف</td></tr>':c.map((a,S)=>{let g="",w="-",p="-";if(a.entryType==="sale"){let $="";if(a.items)try{const b=typeof a.items=="string"?JSON.parse(a.items):a.items;Array.isArray(b)&&b.length>0&&($=b.map(x=>`${e(x.name||x.product_name)} (${e(x.quantity)} × ${e(x.price||x.price_at_sale||0)})`).join("، "))}catch{}g=`<strong>فاتورة مبيعات #${e(a.id||S+1)}</strong>`,$&&(g+=`<div style="font-size: 11px; color: #64748b; margin-top: 3px;">الأصناف: ${$}</div>`),w=`${e((a.total_amount||0).toLocaleString("en-US"))} ${t}`}else a.amount===0?g=e(a.notes||"ملاحظة إدارية"):a.type==="purchase"?(g=`<strong>زيادة مديونية</strong>${a.notes?` - ${e(a.notes)}`:""}`,w=`${e((a.amount||0).toLocaleString("en-US"))} ${t}`):(g=`<strong>سداد دفعة مالية</strong>${a.notes?` - ${e(a.notes)}`:""}`,p=`${e((a.amount||0).toLocaleString("en-US"))} ${t}`);return`
          <tr>
            <td style="text-align: center; width: 40px; font-weight: bold;">${S+1}</td>
            <td style="text-align: center; width: 140px; font-size: 11px; color: #475569;">${e(_(a.created_at))}</td>
            <td style="text-align: right;">${g}</td>
            <td style="text-align: center; font-weight: 800; font-family: monospace; color: #b91c1c; width: 110px;">${w}</td>
            <td style="text-align: center; font-weight: 800; font-family: monospace; color: #15803d; width: 110px;">${p}</td>
          </tr>
        `}).join(""),k=`
    <div style="max-width: 800px; margin: 0 auto;">
      <!-- Header -->
      <div style="border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <h1 style="font-size: 22px; font-weight: 900; color: #0f172a; margin-bottom: 4px;">${y}</h1>
          <p style="font-size: 13px; color: #475569; font-weight: bold;">كشف حساب عميل رسمي (${z})</p>
        </div>
        <div style="text-align: left; font-size: 11px; color: #64748b;">
          <p><strong>تاريخ الطباعة:</strong> ${e(m)}</p>
          ${h?`<p><strong>هاتف المتجر:</strong> ${h}</p>`:""}
        </div>
      </div>

      <!-- Customer Summary Box -->
      <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-size: 15px; font-weight: 900; color: #0f172a; margin-bottom: 2px;">
            العميل: ${e(o.name)}
          </div>
          <div style="font-size: 12px; color: #64748b;">
            رقم الهاتف: <strong>${e(o.phone||"غير مسجل")}</strong>
          </div>
        </div>
        <div style="text-align: left;">
          <div style="font-size: 11px; color: #64748b; margin-bottom: 2px;">حالة الرصيد الصافي:</div>
          <div style="font-size: 14px;">${v}</div>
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
          ${u}
        </tbody>
      </table>

      <!-- Summary Footer -->
      <div style="display: flex; justify-content: flex-end; margin-top: 20px;">
        <div style="width: 280px; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; background: #ffffff;">
          <div style="display: flex; justify-content: space-between; padding: 8px 12px; border-bottom: 1px solid #f1f5f9; font-size: 12px;">
            <span style="color: #64748b; font-weight: bold;">إجمالي المشتريات / المدين:</span>
            <span style="font-weight: 800; font-family: monospace;">${e((d.totalPurchased||0).toLocaleString("en-US"))} ${t}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 8px 12px; border-bottom: 1px solid #f1f5f9; font-size: 12px;">
            <span style="color: #64748b; font-weight: bold;">إجمالي المسدد / الدائن:</span>
            <span style="font-weight: 800; font-family: monospace; color: #15803d;">${e((d.totalPaid||0).toLocaleString("en-US"))} ${t}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 10px 12px; background: #f8fafc; font-size: 13px; font-weight: 900;">
            <span>الرصيد المتبقي المستحق:</span>
            <span style="font-family: monospace; color: ${i>0?"#b91c1c":i<0?"#15803d":"#0f172a"};">
              ${e(i.toLocaleString("en-US"))} ${t}
            </span>
          </div>
        </div>
      </div>

      <!-- Footer / Seal -->
      <div style="margin-top: 40px; padding-top: 15px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: #94a3b8;">
        <div>وثيقة حسابية رسمية صادرة من نظام ${y}</div>
        <div>صفحة 1 من 1</div>
      </div>
    </div>
  `;N(k,`كشف_حساب_${o.name}`)},U=l=>{const{sale:o,customerName:c,storeName:d="متجرنا",storePhone:f="",currency:r="ر.س"}=l;let n=[];try{n=typeof o.items=="string"?JSON.parse(o.items):o.items||[]}catch{n=[]}const s=c||o.customer_name||"زبون نقدي",m=o.id||"N/A",i=_(o.created_at||new Date),t=Number(o.total_amount)||0,y=o.paid_amount!==void 0?Number(o.paid_amount):o.payment_type==="cash"?t:0,h=t-y,z=e(d),v=e(f),u=e(r),k=e(s),a=e(m),S=e(i),g=n.length===0?'<tr><td colspan="4" style="text-align: center; padding: 10px; color: #64748b;">لا توجد أصناف</td></tr>':n.map((p,$)=>{const b=p.name||p.product_name||`صنف ${$+1}`,x=p.quantity||1,j=Number(p.price||p.price_at_sale||0),D=x*j;return`
          <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 6px 4px; text-align: right; font-weight: bold;">${e(b)}</td>
            <td style="padding: 6px 4px; text-align: center; font-family: monospace;">${e(x)}</td>
            <td style="padding: 6px 4px; text-align: center; font-family: monospace;">${e(j.toLocaleString("en-US"))}</td>
            <td style="padding: 6px 4px; text-align: left; font-family: monospace; font-weight: bold;">${e(D.toLocaleString("en-US"))}</td>
          </tr>
        `}).join(""),w=`
    <div style="max-width: 320px; margin: 0 auto; font-family: 'Cairo', Arial, sans-serif; direction: rtl; text-align: right; color: #0f172a; padding: 10px;">
      <!-- Store Header -->
      <div style="text-align: center; border-bottom: 2px dashed #0f172a; padding-bottom: 10px; margin-bottom: 12px;">
        <h2 style="font-size: 18px; font-weight: 900; margin-bottom: 2px;">${z}</h2>
        ${v?`<p style="font-size: 11px; color: #475569;">هاتف: ${v}</p>`:""}
        <p style="font-size: 12px; font-weight: bold; margin-top: 4px; background: #f1f5f9; display: inline-block; padding: 2px 10px; border-radius: 4px;">
          فاتورة مبيعات #${a}
        </p>
      </div>

      <!-- Info Meta -->
      <div style="font-size: 11px; margin-bottom: 12px; line-height: 1.6; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #64748b;">التاريخ:</span>
          <span style="font-weight: bold;">${S}</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #64748b;">الزبون:</span>
          <span style="font-weight: 900;">${k}</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #64748b;">طريقة الدفع:</span>
          <span style="font-weight: bold;">${o.payment_type==="cash"?"نقداً (كاش)":"آجل (دين)"}</span>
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
          ${g}
        </tbody>
      </table>

      <!-- Totals Box -->
      <div style="border-top: 2px solid #0f172a; padding-top: 8px; margin-bottom: 12px; font-size: 12px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 14px; font-weight: 900;">
          <span>الإجمالي النهائي:</span>
          <span style="font-family: monospace;">${e(t.toLocaleString("en-US"))} ${u}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px; color: #15803d; font-weight: bold;">
          <span>المبلغ المدفوع:</span>
          <span style="font-family: monospace;">${e(y.toLocaleString("en-US"))} ${u}</span>
        </div>
        ${h>0?`
          <div style="display: flex; justify-content: space-between; color: #b91c1c; font-weight: 900; background: #fef2f2; padding: 4px 6px; border-radius: 4px;">
            <span>المتبقي دَيْن:</span>
            <span style="font-family: monospace;">${e(h.toLocaleString("en-US"))} ${u}</span>
          </div>
        `:""}
      </div>

      ${o.notes?`
        <div style="font-size: 10px; color: #475569; background: #f8fafc; padding: 6px 8px; border-radius: 6px; margin-bottom: 12px; border: 1px solid #e2e8f0;">
          <strong>ملاحظات:</strong> ${e(o.notes)}
        </div>
      `:""}

      <!-- Footer Message -->
      <div style="text-align: center; font-size: 11px; color: #64748b; border-top: 1px dashed #cbd5e1; padding-top: 10px;">
        <p style="font-weight: bold; margin-bottom: 2px;">شكراً لتعاملكم معنا ونسعد بزيارتكم دائماً 🌹</p>
        <p style="font-size: 9px; color: #94a3b8;">تم الإصدار إلكترونياً</p>
      </div>
    </div>
  `;N(w,`فاتورة_${m}`)};export{P as a,N as e,U as p};
