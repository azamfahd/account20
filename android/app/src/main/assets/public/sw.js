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
    "revision": "156f18aeba9905c43e905b7dbc7cc41c"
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
    "url": "assets/vectorEngine-4BMuqmAU.js",
    "revision": null
  }, {
    "url": "assets/trainingManager-8SEdL02D.js",
    "revision": null
  }, {
    "url": "assets/qr-scanner-CgynIvtM.js",
    "revision": null
  }, {
    "url": "assets/printUtils-DN-kEY5w.js",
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
    "url": "assets/index-DTUVwPNi.js",
    "revision": null
  }, {
    "url": "assets/index-DE6l_z3y.css",
    "revision": null
  }, {
    "url": "assets/index-C_ASTj9o.js",
    "revision": null
  }, {
    "url": "assets/index-BD0OxfQC.js",
    "revision": null
  }, {
    "url": "assets/icons-npWXgGdy.js",
    "revision": null
  }, {
    "url": "assets/firebase-C4E-gI7f.js",
    "revision": null
  }, {
    "url": "assets/excelSync-C2-CnNey.js",
    "revision": null
  }, {
    "url": "assets/encryptedBackup-md3Z6RBV.js",
    "revision": null
  }, {
    "url": "assets/db-D8rY7Uk4.js",
    "revision": null
  }, {
    "url": "assets/dataSanitizer-DETAVw49.js",
    "revision": null
  }, {
    "url": "assets/charts-CZQdZCJY.js",
    "revision": null
  }, {
    "url": "assets/WithdrawModal-COsAiuCj.js",
    "revision": null
  }, {
    "url": "assets/VoucherModal-f7X5lD-x.js",
    "revision": null
  }, {
    "url": "assets/VoucherCenterModal-BMCCGhVB.js",
    "revision": null
  }, {
    "url": "assets/VisualModelsExtension-MpK-8ww9.js",
    "revision": null
  }, {
    "url": "assets/SuppliersView-C4vn881R.js",
    "revision": null
  }, {
    "url": "assets/SupplierSummaryModal-B7k7SYxm.js",
    "revision": null
  }, {
    "url": "assets/SupplierPaymentModal-CTRV48KP.js",
    "revision": null
  }, {
    "url": "assets/SupplierPaymentDetailsModal-B2ZszvHx.js",
    "revision": null
  }, {
    "url": "assets/SupplierDetailsModal-CJqtuyju.js",
    "revision": null
  }, {
    "url": "assets/StockTransferModal-C3jXzDwC.js",
    "revision": null
  }, {
    "url": "assets/SmartImport-CMOMuUHi.js",
    "revision": null
  }, {
    "url": "assets/SmartAnalytics-BKvdGTSu.js",
    "revision": null
  }, {
    "url": "assets/SmartAdvisorModal-Ctt-CMCg.js",
    "revision": null
  }, {
    "url": "assets/SettleModal-Dztd01Q3.js",
    "revision": null
  }, {
    "url": "assets/SettingsView-CapD7vaD.js",
    "revision": null
  }, {
    "url": "assets/SecurityTeamView-CfApWNuc.js",
    "revision": null
  }, {
    "url": "assets/SecureBackupModal-CrEEInd8.js",
    "revision": null
  }, {
    "url": "assets/SalesSummaryModal-CM1FMMEh.js",
    "revision": null
  }, {
    "url": "assets/ReceiptModal-ptXNF0pb.js",
    "revision": null
  }, {
    "url": "assets/ProfitSummaryModal-DwXdTAvt.js",
    "revision": null
  }, {
    "url": "assets/ProductsView-D7pljAGP.js",
    "revision": null
  }, {
    "url": "assets/PosView-D6hRSZYc.js",
    "revision": null
  }, {
    "url": "assets/PinVerificationModal-CPuhuSEB.js",
    "revision": null
  }, {
    "url": "assets/OwnerDashboardModal-PgzMfaBr.js",
    "revision": null
  }, {
    "url": "assets/NotesView-C1F0u6H-.js",
    "revision": null
  }, {
    "url": "assets/NoteDetailsModal-COFQlhIV.js",
    "revision": null
  }, {
    "url": "assets/MonthlySalesDetailsModal-BoJDSKEj.js",
    "revision": null
  }, {
    "url": "assets/InventoryDetailsModal-BRK2wAVa.js",
    "revision": null
  }, {
    "url": "assets/InstallAppModal-CCGFJhKb.js",
    "revision": null
  }, {
    "url": "assets/HistoryView-DJV04DGh.js",
    "revision": null
  }, {
    "url": "assets/GoogleAccountModal-oMBgIFHG.js",
    "revision": null
  }, {
    "url": "assets/ExpensesModal-DlKtPtVE.js",
    "revision": null
  }, {
    "url": "assets/ExcelSyncCenterModal-D9QZtdl0.js",
    "revision": null
  }, {
    "url": "assets/EditProductModal-DSmSa883.js",
    "revision": null
  }, {
    "url": "assets/EditCustomerModal-Cm1Wq7VU.js",
    "revision": null
  }, {
    "url": "assets/DecryptBackupModal-BQox9dsS.js",
    "revision": null
  }, {
    "url": "assets/DataAuditReportModal-bPdwykXG.js",
    "revision": null
  }, {
    "url": "assets/DashboardView-UFWCm2kl.js",
    "revision": null
  }, {
    "url": "assets/DailyLogModal-89WWlfA9.js",
    "revision": null
  }, {
    "url": "assets/CustomersView-DFsDotAG.js",
    "revision": null
  }, {
    "url": "assets/CustomerStatementPrintModal-Bt-sPc9N.js",
    "revision": null
  }, {
    "url": "assets/CustomerReceivablesModal-g-Dd8V5a.js",
    "revision": null
  }, {
    "url": "assets/CustomerPaymentModal-BDrJtowf.js",
    "revision": null
  }, {
    "url": "assets/CustomerDetailsModal-BETVZL38.js",
    "revision": null
  }, {
    "url": "assets/CustomerAdjustmentModal-DlG8ajYv.js",
    "revision": null
  }, {
    "url": "assets/CashBoxManagerModal-QSPDy8ab.js",
    "revision": null
  }, {
    "url": "assets/Card-C8miA_5j.js",
    "revision": null
  }, {
    "url": "assets/BarcodeScanner-DJGvporW.js",
    "revision": null
  }, {
    "url": "assets/BackupOptionsModal-Bnw5e-qj.js",
    "revision": null
  }, {
    "url": "assets/ApprovalInboxModal-CI59JDwX.js",
    "revision": null
  }, {
    "url": "assets/AnomalyReviewModal-C0OBdAPE.js",
    "revision": null
  }, {
    "url": "assets/AddSupplierModal-DYlQMPiG.js",
    "revision": null
  }, {
    "url": "assets/AddProductModal-mk16Wu59.js",
    "revision": null
  }, {
    "url": "assets/AddNoteModal-CCl5OG13.js",
    "revision": null
  }, {
    "url": "assets/AddCustomerModal-D40RjrJS.js",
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
