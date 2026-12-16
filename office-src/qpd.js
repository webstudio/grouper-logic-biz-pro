/* ================= QuotePro – document designs (certificate, inspection report, service report) ================= */
(function () {
'use strict';
const X = window.QPX; if (!X) return;
const { esc, $, $$, toast, download, fdate } = X;
const S = () => X.S;
const co = (id) => X.co(id) || S().companies[0];
const num = (v) => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; };

const DESIGNS = {
  cert: [['classic', 'Classic', 'Boxed table form'], ['elegant', 'Elegant', 'Framed certificate with seal'], ['modern', 'Modern', 'Colour header & cards'], ['minimal', 'Minimal', 'Clean lines, lots of white']],
  insp: [['professional', 'Professional', 'Header & footer on every page, photo cards'], ['executive', 'Executive', 'Dark green bands, full-width cover'], ['classic', 'Classic', 'Bordered pages'], ['modern', 'Modern', 'Rounded, colour accents'], ['corporate', 'Corporate', 'Header band on every page'], ['minimal', 'Minimal', 'Light, editorial']],
  psr: [['classic', 'Classic', 'Same as the paper form'], ['modern', 'Modern', 'Colour header & selected items'], ['corporate', 'Corporate', 'Numbered sections, tick grids'], ['minimal', 'Minimal', 'Only what was done']]
};
const defaults = () => { const s = S().settings; s.designs = s.designs || {}; return s.designs; };
const designOf = (kind, o) => (o && o.design) || defaults()[kind] || (kind === 'insp' ? 'professional' : 'classic');

/* ---------- styles ---------- */
const css = document.createElement('style'); css.id = 'qpdCss';
css.textContent = `
.qpd-pick{display:flex;gap:8px;flex-wrap:wrap;align-items:stretch}
.qpd-pick button{flex:1;min-width:120px;border:1.5px solid var(--line);background:#fff;border-radius:10px;padding:8px 10px;text-align:left;cursor:pointer;font:inherit}
.qpd-pick button b{display:block;font-size:13px}.qpd-pick button small{color:var(--mut);font-size:11px}
.qpd-pick button.on{border-color:var(--g);background:var(--g2);box-shadow:0 0 0 2px var(--g2)}
.qpd-bar{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:12px}
.qpd-bar .h{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-weight:700;font-size:13px}
.qpd-bar .h a{font-weight:600;font-size:12px;color:var(--g);cursor:pointer}

/* ---- shared A4 page ---- */
.dz{width:210mm;min-height:297mm;background:#fff;color:#1c3026;font-family:'Segoe UI',Inter,Arial,Helvetica,sans-serif;font-size:9.6pt;box-sizing:border-box;position:relative;overflow:hidden;line-height:1.4}
.dz *{box-sizing:border-box}
.dz table{border-collapse:collapse;width:100%}
.dz .ar{font-family:'Segoe UI','Noto Naskh Arabic','Geeza Pro',Tahoma,Arial,sans-serif;direction:rtl}


/* ===== INSPECTION: extra blocks (only the Professional / Executive layouts show them) ===== */
.ipx-hd,.ipx-ft,.ipx-cv,.ipx-ph,.ipx-sg{display:none}
/* layout thumbnails on the design buttons */
.qpd-th{display:block;width:100%;height:58px;border-radius:5px;border:1px solid #d9ddda;background:#fff;margin-bottom:6px;position:relative;overflow:hidden}
.qpd-th em{position:absolute;display:block}
.th-professional em:nth-child(1){left:0;right:0;top:0;height:9px;border-bottom:2px solid #006938;background:#fff}
.th-professional em:nth-child(2){left:8%;top:15px;width:40%;height:5px;background:#006938;border-radius:2px}
.th-professional em:nth-child(3){left:8%;right:8%;top:25px;height:20px;background:linear-gradient(90deg,#dfe7e2 0 48%,transparent 48% 52%,#dfe7e2 52%);border-radius:3px;border-bottom:2px solid #006938}
.th-professional em:nth-child(4){left:8%;right:8%;bottom:4px;height:2px;background:#c6c9cc}
.th-executive em:nth-child(1){left:0;right:0;top:0;height:12px;background:#0b3d22;border-bottom:2px solid #c6c9cc}
.th-executive em:nth-child(2){left:8%;right:8%;top:18px;height:6px;background:#0b3d22;border-left:3px solid #c6c9cc}
.th-executive em:nth-child(3){left:8%;right:8%;top:28px;height:18px;background:linear-gradient(90deg,#e3e7e5 0 48%,transparent 48% 52%,#e3e7e5 52%)}
.th-executive em:nth-child(4){left:0;right:0;bottom:0;height:6px;background:#eef0ef}
.th-classic{border:1px solid #333!important}.th-classic em:nth-child(1){left:10%;right:10%;top:6px;height:10px;background:#70ad47}.th-classic em:nth-child(2){left:10%;right:10%;top:20px;height:22px;border:1px solid #555}.th-classic em:nth-child(3){left:10%;bottom:5px;width:10px;height:10px;border-radius:50%;background:#006938}
.th-modern em:nth-child(1){left:0;right:0;top:0;height:4px;background:#006938}.th-modern em:nth-child(2){left:10%;right:10%;top:10px;height:12px;background:#70ad47;border-radius:4px}.th-modern em:nth-child(3){left:10%;right:10%;top:26px;height:20px;background:#eef2ef;border-radius:4px}
.th-corporate em:nth-child(1){left:0;right:0;top:0;height:8px;background:#006938}.th-corporate em:nth-child(2){left:10%;top:14px;width:50%;height:8px;border-left:3px solid #c6c9cc;background:#006938}.th-corporate em:nth-child(3){left:10%;right:10%;top:28px;height:2px;background:#006938}
.th-minimal em:nth-child(1){left:12%;top:12px;width:55%;height:5px;background:#333}.th-minimal em:nth-child(2){left:12%;top:20px;width:55%;height:1px;background:#006938}.th-minimal em:nth-child(3){left:12%;right:12%;top:27px;height:20px;background:#f1f3f2}

/* ===== INSPECTION: Professional ===== */
.ipt-professional .ip-pg,.ipt-executive .ip-pg{padding:0;font-family:'Segoe UI',Inter,Arial,sans-serif;color:#1f2a24;font-size:10.4pt}
.ipt-professional .ip-pg .in,.ipt-executive .ip-pg .in{border:0;padding:0 15mm;display:flex;flex-direction:column}
.ipt-professional .ip-pg .ft,.ipt-executive .ip-pg .ft,.ipt-professional .ip-cv,.ipt-professional .ip-cvimg,.ipt-professional .ip-sub,.ipt-professional .ip-ph,.ipt-professional .ip-sg,.ipt-executive .ip-cv,.ipt-executive .ip-cvimg,.ipt-executive .ip-sub,.ipt-executive .ip-ph,.ipt-executive .ip-sg{display:none}
.ipt-professional .ipx-hd,.ipt-executive .ipx-hd{display:flex;justify-content:space-between;align-items:center;gap:6mm}
.ipt-professional .ipx-hd{padding:8mm 0 3.5mm;border-bottom:.7mm solid var(--ipc);margin-bottom:6mm}
.ipx-hd .l{display:flex;gap:3mm;align-items:center}.ipx-hd img{width:13mm;height:13mm;object-fit:contain}
.ipx-hd b{display:block;font-size:10.5pt}.ipx-hd small{display:block;font-size:7.6pt;color:#6b7378;line-height:1.35}.ipx-hd .r{text-align:right}
.ipt-professional .ipx-hd .l b{color:var(--ipc)}
.ipt-professional .ipx-ft,.ipt-executive .ipx-ft{display:flex;justify-content:space-between;gap:4mm;font-size:7.6pt;color:#6b7378;padding:3mm 0 7mm;border-top:.3mm solid #d9ddda;margin-top:5mm}
.ipt-professional .ipx-ft span:last-child,.ipt-executive .ipx-ft span:last-child{font-weight:700;color:#1f2a24}
/* cover */
.ipt-professional .ip-pg.cvpg .in,.ipt-executive .ip-pg.cvpg .in{padding:0}
.ipt-professional .ipx-cv,.ipt-executive .ipx-cv{display:flex;flex-direction:column;min-height:297mm}
.ipx-cv .top{display:flex;align-items:center;gap:4mm;padding:10mm 15mm}
.ipx-cv .top img{width:19mm;height:19mm;object-fit:contain;background:#fff;border-radius:50%;padding:.8mm}.ipx-cv .top img.cl{margin-left:auto;border-radius:2mm}
.ipx-cv .top b{display:block;font-size:14pt}.ipx-cv .top small{display:block;font-size:8.4pt;margin-top:.6mm}
.ipx-cv .ttl{padding:16mm 15mm 8mm}
.ipx-cv .k{display:inline-block;font-weight:700;font-size:8.6pt;letter-spacing:1.4px;text-transform:uppercase;padding:1.4mm 4mm;border-radius:10mm}
.ipx-cv h1{font-size:31pt;margin:5mm 0 3mm;font-weight:800;letter-spacing:-.4px;line-height:1.1}
.ipx-cv h2{font-size:15pt;font-weight:600;margin:0;color:#3d4642;line-height:1.3}.ipx-cv h2 small{display:block;font-size:11pt;font-weight:400;color:#7a8086;margin-top:1mm}
.ipx-cv .img{height:104mm;overflow:hidden;background:#eef2ef;display:flex;align-items:center;justify-content:center;color:#9aa19c}.ipx-cv .img img{width:100%;height:100%;object-fit:cover}
.ipx-cv .meta{display:grid;grid-template-columns:1fr 1fr;margin:8mm 15mm 0}
.ipx-cv .meta div{padding:3.4mm 0;border-bottom:.3mm solid #e1e5e2}.ipx-cv .meta small{display:block;font-size:7.2pt;text-transform:uppercase;letter-spacing:.9px;color:#8a8f94;margin-bottom:.6mm}.ipx-cv .meta b{font-size:10.6pt}
.ipx-cv .band{margin-top:auto;height:9mm}
.ipt-professional .ipx-cv .top{background:var(--ipc);color:#fff}.ipt-professional .ipx-cv .top small{opacity:.85}
.ipt-professional .ipx-cv .k{background:#e3f3ea;color:var(--ipc)}.ipt-professional .ipx-cv h1{color:#1f2a24}
.ipt-professional .ipx-cv .img{margin:0 15mm;border-radius:3mm}
.ipt-professional .ipx-cv .meta{border-top:.7mm solid var(--ipc)}
.ipt-professional .ipx-cv .band{background:linear-gradient(90deg,var(--ipc) 0 72%,#c6c9cc 72%)}
.ipt-professional .ip-pg.cvpg,.ipt-executive .ip-pg.cvpg{height:297mm;overflow:hidden}
.ipt-professional .cvpg .body>:not(.ipx-cv),.ipt-executive .cvpg .body>:not(.ipx-cv){display:none!important}
.ipt-professional .cvpg .body,.ipt-executive .cvpg .body{padding:0!important;margin:0!important}
.ipt-professional .ipx-cv,.ipt-executive .ipx-cv{height:297mm;min-height:0!important;box-sizing:border-box}
/* body */
.ipt-professional .ip-info{border-collapse:separate;border-spacing:0;border:.3mm solid #d9ddda;border-radius:2.6mm;overflow:hidden;font-size:9.8pt;font-weight:600;margin-bottom:7mm}
.ipt-professional .ip-info td{border:0;border-bottom:.3mm solid #e6e9e7;padding:2.6mm 3.4mm;background:#fff}.ipt-professional .ip-info td+td{border-left:.3mm solid #e6e9e7}
.ipt-professional .ip-info tr:nth-child(odd) td{background:#f6f9f7}.ipt-professional .ip-info tr:last-child td{border-bottom:0}
.ipt-professional .ip-info td span{font-size:7.2pt;text-transform:uppercase;letter-spacing:.6px;color:var(--ipc);font-weight:700;margin-bottom:1mm}
.ipt-professional .ip-bar{background:transparent!important;color:#1f2a24;font-size:13.5pt;font-weight:800;padding:0 0 2mm;margin:6mm 0 3.5mm;border-bottom:.35mm solid #d9ddda;display:flex;align-items:center;gap:3mm}
.ipt-professional .ip-bar:before{content:'';width:2.6mm;height:6.4mm;background:var(--ipc);border-radius:.8mm;flex:none}
.ipt-professional .ip-h{color:var(--ipc);font-size:9.8pt;text-transform:uppercase;letter-spacing:.7px;margin:4.5mm 0 1.4mm}
.ipt-professional .ip-t{line-height:1.7;padding-left:0;color:#303833}
/* photos */
.ipt-professional .ipx-ph,.ipt-executive .ipx-ph{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
.ipx-ph figure{margin:0;border:.3mm solid #dfe3e0;border-radius:2.6mm;overflow:hidden;background:#fff;break-inside:avoid}
.ipx-ph figure div{height:80mm;background:#eef2ef}.ipx-ph figure img{width:100%;height:100%;object-fit:cover;display:block}
.ipx-ph figcaption{padding:2.6mm 3mm;font-size:8.8pt;display:flex;gap:2.4mm;align-items:center;line-height:1.35}
.ipx-ph figcaption b{border-radius:50%;width:5.6mm;height:5.6mm;display:inline-flex;align-items:center;justify-content:center;font-size:7.4pt;flex:none}
.ipt-professional .ipx-ph figcaption{border-top:.7mm solid var(--ipc)}.ipt-professional .ipx-ph figcaption b{background:var(--ipc);color:#fff}
/* sign-off */
.ipt-professional .ipx-sg,.ipt-executive .ipx-sg{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-top:8mm}
.ipx-sg .c{border:.3mm solid #d9ddda;border-radius:2.6mm;padding:5mm}.ipx-sg h4{margin:0 0 3mm;font-size:10pt}
.ipx-sg .s{height:24mm;border-bottom:.3mm dashed #9aa19c;display:flex;align-items:flex-end;justify-content:center;margin-bottom:3mm}.ipx-sg .s img{max-height:22mm;max-width:100%}
.ipx-sg table td{padding:1.2mm 0;font-size:9.4pt;font-weight:600}.ipx-sg table td:first-child{color:#8a8f94;width:24mm;font-weight:400}
.ipt-professional .ipx-sg h4{color:var(--ipc)}

/* ===== INSPECTION: Executive ===== */
.ipt-executive .ipx-hd{margin:0 -15mm 7mm;padding:5mm 15mm;background:#0b3d22;color:#fff;border-bottom:1.4mm solid #c6c9cc}
.ipt-executive .ipx-hd img{background:#fff;border-radius:50%;padding:.5mm}.ipt-executive .ipx-hd small{color:#c6c9cc}
.ipt-executive .ipx-ft{border-top:0;background:#f1f3f2;margin:5mm -15mm 0;padding:3mm 15mm 6mm}
.ipt-executive .ipx-cv .top{background:#0b3d22;color:#fff;border-bottom:1.6mm solid #c6c9cc}.ipt-executive .ipx-cv .top small{color:#c6c9cc}
.ipt-executive .ipx-cv .k{background:#0b3d22;color:#fff}
.ipt-executive .ipx-cv h1{font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:33pt;color:#0b3d22}
.ipt-executive .ipx-cv .img{height:112mm}
.ipt-executive .ipx-cv .meta{grid-template-columns:repeat(4,1fr);margin:0;background:#0b3d22;color:#fff;padding:5mm 15mm;gap:4mm}
.ipt-executive .ipx-cv .meta div{border:0;padding:0}.ipt-executive .ipx-cv .meta small{color:#c6c9cc}.ipt-executive .ipx-cv .meta b{font-size:9.6pt}
.ipt-executive .ipx-cv .band{background:#c6c9cc;height:5mm}
.ipt-executive .ip-info{border-collapse:collapse;font-size:9.8pt;font-weight:600;margin-bottom:7mm}
.ipt-executive .ip-info td{border:.3mm solid #d9ddda;padding:2.6mm 3.4mm}.ipt-executive .ip-info td span{font-size:7.2pt;text-transform:uppercase;letter-spacing:.6px;color:#5f666d;font-weight:700;margin-bottom:1mm}
.ipt-executive .ip-bar{background:#0b3d22!important;color:#fff;border-left:2.6mm solid #c6c9cc;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:13pt;letter-spacing:.3px;padding:2.6mm 4mm;margin:6mm 0 3.5mm}
.ipt-executive .ip-h{color:#0b3d22;font-family:Georgia,'Times New Roman',serif;font-size:11pt;margin:4.5mm 0 1.4mm;border-bottom:.3mm solid #e1e5e2;padding-bottom:1mm}
.ipt-executive .ip-t{line-height:1.7;padding-left:0;color:#303833}
.ipt-executive .ipx-ph figure{border-radius:0;border-color:#c6c9cc}.ipt-executive .ipx-ph figcaption{background:#0b3d22;color:#fff}.ipt-executive .ipx-ph figcaption b{background:#c6c9cc;color:#0b3d22}
.ipt-executive .ipx-sg .c{border-radius:0;border-top:1.4mm solid #0b3d22}.ipt-executive .ipx-sg h4{color:#0b3d22;font-family:Georgia,serif;font-weight:400;font-size:11.5pt}

/* ===== CERT: elegant ===== */
.dz-el{padding:9mm}
.dz-el .fr{border:1.6mm solid var(--cc);padding:1.2mm;min-height:279mm;display:flex}
.dz-el .fi{border:.4mm solid var(--ca);flex:1;padding:8mm 11mm 8mm;display:flex;flex-direction:column;position:relative}
.dz-el .fi:before,.dz-el .fi:after{content:'';position:absolute;width:12mm;height:12mm;border:.6mm solid var(--ca)}
.dz-el .fi:before{left:2mm;top:2mm;border-right:0;border-bottom:0}.dz-el .fi:after{right:2mm;bottom:2mm;border-left:0;border-top:0}
.dz-el .ztop{text-align:center}
.dz-el .ztop img{width:20mm;height:20mm;object-fit:contain}
.dz-el .cn{font-size:15pt;font-weight:800;color:var(--cc);letter-spacing:.4px;margin-top:1.5mm}
.dz-el .tg{font-size:8.6pt;color:#6b7684;letter-spacing:.6px;text-transform:uppercase;margin-top:.6mm}
.dz-el .ttl{text-align:center;margin:6mm 0 2mm}
.dz-el .ttl h1{font-family:Georgia,'Times New Roman',serif;font-size:31pt;font-weight:400;letter-spacing:5px;margin:0;color:#1c3026}
.dz-el .ttl div{font-size:10.5pt;letter-spacing:5px;color:var(--ca);font-weight:700;margin-top:1mm}
.dz-el .orn{display:flex;align-items:center;gap:3mm;justify-content:center;margin:2mm auto 3mm;width:90mm}.dz-el .orn i{flex:1;height:.3mm;background:var(--ca)}.dz-el .orn b{width:2.4mm;height:2.4mm;transform:rotate(45deg);background:var(--ca)}
.dz-el .meta{display:flex;justify-content:center;gap:10mm;font-size:9pt;color:#476557}.dz-el .meta b{color:#c0392b;font-family:'Courier New',monospace;font-size:10.5pt}
.dz-el .lead{text-align:center;font-family:Georgia,serif;font-size:11.5pt;line-height:1.65;margin:5mm 4mm 4mm;color:#2b4036}
.dz-el .lead b{color:var(--cc);border-bottom:.3mm dotted var(--ca)}
.dz-el .kv{display:grid;grid-template-columns:1fr 1fr;gap:2.2mm 8mm;margin:2mm 0 3mm}
.dz-el .kv div{border-bottom:.25mm solid #e5e7e8;padding-bottom:1mm}.dz-el .kv small{display:block;font-size:7.4pt;color:#8a94a1;text-transform:uppercase;letter-spacing:.5px}.dz-el .kv span{font-weight:600}
.dz-el .tp{display:flex;flex-wrap:wrap;gap:1.6mm;justify-content:center;margin:2mm 0 3mm}
.dz-el .tp span{border:.3mm solid #d3d6d8;border-radius:5mm;padding:.8mm 3mm;font-size:8.4pt;color:#8a94a1}.dz-el .tp span.on{border-color:var(--cc);background:var(--cc);color:#fff;font-weight:600}
.dz-el h3{font-family:Georgia,serif;font-weight:400;font-size:11pt;color:var(--cc);margin:3mm 0 1.4mm;letter-spacing:.6px}
.dz-el .tx{white-space:pre-wrap;font-size:9.4pt}
.dz-el ol{margin:0;padding-left:5mm}.dz-el ol li{margin:.6mm 0}
.dz-el .mo{display:grid;grid-template-columns:1fr 1fr;gap:6mm}.dz-el .mo td{border-bottom:.25mm solid #e5e7e8;padding:1mm 0}.dz-el .mo td:last-child{text-align:right;width:14mm;font-weight:600}
.dz-el .mo th{text-align:left;font-size:7.6pt;color:#8a94a1;text-transform:uppercase;letter-spacing:.5px;padding-bottom:.6mm}
.dz-el .ztot{margin:4mm auto 0;display:flex;align-items:center;gap:5mm;border-top:.4mm solid var(--ca);border-bottom:.4mm solid var(--ca);padding:2mm 6mm;font-size:10pt}.dz-el .ztot b{font-size:14pt;color:var(--cc)}
.dz-el .rm{text-align:center;font-size:8.6pt;color:#56606c;margin-top:2mm}
.dz-el .sg{margin-top:auto;display:grid;grid-template-columns:1fr 30mm 1fr;gap:8mm;align-items:end;padding-top:5mm}
.dz-el .seal.stp{background:none;border:0;box-shadow:none}.dz-el .seal.stp img{width:30mm;height:auto;opacity:.92}.dz-el .seal.stp:before{display:none}
.dz-el .sg .s{text-align:center}.dz-el .sg .s img{max-height:15mm;max-width:55mm;object-fit:contain;display:block;margin:0 auto}.dz-el .sg .s .l{border-top:.3mm solid #444;padding-top:1mm;font-weight:700;font-size:8.6pt}.dz-el .sg .s small{display:block;font-weight:400;color:#56606c}
.dz-el .seal{width:28mm;height:28mm;border-radius:50%;border:.7mm solid var(--ca);display:flex;align-items:center;justify-content:center;text-align:center;color:var(--ca);font-weight:800;font-size:7pt;letter-spacing:1px;position:relative}
.dz-el .seal:before{content:'';position:absolute;inset:1.4mm;border-radius:50%;border:.3mm dashed var(--ca)}
.dz-el .seal b{display:block;font-size:12pt;color:var(--cc);letter-spacing:0}
.dz-el .cf{text-align:center;font-size:8.6pt;color:#56606c;font-style:italic;margin-top:3mm}
.dz-el .ft{text-align:center;font-size:7.4pt;color:#8a94a1;margin-top:4mm;line-height:1.5}

/* ===== CERT + PSR: modern ===== */
.dz-md .bd{background:var(--cc);color:#fff;padding:7mm 12mm 6mm;display:flex;align-items:center;gap:5mm;position:relative}
.dz-md .bd:after{content:'';position:absolute;left:0;right:0;bottom:-1.4mm;height:1.4mm;background:var(--ca)}
.dz-md .bd .lg{width:19mm;height:19mm;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;flex:none}.dz-md .bd .lg img{width:16mm;height:16mm;object-fit:contain}
.dz-md .bd .nm{flex:1;min-width:0}.dz-md .bd .nm b{display:block;font-size:14.5pt;line-height:1.15}.dz-md .bd .nm small{opacity:.85;font-size:8.4pt}
.dz-md .bd .dt{text-align:right;flex:none}.dz-md .bd .dt div{font-size:7.6pt;letter-spacing:2px;opacity:.85}.dz-md .bd .dt b{display:block;font-size:12.5pt;letter-spacing:.5px;margin-top:.6mm}.dz-md .bd .dt span{font-family:'Courier New',monospace;font-size:10pt;background:rgba(255,255,255,.16);padding:.4mm 2mm;border-radius:1mm;display:inline-block;margin-top:1mm}
.dz-md .cs{background:var(--ct);padding:3.4mm 12mm 2.4mm;font-size:7.8pt;color:#3c5649;display:flex;gap:6mm;flex-wrap:wrap}
.dz-md .wr{padding:5mm 12mm 0}
.dz-md .zcs{display:grid;grid-template-columns:repeat(3,1fr);gap:3.5mm;margin-bottom:4mm}
.dz-md .zc{border:.3mm solid #e5e7e8;border-radius:2.6mm;padding:3mm 3.4mm;border-top:1mm solid var(--cc)}
.dz-md .zc h4{margin:0 0 1.4mm;font-size:7.4pt;letter-spacing:1.2px;color:var(--cc);text-transform:uppercase}
.dz-md .zc p{margin:.5mm 0;font-size:8.8pt}.dz-md .zc p small{color:#8a94a1;font-size:7.4pt;display:block}
.dz-md h3{display:flex;align-items:center;gap:2mm;font-size:9.6pt;margin:4mm 0 2mm;color:#1c3026;text-transform:uppercase;letter-spacing:.8px}
.dz-md h3:before{content:'';width:1.2mm;height:4.4mm;background:var(--cc);border-radius:1mm}
.dz-md .pl{display:flex;flex-wrap:wrap;gap:1.6mm}
.dz-md .pl span{border-radius:5mm;padding:.9mm 3mm;font-size:8.2pt;background:#f2f3f4;color:#9aa3ad}.dz-md .pl span.on{background:var(--cc);color:#fff;font-weight:600}
.dz-md .pl span.on:before{content:'✓ '}
.dz-md .tb{border-radius:2mm;overflow:hidden;border:.3mm solid #e5e7e8}
.dz-md .tb th{background:var(--cc);color:#fff;text-align:left;font-size:7.8pt;letter-spacing:.6px;padding:1.6mm 2.6mm;text-transform:uppercase}
.dz-md .tb td{padding:1.6mm 2.6mm;font-size:8.8pt;border-top:.25mm solid #eff0f0}.dz-md .tb tr:nth-child(even) td{background:#f9fafa}
.dz-md .tx{background:#f9fafa;border-radius:2mm;padding:3mm 3.6mm;white-space:pre-wrap;font-size:9pt;border-left:1mm solid var(--ca)}
.dz-md .two{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.dz-md .ztot{display:flex;justify-content:flex-end;margin-top:3.5mm}.dz-md .ztot div{background:#1c3026;color:#fff;border-radius:2mm;padding:2.6mm 5mm;font-size:8.6pt;letter-spacing:.6px}.dz-md .ztot b{font-size:13pt;margin-left:4mm;color:#fff}
.dz-md .sg{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:5mm}
.dz-md .sg .s{border:.3mm solid #e5e7e8;border-radius:2.6mm;padding:3mm;min-height:30mm;display:flex;flex-direction:column}
.dz-md .sg .s h4{margin:0;font-size:7.4pt;letter-spacing:1.2px;color:var(--cc);text-transform:uppercase}
.dz-md .sg .s img{max-height:14mm;max-width:60mm;object-fit:contain;margin:1.5mm 0}.dz-md .sg .s .l{margin-top:auto;border-top:.3mm solid #c9ced4;padding-top:1mm;font-size:8.4pt;font-weight:600}
.dz-md .cf{font-size:8.4pt;color:#56606c;font-style:italic;margin-top:3mm}
.dz-md .ftb{position:absolute;left:0;right:0;bottom:0;background:var(--cc);color:#fff;font-size:7.4pt;padding:2.4mm 12mm;display:flex;justify-content:space-between}

/* ===== CERT + PSR: minimal ===== */
.dz-mn{padding:13mm 14mm 14mm 20mm}
.dz-mn:before{content:'';position:absolute;left:0;top:0;bottom:0;width:4mm;background:var(--cc)}
.dz-mn .hd{display:flex;justify-content:space-between;align-items:flex-start;gap:6mm}
.dz-mn .hd .l{display:flex;gap:3.5mm;align-items:center;min-width:0}.dz-mn .hd img{width:13mm;height:13mm;object-fit:contain}
.dz-mn .hd .l b{font-size:11.5pt;display:block;color:#1c3026}.dz-mn .hd .l small{color:#8a94a1;font-size:7.6pt}
.dz-mn .hd .r{text-align:right;font-size:7.6pt;color:#8a94a1;line-height:1.5;flex:none;max-width:62mm}
.dz-mn h1{font-size:21pt;font-weight:300;letter-spacing:-.3px;margin:10mm 0 1mm;color:#1c3026}.dz-mn h1 b{font-weight:700;color:var(--cc)}
.dz-mn .sub{font-size:8.6pt;color:#8a94a1;display:flex;gap:6mm;margin-bottom:6mm}.dz-mn .sub b{color:#1c3026;font-weight:600}
.dz-mn hr{border:0;border-top:.25mm solid #e5e7e8;margin:4mm 0}
.dz-mn .kv{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm 6mm}
.dz-mn .kv small{display:block;font-size:7pt;color:#8a94a1;text-transform:uppercase;letter-spacing:.8px;margin-bottom:.4mm}.dz-mn .kv span{font-size:9.2pt}
.dz-mn h3{font-size:7.4pt;letter-spacing:1.6px;text-transform:uppercase;color:var(--cc);margin:5mm 0 1.6mm;font-weight:700}
.dz-mn .tx{white-space:pre-wrap;font-size:9.4pt}
.dz-mn .li{columns:2;column-gap:8mm;font-size:9.2pt}.dz-mn .li div{break-inside:avoid;padding:.6mm 0}.dz-mn .li div:before{content:'—';color:var(--cc);margin-right:2mm}
.dz-mn table td,.dz-mn table th{padding:1.4mm 0;border-bottom:.25mm solid #eff0f0;text-align:left;font-size:9pt}.dz-mn table th{font-size:7pt;letter-spacing:1px;text-transform:uppercase;color:#8a94a1;font-weight:600}
.dz-mn .ztot{display:flex;justify-content:space-between;align-items:baseline;border-top:.5mm solid #1c3026;margin-top:4mm;padding-top:2mm;font-size:9pt}.dz-mn .ztot b{font-size:15pt}
.dz-mn .sg{display:grid;grid-template-columns:1fr 1fr;gap:12mm;margin-top:12mm}
.dz-mn .sg img{max-height:14mm;max-width:55mm;object-fit:contain;display:block}.dz-mn .sg .l{border-top:.3mm solid #1c3026;padding-top:1.2mm;font-size:8.2pt;margin-top:1mm}.dz-mn .sg .l small{color:#8a94a1;display:block}
.dz-mn .ft{position:absolute;left:20mm;right:14mm;bottom:8mm;font-size:7pt;color:#a0a8b2;display:flex;justify-content:space-between;border-top:.25mm solid #eff0f0;padding-top:1.4mm}

/* ===== PSR extras ===== */
.dz-psr.dz-md{padding-bottom:11mm}.dz-psr.dz-md .bd{padding:5.5mm 12mm 5mm}.dz-psr.dz-md .cs{padding:2.6mm 12mm 1.8mm}.dz-psr.dz-md .wr{padding-top:3.5mm}
.dz-psr.dz-md h3{margin:2.6mm 0 1.4mm;font-size:8.6pt}.dz-psr.dz-md .zcs{margin-bottom:2.4mm}.dz-psr.dz-md .zc{padding:2.2mm 3mm}.dz-psr.dz-md .zc p{margin:.3mm 0}
.dz-psr.dz-md .pl{gap:1.2mm}.dz-psr.dz-md .pl span{padding:.6mm 2.4mm;font-size:7.6pt}
.dz-psr.dz-md .tx{padding:2.2mm 3mm;font-size:8.6pt}.dz-psr.dz-md .tb td{padding:1.1mm 2.4mm;font-size:8.4pt}.dz-psr.dz-md .tb th{padding:1.2mm 2.4mm}
.dz-psr.dz-md .sg{margin-top:3mm}.dz-psr.dz-md .sg .s{min-height:24mm;padding:2.4mm 3mm}
.dz-psr .ntw{font-size:7pt;line-height:1.35;gap:4mm}
.dz-psr.dz-cp{padding-bottom:10mm}.dz-psr.dz-cp .zs{margin-top:2.4mm}.dz-psr.dz-cp .zg span{padding:.7mm 1.6mm;font-size:7.6pt}.dz-psr.dz-cp .zg span i{width:3mm;height:3mm;font-size:6.6pt}
.dz-psr.dz-cp .info td{padding:1mm 2.2mm;font-size:8.4pt}.dz-psr.dz-cp .tx{min-height:10mm;padding:1.8mm 2.6mm;font-size:8.6pt}.dz-psr.dz-cp .tb td,.dz-psr.dz-cp .tb th{padding:1mm 2.2mm}
.dz-psr.dz-cp .sg .s{min-height:22mm}.dz-psr.dz-cp .bd .a{padding:5mm 0 3.5mm 12mm}.dz-psr.dz-cp .bd .b{padding:5mm 12mm 3.5mm 10mm}.dz-psr.dz-cp .ttl{padding:3mm 12mm 1.5mm}
.dz-psr.dz-mn{padding-bottom:16mm}.dz-psr.dz-mn h1{margin-top:8mm}
.dz .ntw{display:grid;grid-template-columns:1fr 1fr;gap:5mm;font-size:7.6pt;color:#476557;line-height:1.45}
.dz .ntw ol{margin:0;padding-left:4mm}.dz .ntw .ar ol{padding-left:0;padding-right:4mm}
.dz-cp .bd{display:flex;align-items:stretch;border-bottom:1mm solid var(--cc)}
.dz-cp .bd .a{flex:1;padding:7mm 0 4mm 12mm;display:flex;gap:4mm;align-items:center}
.dz-cp .bd .a img{width:17mm;height:17mm;object-fit:contain}.dz-cp .bd .a b{display:block;font-size:14pt;color:var(--cc);line-height:1.1}.dz-cp .bd .a small{display:block;color:#6b7684;font-size:7.6pt;margin-top:.8mm}
.dz-cp .bd .b{background:var(--cc);color:#fff;padding:6mm 12mm 4mm 9mm;text-align:right;clip-path:polygon(9mm 0,100% 0,100% 100%,0 100%);min-width:70mm}
.dz-cp .bd .b .arn{font-size:15pt;font-weight:700}.dz-cp .bd .b small{display:block;opacity:.85;font-size:8pt}
.dz-cp .ttl{display:flex;justify-content:space-between;align-items:center;padding:4mm 12mm 3mm}
.dz-cp .ttl h1{margin:0;font-size:16pt;letter-spacing:1.4px;color:#1c3026}.dz-cp .ttl h1 small{display:block;font-size:9pt;letter-spacing:.4px;color:var(--ca);font-weight:600;margin-top:.6mm}
.dz-cp .ttl .no{text-align:right;font-size:8pt;color:#6b7684}.dz-cp .ttl .no b{display:block;font-size:15pt;color:#c0392b;font-family:Georgia,serif}
.dz-cp .wr{padding:0 12mm}
.dz-cp .zs{margin-top:3.2mm}.dz-cp .zs h3{display:flex;align-items:center;gap:2.4mm;margin:0 0 1.6mm;font-size:9pt;text-transform:uppercase;letter-spacing:.8px;color:#1c3026}
.dz-cp .zs h3 i{font-style:normal;background:var(--cc);color:#fff;border-radius:1mm;padding:.3mm 1.6mm;font-size:8pt}
.dz-cp .info td{border:.25mm solid #d9dcde;padding:1.4mm 2.4mm;font-size:8.8pt}.dz-cp .info td.k{background:var(--ct);font-weight:700;width:30mm;font-size:8pt}
.dz-cp .zg{display:grid;grid-template-columns:repeat(4,1fr);border-top:.25mm solid #d9dcde;border-left:.25mm solid #d9dcde}
.dz-cp .zg span{border-right:.25mm solid #d9dcde;border-bottom:.25mm solid #d9dcde;padding:1.1mm 2mm;font-size:8.2pt;display:flex;gap:1.6mm;align-items:center;color:#56606c}
.dz-cp .zg span i{width:3.4mm;height:3.4mm;border:.3mm solid #9aa3ad;border-radius:.6mm;flex:none;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:7.4pt;font-weight:800}
.dz-cp .zg span.on{color:#1c3026;font-weight:600;background:#fbfbfb}.dz-cp .zg span.on i{background:var(--cc);border-color:var(--cc);color:#fff}
.dz-cp .tx{border:.25mm solid #d9dcde;padding:2.4mm 3mm;min-height:16mm;white-space:pre-wrap;font-size:9pt}
.dz-cp .tb th{background:var(--ct);font-size:7.8pt;text-transform:uppercase;letter-spacing:.5px;text-align:left;padding:1.4mm 2.4mm;border:.25mm solid #d9dcde}.dz-cp .tb td{border:.25mm solid #d9dcde;padding:1.4mm 2.4mm;font-size:8.8pt}
.dz-cp .two{display:grid;grid-template-columns:1.2fr 1fr;gap:4mm}
.dz-cp .sg{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:3.2mm}.dz-cp .sg .s{border:.25mm solid #d9dcde;padding:2.4mm 3mm;min-height:26mm;display:flex;flex-direction:column}
.dz-cp .sg .s h4{margin:0;font-size:7.6pt;text-transform:uppercase;letter-spacing:.6px;color:var(--cc)}.dz-cp .sg .s img{max-height:12mm;max-width:55mm;object-fit:contain;margin:1mm 0}
.dz-cp .sg .s .l{margin-top:auto;border-top:.3mm solid #9aa3ad;padding-top:1mm;font-size:8.2pt;font-weight:600}
.dz-cp .ft{position:absolute;left:0;right:0;bottom:0;padding:2.2mm 12mm;border-top:.8mm solid var(--ca);font-size:7.2pt;color:#6b7684;display:flex;justify-content:space-between}

/* ===== INSPECTION themes (over the classic page structure) ===== */
.ipt-modern .ip-pg{font-family:'Segoe UI',Inter,Arial,sans-serif;padding:0}
.ipt-modern .ip-pg .in{border:0;padding:12mm 13mm 0;position:relative}
.ipt-modern .ip-pg .in:before{content:'';position:absolute;left:0;right:0;top:0;height:4mm;background:var(--ipc)}
.ipt-modern .ip-pg .ft{border-top:.3mm solid #e5e7e8;margin:0 13mm;padding:3mm 0 4mm}
.ipt-modern .ip-cv{border:0;padding:0;border-radius:4mm;overflow:hidden;box-shadow:0 2mm 6mm rgba(0,0,0,.12)}
.ipt-modern .ip-cv div{font-family:inherit;font-weight:800;letter-spacing:-.3px;padding:9mm 8mm 10mm;border-radius:0}
.ipt-modern .ip-cvimg{border-radius:0 0 4mm 4mm}
.ipt-modern .ip-sub{font-family:inherit;font-weight:600;color:#56606c;border-left:1.4mm solid var(--ipc);padding-left:4mm}
.ipt-modern .ip-info{border-collapse:separate;border-spacing:2.4mm}.ipt-modern .ip-info td{border:.3mm solid #e5e7e8;border-radius:2.4mm;background:#f9fafa;font-weight:600}.ipt-modern .ip-info td span{font-size:7.6pt;color:#8a94a1;text-transform:uppercase;letter-spacing:.6px;margin-bottom:1.6mm}
.ipt-modern .ip-bar{border-radius:2.4mm;padding:2.8mm 5mm;letter-spacing:.3px;box-shadow:0 1mm 3mm rgba(0,0,0,.1)}
.ipt-modern .ip-h{color:#1c3026;display:flex;align-items:center;gap:2mm}.ipt-modern .ip-h:before{content:'';width:1.2mm;height:4mm;background:var(--ipc);border-radius:1mm}
.ipt-modern .ip-ph{border-collapse:separate;border-spacing:3mm}.ipt-modern .ip-ph td{border:0;background:#f9fafa;border-radius:3mm;padding:2mm}
.ipt-modern .ip-ph img{border-radius:2mm}

.ipt-corporate .ip-pg{padding:0;font-family:Cambria,Georgia,'Times New Roman',serif}
.ipt-corporate .ip-pg .in{border:0;padding:0 14mm;display:flex;flex-direction:column}
.ipt-corporate .ip-pg .in:before{content:'';display:block;height:11mm;margin:0 -14mm 8mm;background:linear-gradient(90deg,var(--ipc) 0 72%,#c9a227 72% 74%,var(--ipc) 74%)}
.ipt-corporate .ip-pg .ft{border-top:.6mm solid var(--ipc);padding:3mm 0 5mm}
.ipt-corporate .ip-cv{border:0;border-left:3mm solid #c9a227;padding:0}
.ipt-corporate .ip-cv div{font-family:Cambria,Georgia,serif;text-align:left;padding:8mm 8mm 9mm;font-weight:700}
.ipt-corporate .ip-sub{font-family:Cambria,Georgia,serif;font-weight:400;font-style:italic}
.ipt-corporate .ip-info td{border:0;border-bottom:.3mm solid #d3d6d8;font-family:'Segoe UI',Arial,sans-serif}.ipt-corporate .ip-info td span{color:var(--ipc);font-size:8pt;text-transform:uppercase;letter-spacing:.8px;margin-bottom:1mm}
.ipt-corporate .ip-bar{background:transparent!important;color:var(--ipc);border-bottom:.8mm solid var(--ipc);padding:1mm 0;font-size:14pt;text-transform:uppercase;letter-spacing:1px}
.ipt-corporate .ip-t{font-family:'Segoe UI',Arial,sans-serif;font-size:10.5pt}
.ipt-corporate .ip-ph td{border:.3mm solid #d3d6d8}

.ipt-minimal .ip-pg{padding:0;font-family:'Segoe UI',Inter,Arial,sans-serif;color:#2b4036}
.ipt-minimal .ip-pg .in{border:0;padding:16mm 18mm 0}
.ipt-minimal .ip-pg .ft{margin:0 18mm;border-top:.25mm solid #e5e7e8;padding:3mm 0 5mm}.ipt-minimal .ip-pg .ft img{width:14mm;height:14mm;opacity:.9}
.ipt-minimal .ip-cv{border:0;padding:0;margin-top:20mm}
.ipt-minimal .ip-cv div{background:transparent!important;color:#1c3026;text-align:left;font-weight:300;font-size:26pt;padding:0 0 6mm;border-bottom:.6mm solid var(--ipc)}
.ipt-minimal .ip-cvimg{margin-top:6mm;height:110mm}
.ipt-minimal .ip-sub{font-weight:400;font-size:11pt;color:#6b7684}
.ipt-minimal .ip-info td{border:0;border-bottom:.25mm solid #e5e7e8;font-weight:500}.ipt-minimal .ip-info td span{font-size:7.4pt;color:#8a94a1;font-weight:600;text-transform:uppercase;letter-spacing:1px;margin-bottom:1mm}
.ipt-minimal .ip-bar{background:transparent!important;color:var(--ipc);padding:0;font-size:9pt;text-transform:uppercase;letter-spacing:2px;margin:6mm 0 3mm}
.ipt-minimal .ip-ph td{border:0;padding:2mm}
`;
document.head.appendChild(css);

/* ---------- render pages to PDF (what you see is what you get) ---------- */
async function renderPdf(pagesHtml, extraCss, cls, style) {
  if (!window.html2canvas) throw new Error('html2canvas missing');
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-12000px;top:0;width:210mm;background:#fff;z-index:-1';
  host.innerHTML = `<style>${extraCss || ''}</style><div class="${cls || ''}" style="display:block;${style || ''}">${pagesHtml.join('')}</div>`;
  document.body.appendChild(host);
  try {
    await Promise.all([...host.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const pages = [...host.querySelectorAll('.dz, .ip-pg')].filter(p => !p.parentElement.closest('.dz, .ip-pg'));
    const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i]; p.style.margin = '0'; p.style.boxShadow = 'none';
      const cv = await html2canvas(p, { scale: 2.2, backgroundColor: '#ffffff', useCORS: true, logging: false });
      if (i) doc.addPage();
      const ratio = cv.height / cv.width, h = Math.min(297, 210 * ratio), w = h / ratio;
      doc.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', (210 - w) / 2, 0, w, h);
    }
    return doc;
  } finally { host.remove(); }
}
const save = (doc, name) => download(doc.output('blob'), name);

/* ---------- design picker ---------- */
function picker(kind, current, onPick) {
  const d = defaults()[kind] || (kind === 'insp' ? 'professional' : 'classic');
  const el = document.createElement('div'); el.className = 'qpd-bar';
  el.innerHTML = `<div class="h"><span>🎨 Design</span><a data-def>${current === d ? '★ Default design' : '☆ Make this the default'}</a></div><div class="qpd-pick">${DESIGNS[kind].map(([k, n, s]) => `<button type="button" class="${k === current ? 'on' : ''}" data-d="${k}">${kind === 'insp' ? `<i class="qpd-th th-${k}"><em></em><em></em><em></em><em></em></i>` : ''}<b>${n}</b><small>${s}</small></button>`).join('')}</div>`;
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => onPick(b.dataset.d));
  el.querySelector('[data-def]').onclick = () => { defaults()[kind] = current; X.save(true); toast('New ' + ({ cert: 'certificates', insp: 'monthly inspection reports', psr: 'service reports' })[kind] + ' will use the ' + current + ' design'); el.querySelector('[data-def]').textContent = '★ Default design'; };
  return el;
}

