/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-932c7012'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();

  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "manifest.webmanifest",
    "revision": "19c81fa7b8bc0167260e78c17501ee50"
  }, {
    "url": "manifest.json",
    "revision": "ff79d4a5e43d65b3b56d2ee6d9f42467"
  }, {
    "url": "index.html",
    "revision": "5a87999487bb7802d9a59bb4e559007f"
  }, {
    "url": "icon.svg",
    "revision": "00d4b7713fc05c8160de1d0418c900bf"
  }, {
    "url": "icon.png",
    "revision": "b40954c3aedfadda560e5bda16c2ca89"
  }, {
    "url": "icons/icon-512.png",
    "revision": "b40954c3aedfadda560e5bda16c2ca89"
  }, {
    "url": "icons/icon-192.png",
    "revision": "b40954c3aedfadda560e5bda16c2ca89"
  }, {
    "url": "icons/apple-touch-icon.png",
    "revision": "b40954c3aedfadda560e5bda16c2ca89"
  }, {
    "url": "fonts/fonts.css",
    "revision": "ce07fac6d34c18f670b20cd7ea97d8e8"
  }, {
    "url": "fonts/font_9.woff2",
    "revision": "3c577e3e44483c7aa38a883944ff6793"
  }, {
    "url": "fonts/font_8.woff2",
    "revision": "4c0c89d4620a664ecf7ad7cce9b81f04"
  }, {
    "url": "fonts/font_7.woff2",
    "revision": "bb99562a6788232db3c2b10595a81b9c"
  }, {
    "url": "fonts/font_6.woff2",
    "revision": "034ef8ba89c4746a0742971fdd8f9a2a"
  }, {
    "url": "fonts/font_5.woff2",
    "revision": "9e49303c70a55644c2a703d5bc75ef0f"
  }, {
    "url": "fonts/font_4.woff2",
    "revision": "b640f7cc591829e5c15f75cbce147288"
  }, {
    "url": "fonts/font_3.woff2",
    "revision": "2f4baa37acd59bb82deddd7e19072588"
  }, {
    "url": "fonts/font_22.woff2",
    "revision": "225bec38cef74d1d52c7820c330b70cd"
  }, {
    "url": "fonts/font_21.woff2",
    "revision": "d43bdaf8c4b964042d4dfc36afd8db59"
  }, {
    "url": "fonts/font_20.woff2",
    "revision": "8919692b60d10a862ed1013967a66fea"
  }, {
    "url": "fonts/font_2.woff2",
    "revision": "19ca2417ce10dc2c51841e3982076e6f"
  }, {
    "url": "fonts/font_19.woff2",
    "revision": "4a4c2fbb8107b87c4ca7efc5af4b915d"
  }, {
    "url": "fonts/font_18.woff2",
    "revision": "3c9597566d23234e05dc818314188491"
  }, {
    "url": "fonts/font_17.woff2",
    "revision": "2ef88f3a969dc5395f2dca66e6259630"
  }, {
    "url": "fonts/font_16.woff2",
    "revision": "4d90a59cb1819bdd41f970549ab90a16"
  }, {
    "url": "fonts/font_15.woff2",
    "revision": "4c5c0287a8138f758681dacfc6372183"
  }, {
    "url": "fonts/font_14.woff2",
    "revision": "3d88475e0c28c2b6e362201a78e01dbb"
  }, {
    "url": "fonts/font_13.woff2",
    "revision": "35cc62ea9b6fb81feec20df945383dbc"
  }, {
    "url": "fonts/font_12.woff2",
    "revision": "bfb9ffaad3d9b4368a6b496e5274212b"
  }, {
    "url": "fonts/font_11.woff2",
    "revision": "8b9cb606b1961f68b460c89ef8a5e4fe"
  }, {
    "url": "fonts/font_10.woff2",
    "revision": "6d1c9ee88b97ac7d6a586ab755d563fa"
  }, {
    "url": "fonts/font_1.woff2",
    "revision": "72fc5452fa477d3831af7c78736adabc"
  }, {
    "url": "assets/xlsx-CkFp8p6R.js",
    "revision": null
  }, {
    "url": "assets/vendor-IUG7u1zV.js",
    "revision": null
  }, {
    "url": "assets/vectorEngine-FGZKFg6_.js",
    "revision": null
  }, {
    "url": "assets/trainingManager-ZYg-SRd9.js",
    "revision": null
  }, {
    "url": "assets/qr-scanner-CgynIvtM.js",
    "revision": null
  }, {
    "url": "assets/printUtils-CQMxuiAf.js",
    "revision": null
  }, {
    "url": "assets/pdf-export-BZgaw7z5.js",
    "revision": null
  }, {
    "url": "assets/noteFormatting-BO1ftIBm.js",
    "revision": null
  }, {
    "url": "assets/motion-CJeeRWTN.js",
    "revision": null
  }, {
    "url": "assets/math-engine-BjxkXGjk.js",
    "revision": null
  }, {
    "url": "assets/index-DE6l_z3y.css",
    "revision": null
  }, {
    "url": "assets/index-CY6KwCZ5.js",
    "revision": null
  }, {
    "url": "assets/index-CTpyHdyC.js",
    "revision": null
  }, {
    "url": "assets/index-C3IYLITA.js",
    "revision": null
  }, {
    "url": "assets/icons-npWXgGdy.js",
    "revision": null
  }, {
    "url": "assets/firebase-C4E-gI7f.js",
    "revision": null
  }, {
    "url": "assets/excelSync-CMSrnfwU.js",
    "revision": null
  }, {
    "url": "assets/encryptedBackup-CPk8B2E6.js",
    "revision": null
  }, {
    "url": "assets/db-D8rY7Uk4.js",
    "revision": null
  }, {
    "url": "assets/dataSanitizer-Dbk9yU-3.js",
    "revision": null
  }, {
    "url": "assets/charts-CZQdZCJY.js",
    "revision": null
  }, {
    "url": "assets/WithdrawModal-C_rmb6J0.js",
    "revision": null
  }, {
    "url": "assets/VoucherModal-CvocO3Eq.js",
    "revision": null
  }, {
    "url": "assets/VoucherCenterModal-DDtB4gjD.js",
    "revision": null
  }, {
    "url": "assets/VisualModelsExtension-MpK-8ww9.js",
    "revision": null
  }, {
    "url": "assets/SuppliersView-fGx7U54h.js",
    "revision": null
  }, {
    "url": "assets/SupplierSummaryModal-C6yh7s-h.js",
    "revision": null
  }, {
    "url": "assets/SupplierPaymentModal-NS45r5tL.js",
    "revision": null
  }, {
    "url": "assets/SupplierPaymentDetailsModal-CtfGNx4E.js",
    "revision": null
  }, {
    "url": "assets/SupplierDetailsModal-BBtyUw2j.js",
    "revision": null
  }, {
    "url": "assets/StockTransferModal-v3yh9xJv.js",
    "revision": null
  }, {
    "url": "assets/SmartImport-DVAXJRF_.js",
    "revision": null
  }, {
    "url": "assets/SmartAnalytics-DeJcbQeD.js",
    "revision": null
  }, {
    "url": "assets/SmartAdvisorModal-D-ugETrA.js",
    "revision": null
  }, {
    "url": "assets/SettleModal-C2uqpq3k.js",
    "revision": null
  }, {
    "url": "assets/SettingsView-BclJ3sxP.js",
    "revision": null
  }, {
    "url": "assets/SecurityTeamView-wgug4o82.js",
    "revision": null
  }, {
    "url": "assets/SecureBackupModal-fkHGYoNQ.js",
    "revision": null
  }, {
    "url": "assets/SalesSummaryModal-BBaIm4MY.js",
    "revision": null
  }, {
    "url": "assets/ReceiptModal-CEUcemxc.js",
    "revision": null
  }, {
    "url": "assets/ProfitSummaryModal-4oxJJ-1Q.js",
    "revision": null
  }, {
    "url": "assets/ProductsView-3ZrYd7n2.js",
    "revision": null
  }, {
    "url": "assets/PosView-ETrbl1Aq.js",
    "revision": null
  }, {
    "url": "assets/PinVerificationModal-CZvg-7l2.js",
    "revision": null
  }, {
    "url": "assets/OwnerDashboardModal-WkUQvdKl.js",
    "revision": null
  }, {
    "url": "assets/NotesView-BGNYFWsA.js",
    "revision": null
  }, {
    "url": "assets/NoteDetailsModal-Cut6tMxU.js",
    "revision": null
  }, {
    "url": "assets/MonthlySalesDetailsModal-DgGCBem_.js",
    "revision": null
  }, {
    "url": "assets/InventoryDetailsModal-9q8RYxne.js",
    "revision": null
  }, {
    "url": "assets/InstallAppModal-B0BUoHH9.js",
    "revision": null
  }, {
    "url": "assets/HistoryView-DJV04DGh.js",
    "revision": null
  }, {
    "url": "assets/GoogleAccountModal-DHHKgDEp.js",
    "revision": null
  }, {
    "url": "assets/ExpensesModal-DbZrG_lg.js",
    "revision": null
  }, {
    "url": "assets/ExcelSyncCenterModal-D5JLcBt9.js",
    "revision": null
  }, {
    "url": "assets/EditProductModal-DSmSa883.js",
    "revision": null
  }, {
    "url": "assets/EditCustomerModal-CZzeoaT7.js",
    "revision": null
  }, {
    "url": "assets/DecryptBackupModal-D9j_E8Pm.js",
    "revision": null
  }, {
    "url": "assets/DataAuditReportModal-DOgov8Z3.js",
    "revision": null
  }, {
    "url": "assets/DashboardView-Bi5GIOzy.js",
    "revision": null
  }, {
    "url": "assets/DailyLogModal-BiEXg3AH.js",
    "revision": null
  }, {
    "url": "assets/CustomersView-B53OqtdF.js",
    "revision": null
  }, {
    "url": "assets/CustomerStatementPrintModal-w1AH6Hqf.js",
    "revision": null
  }, {
    "url": "assets/CustomerReceivablesModal-K9k6o60E.js",
    "revision": null
  }, {
    "url": "assets/CustomerPaymentModal-BQftzURI.js",
    "revision": null
  }, {
    "url": "assets/CustomerDetailsModal-Dt4xjExO.js",
    "revision": null
  }, {
    "url": "assets/CustomerAdjustmentModal-Cq_Bi3R6.js",
    "revision": null
  }, {
    "url": "assets/CashBoxManagerModal-CwbsFJTm.js",
    "revision": null
  }, {
    "url": "assets/Card-C8miA_5j.js",
    "revision": null
  }, {
    "url": "assets/BarcodeScanner-DJGvporW.js",
    "revision": null
  }, {
    "url": "assets/BackupOptionsModal-BkAcgiYb.js",
    "revision": null
  }, {
    "url": "assets/ApprovalInboxModal-CI59JDwX.js",
    "revision": null
  }, {
    "url": "assets/AnomalyReviewModal-b8vJlS9s.js",
    "revision": null
  }, {
    "url": "assets/AddSupplierModal-Df-z2rdl.js",
    "revision": null
  }, {
    "url": "assets/AddProductModal-mk16Wu59.js",
    "revision": null
  }, {
    "url": "assets/AddNoteModal-CCl5OG13.js",
    "revision": null
  }, {
    "url": "assets/AddCustomerModal-CHnaNJC_.js",
    "revision": null
  }, {
    "url": "icon.png",
    "revision": "b40954c3aedfadda560e5bda16c2ca89"
  }, {
    "url": "icon.svg",
    "revision": "00d4b7713fc05c8160de1d0418c900bf"
  }, {
    "url": "manifest.json",
    "revision": "ff79d4a5e43d65b3b56d2ee6d9f42467"
  }, {
    "url": "fonts/fonts.css",
    "revision": "ce07fac6d34c18f670b20cd7ea97d8e8"
  }, {
    "url": "icons/apple-touch-icon.png",
    "revision": "b40954c3aedfadda560e5bda16c2ca89"
  }, {
    "url": "icons/icon-192.png",
    "revision": "b40954c3aedfadda560e5bda16c2ca89"
  }, {
    "url": "icons/icon-512.png",
    "revision": "b40954c3aedfadda560e5bda16c2ca89"
  }, {
    "url": "manifest.webmanifest",
    "revision": "19c81fa7b8bc0167260e78c17501ee50"
  }], {
    "ignoreURLParametersMatching": [/.*/]
  });
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    allowlist: [/^(?!\/__).*/],
    denylist: [/\.apk$/i, /.*\.apk.*/i, /\/version\.json/i, /^\/api\/.*/, /^https?:\/\/github\.com\/.*/i, /^https?:\/\/.*githubusercontent\.com\/.*/i]
  }));
  workbox.registerRoute(({
    url
  }) => url.pathname.endsWith("/version.json"), new workbox.NetworkOnly(), 'GET');
  workbox.registerRoute(({
    request,
    url
  }) => url.origin === self.location.origin && (request.destination === "script" || request.destination === "style" || request.destination === "worker" || url.pathname.startsWith("/assets/")), new workbox.StaleWhileRevalidate({
    "cacheName": "app-assets-cache",
    plugins: [new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(({
    request,
    url
  }) => url.origin === self.location.origin && (request.destination === "font" || url.pathname.startsWith("/fonts/") || url.pathname.endsWith(".woff2") || url.pathname.endsWith(".woff") || url.pathname.endsWith(".ttf")), new workbox.CacheFirst({
    "cacheName": "app-local-fonts",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 50,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(({
    request,
    url
  }) => url.origin === self.location.origin && (request.destination === "image" || url.pathname.startsWith("/icons/") || url.pathname.endsWith(".png") || url.pathname.endsWith(".svg") || url.pathname.endsWith(".ico")), new workbox.CacheFirst({
    "cacheName": "app-images-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 100,
      maxAgeSeconds: 5184000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