/* =================== WORK COMPLETION CERTIFICATE =================== */
function certVals(ct) {
  const c = co(ct.companyId), s = window.CERT && CERT._set ? CERT._set() : { title: 'WORK COMPLETION CERTIFICATE', jobTypes: [] }, cl = ct.client || {};
  const types = (s.jobTypes || []).concat((ct.jobTypes || []).filter(t => !(s.jobTypes || []).includes(t)));
  const work = String(ct.work || '').split('\n').map(x => x.trim()).filter(Boolean);
  const mp = (ct.manpower || []).filter(m => m.role || m.qty), mt = (ct.materials || []).filter(m => m.name || m.qty);
  const cur = window.CERT && CERT._curLabel ? CERT._curLabel(ct) : (c.currency || '');
  const total = num(ct.total) ? (X.fmt ? X.fmt(ct.total) : ct.total) : (ct.total || '');
  const when = (d, t) => [d ? fdate(d) : '', t || ''].filter(Boolean).join(' · ');
  return { c, s, cl, types, work, mp, mt, cur, total, when, logo: X.logoOf(c), v: (x) => esc(x || '') };
}
const vars = (c) => `--cc:${c.color || '#1d6b3a'};--ca:${c.accent || '#c9a227'};--ct:${X.tint(c.color || '#1d6b3a', .92)}`;
const certDesigns = {
  elegant(ct) {
    const { c, s, cl, types, work, mp, mt, cur, total, when, logo, v } = certVals(ct);
    const svc = (ct.jobTypes || []).concat(ct.otherType ? [ct.otherType] : []);
    return `<div class="dz dz-el" style="${vars(c)}"><div class="fr"><div class="fi">
    <div class="ztop"><img src="${logo}"><div class="cn">${esc(c.name)}</div>${c.tagline ? `<div class="tg">${esc(c.tagline)}</div>` : ''}</div>
    <div class="ttl"><h1>CERTIFICATE</h1><div>${esc((s.title || 'WORK COMPLETION CERTIFICATE').replace(/certificate/i, '').trim() || 'OF WORK COMPLETION')}</div></div>
    <div class="orn"><i></i><b></b><i></i></div>
    <div class="meta"><span>No. <b>${v(ct.no)}</b></span><span>Date: <strong>${fdate(ct.date)}</strong></span>${ct.jobNo ? `<span>Job: <strong>${v(ct.jobNo)}</strong></span>` : ''}</div>
    <div class="lead">This is to certify that ${svc.length ? `<b>${esc(svc.join(', '))}</b>` : 'the work described below'} for <b>${v(cl.name) || '________________'}</b>${ct.site ? ` at <b>${v(ct.site).replace(/\n/g, ', ')}</b>` : ''} has been completed${ct.endDate ? ` on <b>${fdate(ct.endDate)}</b>` : ''} to the client's satisfaction.</div>
    <div class="kv"><div><small>Contact person</small><span>${v(cl.contact) || '—'}</span></div><div><small>Contact no.</small><span>${v(cl.phone) || '—'}</span></div>
      <div><small>Address &amp; P.O. Box</small><span>${v(cl.address).replace(/\n/g, ', ') || '—'}</span></div><div><small>Quotation ref.</small><span>${v(ct.quoteRef) || '—'}</span></div>
      <div><small>Started</small><span>${when(ct.startDate, ct.startTime) || '—'}</span></div><div><small>Completed</small><span>${when(ct.endDate, ct.endTime) || '—'}</span></div></div>
    <div class="tp">${types.map(t => `<span class="${(ct.jobTypes || []).includes(t) ? 'on' : ''}">${esc(t)}</span>`).join('')}${ct.otherType ? `<span class="on">${v(ct.otherType)}</span>` : ''}</div>
    ${ct.specs ? `<h3>Work specifications</h3><div class="tx">${v(ct.specs)}</div>` : ''}
    ${work.length ? `<h3>Work completed</h3><ol>${work.map(w => `<li>${esc(w)}</li>`).join('')}</ol>` : ''}
    ${mp.length || mt.length ? `<h3>Method of operation</h3><div class="mo"><table><tr><th>Manpower</th><th style="text-align:right">Qty</th></tr>${(mp.length ? mp : [{ role: '—' }]).map(m => `<tr><td>${v(m.role)}</td><td>${v(m.qty)}</td></tr>`).join('')}</table>
      <table><tr><th>Materials</th><th style="text-align:right">Qty</th></tr>${(mt.length ? mt : [{ name: '—' }]).map(m => `<tr><td>${v(m.name)}</td><td>${v(m.qty)}</td></tr>`).join('')}</table></div>` : ''}
    ${total !== '' ? `<div class="ztot" style="width:fit-content"><span>TOTAL CHARGES</span><b>${esc(cur)} ${esc(String(total))}</b></div>` : ''}
    ${ct.remarks ? `<div class="rm"><b>Remarks:</b> ${v(ct.remarks)}</div>` : ''}
    ${ct.confirm ? `<div class="cf">${v(ct.confirm)}</div>` : ''}
    <div class="sg"><div class="s">${ct.customerSign ? `<img src="${ct.customerSign}">` : '<div style="height:15mm"></div>'}<div class="l">Customer's signature<small>${v(ct.customerName) || '&nbsp;'}</small></div></div>
      ${(window.QPSTAMP ? QPSTAMP.src(ct, c) : '') ? `<div class="seal stp"><img src="${(window.QPSTAMP ? QPSTAMP.src(ct, c) : '')}" alt=""></div>` : `<div class="seal"><div><b>${esc((c.initials || 'OK').slice(0, 3))}</b>VERIFIED</div></div>`}
      <div class="s">${ct.repSign ? `<img src="${ct.repSign}">` : '<div style="height:15mm"></div>'}<div class="l">Authorised signatory<small>${v(ct.repName) || esc(c.name)}</small></div></div></div>
    <div class="ft">${esc(c.address || '')}${c.phone ? ' · ' + esc(c.phone) : ''}${c.email ? ' · ' + esc(c.email) : ''}${c.ntn ? ' · ' + esc(c.taxIdLabel || 'TRN') + ' ' + esc(c.ntn) : ''}</div>
    </div></div></div>`;
  },
  modern(ct) {
    const { c, s, cl, types, work, mp, mt, cur, total, when, logo, v } = certVals(ct);
    return `<div class="dz dz-md" style="${vars(c)}">
    <div class="bd"><div class="lg"><img src="${logo}"></div><div class="nm"><b>${esc(c.name)}</b>${c.tagline ? `<small>${esc(c.tagline)}</small>` : ''}</div>
      <div class="dt"><div>CERTIFICATE</div><b>${esc(s.title || 'WORK COMPLETION CERTIFICATE').replace(/ CERTIFICATE$/i, '')}</b><span>${v(ct.no)}</span></div></div>
    <div class="cs"><span>${esc(c.address || '')}</span>${c.phone ? `<span>☎ ${esc(c.phone)}</span>` : ''}${c.email ? `<span>✉ ${esc(c.email)}</span>` : ''}${c.ntn ? `<span>${esc(c.taxIdLabel || 'TRN')}: ${esc(c.ntn)}</span>` : ''}</div>
    <div class="wr">
    <div class="zcs"><div class="zc"><h4>Client</h4><p><b>${v(cl.name) || '—'}</b></p><p>${v(cl.contact)}</p><p>${v(cl.phone)}</p><p><small>${v(cl.address).replace(/\n/g, ', ')}</small></p></div>
      <div class="zc"><h4>Job</h4><p><small>Date</small>${fdate(ct.date)}</p><p><small>Job no. / Quotation ref.</small>${v(ct.jobNo) || '—'} / ${v(ct.quoteRef) || '—'}</p><p><small>Site</small>${v(ct.site).replace(/\n/g, ', ') || '—'}</p></div>
      <div class="zc"><h4>Schedule</h4><p><small>Started</small>${when(ct.startDate, ct.startTime) || '—'}</p><p><small>Completed</small>${when(ct.endDate, ct.endTime) || '—'}</p></div></div>
    <h3>Job type</h3><div class="pl">${types.map(t => `<span class="${(ct.jobTypes || []).includes(t) ? 'on' : ''}">${esc(t)}</span>`).join('')}${ct.otherType ? `<span class="on">${v(ct.otherType)}</span>` : ''}</div>
    ${ct.specs ? `<h3>Work specifications</h3><div class="tx">${v(ct.specs)}</div>` : ''}
    <h3>Work completed</h3><table class="tb"><tr><th style="width:12mm">#</th><th>Description</th></tr>${(work.length ? work : ['']).map((w, i) => `<tr><td>${work.length ? i + 1 : ''}</td><td>${esc(w) || '&nbsp;'}</td></tr>`).join('')}</table>
    ${mp.length || mt.length ? `<h3>Method of operation</h3><div class="two"><table class="tb"><tr><th>Manpower</th><th style="width:16mm">Qty</th></tr>${(mp.length ? mp : [{}]).map(m => `<tr><td>${v(m.role) || '&nbsp;'}</td><td>${v(m.qty)}</td></tr>`).join('')}</table>
      <table class="tb"><tr><th>Materials</th><th style="width:16mm">Qty</th></tr>${(mt.length ? mt : [{}]).map(m => `<tr><td>${v(m.name) || '&nbsp;'}</td><td>${v(m.qty)}</td></tr>`).join('')}</table></div>` : ''}
    ${total !== '' ? `<div class="ztot"><div>TOTAL CHARGES <b>${esc(cur)} ${esc(String(total))}</b></div></div>` : ''}
    ${ct.remarks ? `<p style="font-size:8.6pt;color:#56606c;margin:2mm 0 0"><b>Remarks:</b> ${v(ct.remarks)}</p>` : ''}
    ${ct.confirm ? `<div class="cf">${v(ct.confirm)}</div>` : ''}
    <div class="sg"><div class="s"><h4>Customer</h4>${ct.customerSign ? `<img src="${ct.customerSign}">` : ''}<div class="l">${v(ct.customerName) || 'Name &amp; signature'}</div></div>
      <div class="s" style="position:relative${window.QPSTAMP && QPSTAMP.src(ct, c) ? ';min-height:38mm' : ''}"><h4>${esc(c.name)}</h4>${ct.repSign ? `<img src="${ct.repSign}">` : ''}${window.QPSTAMP ? QPSTAMP.html((window.QPSTAMP ? QPSTAMP.src(ct, c) : ''), 'right:3mm;bottom:3mm;width:22mm') : ''}<div class="l">${v(ct.repName) || 'Representative'}</div></div></div>
    </div><div class="ftb"><span>${esc(c.name)}</span><span>${v(ct.no)}${ct.jobNo ? ' · Job ' + v(ct.jobNo) : ''}</span></div></div>`;
  },
  minimal(ct) {
    const { c, s, cl, types, work, mp, mt, cur, total, when, logo, v } = certVals(ct);
    const sel = (ct.jobTypes || []).concat(ct.otherType ? [ct.otherType] : []);
    return `<div class="dz dz-mn" style="${vars(c)}">
    <div class="hd"><div class="l"><img src="${logo}"><div><b>${esc(c.name)}</b>${c.tagline ? `<small>${esc(c.tagline)}</small>` : ''}</div></div>
      <div class="r">${esc(c.address || '')}<br>${[c.phone, c.email].filter(Boolean).map(esc).join(' · ')}${c.ntn ? '<br>' + esc(c.taxIdLabel || 'TRN') + ' ' + esc(c.ntn) : ''}</div></div>
    <h1>Work completion <b>certificate</b></h1>
    <div class="sub"><span>No. <b>${v(ct.no)}</b></span><span>Date <b>${fdate(ct.date)}</b></span>${ct.jobNo ? `<span>Job <b>${v(ct.jobNo)}</b></span>` : ''}${ct.quoteRef ? `<span>Quotation <b>${v(ct.quoteRef)}</b></span>` : ''}</div>
    <div class="kv"><div><small>Client</small><span>${v(cl.name) || '—'}</span></div><div><small>Contact</small><span>${[cl.contact, cl.phone].filter(Boolean).map(esc).join(' · ') || '—'}</span></div><div><small>Site</small><span>${v(ct.site).replace(/\n/g, ', ') || '—'}</span></div>
      <div><small>Address</small><span>${v(cl.address).replace(/\n/g, ', ') || '—'}</span></div><div><small>Started</small><span>${when(ct.startDate, ct.startTime) || '—'}</span></div><div><small>Completed</small><span>${when(ct.endDate, ct.endTime) || '—'}</span></div></div>
    <hr><h3>Service</h3><div style="font-size:10pt;font-weight:600">${sel.length ? sel.map(esc).join(' · ') : '—'}</div>
    ${ct.specs ? `<h3>Specifications</h3><div class="tx">${v(ct.specs)}</div>` : ''}
    ${work.length ? `<h3>Work completed</h3><div class="li">${work.map(w => `<div>${esc(w)}</div>`).join('')}</div>` : ''}
    ${mp.length || mt.length ? `<h3>Method of operation</h3><table><tr><th>Manpower</th><th>Qty</th><th>Materials</th><th>Qty</th></tr>${Array.from({ length: Math.max(mp.length, mt.length) }, (_, i) => `<tr><td>${v((mp[i] || {}).role)}</td><td>${v((mp[i] || {}).qty)}</td><td>${v((mt[i] || {}).name)}</td><td>${v((mt[i] || {}).qty)}</td></tr>`).join('')}</table>` : ''}
    ${total !== '' ? `<div class="ztot"><span>Total charges</span><b>${esc(cur)} ${esc(String(total))}</b></div>` : ''}
    ${ct.remarks ? `<p style="font-size:8.6pt;color:#6b7684">${v(ct.remarks)}</p>` : ''}
    ${ct.confirm ? `<p style="font-size:8.6pt;color:#6b7684;font-style:italic;margin-top:5mm">${v(ct.confirm)}</p>` : ''}
    <div class="sg"><div>${ct.customerSign ? `<img src="${ct.customerSign}">` : '<div style="height:14mm"></div>'}<div class="l">Customer<small>${v(ct.customerName) || '&nbsp;'}</small></div></div>
      <div style="position:relative">${ct.repSign ? `<img src="${ct.repSign}">` : '<div style="height:14mm"></div>'}${window.QPSTAMP ? QPSTAMP.html((window.QPSTAMP ? QPSTAMP.src(ct, c) : ''), 'right:2mm;bottom:9mm;width:24mm') : ''}<div class="l">For ${esc(c.name)}<small>${v(ct.repName) || '&nbsp;'}</small></div></div></div>
    <div class="ft"><span>${esc(c.name)}</span><span>${v(ct.no)}</span></div></div>`;
  }
};
function certHtml(ct, classic) { const d = designOf('cert', ct); return certDesigns[d] ? certDesigns[d](ct) : classic(ct); }
async function certPdf(ct, name) { toast('Building PDF…'); const doc = await renderPdf([certHtml(ct)], css.textContent); if (window.QPRS) QPRS.append(doc, ct, 'cert'); save(doc, name); toast('PDF exported'); }

/* =================== INSPECTION REPORT =================== */
const inspWrap = (r) => `ip-pages ipt-${designOf('insp', r)}" style="--ipc:${r.barColor || '#006938'}`;
async function inspPdf(r, pagesFn, name) { toast('Building PDF…'); const html = await pagesFn(); const doc = await renderPdf([html], ($('#inspCss') ? $('#inspCss').textContent : '') + css.textContent, 'ip-pages ipt-' + designOf('insp', r), '--ipc:' + (r.barColor || '#006938')); if (window.QPRS) QPRS.append(doc, r, 'insp'); save(doc, name); }

/* ---------- inject pickers into the certificate and inspection editors ---------- */
new MutationObserver(() => {
  if (X.view === 'certedit' && window.CERT && CERT._cur) {
    const pv = $('#cePv'); const ct = CERT._cur(); if (!pv || !ct || $('#qpdCe')) return;
    const box = pv.closest('.ce-pv') || pv.parentElement;
    const p = picker('cert', designOf('cert', ct), (d) => { ct.design = d; ct.updatedAt = Date.now(); X.save(); $('#qpdCe').remove(); CERT._preview(); });
    p.id = 'qpdCe'; const form = box.parentElement.firstElementChild === box ? box.parentElement : box.parentElement.firstElementChild; form.insertBefore(p, form.firstChild);
  }
  if (X.view === 'inspedit' && window.INSP && INSP._cur) {
    const pv = $('#ipPv'); const r = INSP._cur(); if (!pv || !r || $('#qpdIp')) return;
    const box = pv.closest('.ip-pv') || pv.parentElement;
    const p = picker('insp', designOf('insp', r), (d) => { r.design = d; r.updatedAt = Date.now(); X.save(); $('#qpdIp').remove(); INSP._preview(); });
    p.id = 'qpdIp'; const form = box.parentElement.firstElementChild === box ? box.parentElement : box.parentElement.firstElementChild; form.insertBefore(p, form.firstChild);
  }
}).observe($('#main'), { childList: true, subtree: true });

window.QPD = { DESIGNS, designOf, defaults, picker, renderPdf, save, vars, certHtml, certPdf, inspWrap, inspPdf, css: () => css.textContent };
})();
