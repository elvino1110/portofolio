/* sp-core.js — inti POC katalog sparepart: data contoh, pencarian, history mesin, order, sinkron, dan CLIP */
var $ = function(s){ return document.querySelector(s); };
function esc(s){ return String(s==null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
var BLN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
function ymd(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function todayStr(){ return ymd(new Date()); }
function addDays(s, k){ var a = s.split("-"); var d = new Date(+a[0], +a[1]-1, +a[2]); d.setDate(d.getDate()+k); return ymd(d); }
function tgFull(s){ if(!s) return "-"; var a = s.split("-"); return (+a[2])+" "+BLN[+a[1]-1]+" "+a[0]; }
function ago(s){ if(!s) return ""; var a = s.split("-"), t = todayStr().split("-"); var n = Math.round((new Date(+t[0],+t[1]-1,+t[2]) - new Date(+a[0],+a[1]-1,+a[2]))/864e5); if(n<=0) return "hari ini"; if(n<31) return n+" hari lalu"; if(n<365) return Math.round(n/30)+" bulan lalu"; return (n/365).toFixed(1).replace(".",",")+" tahun lalu"; }
function nowTime(ts){ var d = new Date(ts); return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); }

/* ================= keluarga barang (dipakai CLIP untuk menebak dari bentuk) ================= */
var FAMS = [
  { id:"bb", name:"Bearing bola",        en:["a photo of a ball bearing","a steel deep groove ball bearing","a ball bearing with balls in a cage"] },
  { id:"re", name:"Rod end",             en:["a photo of a rod end bearing with a threaded shaft","a rod end joint with a ball eye and male thread"] },
  { id:"pot",name:"Potensiometer",       en:["a photo of a rotary potentiometer","a cylindrical metal potentiometer with solder terminals","an electronic potentiometer in a plastic bag"] },
  { id:"pb", name:"Bearing unit / insert (UC, UK)", en:["a photo of a pillow block bearing housing","a cast iron bearing unit with bolt holes","an insert ball bearing with set screws on the inner ring"] },
  { id:"vb", name:"V-belt",              en:["a photo of a rubber v-belt","a black v belt loop"] },
  { id:"tb", name:"Timing belt",         en:["a photo of a toothed timing belt","a rubber synchronous belt with teeth"] },
  { id:"os", name:"Oil seal",            en:["a photo of an oil seal","a rubber shaft seal ring"] },
  { id:"or", name:"O-ring",              en:["a photo of a rubber o-ring","a black rubber ring gasket"] },
  { id:"ch", name:"Rantai",              en:["a photo of a roller chain","a metal drive chain"] },
  { id:"sk", name:"Sprocket",            en:["a photo of a sprocket","a metal chain sprocket gear wheel"] },
  { id:"cp", name:"Coupling",            en:["a photo of a shaft coupling","a jaw coupling with rubber spider"] },
  { id:"kn", name:"Pisau / blade",       en:["a photo of a circular saw blade","a sharp cutting knife blade","an industrial slitter knife"] },
  { id:"sv", name:"Solenoid valve",      en:["a photo of a pneumatic solenoid valve","a solenoid valve with coil and connector"] },
  { id:"cy", name:"Silinder pneumatik",  en:["a photo of a pneumatic cylinder","an aluminium air cylinder with piston rod"] },
  { id:"pf", name:"Fitting pneumatik",   en:["a photo of a push-in pneumatic fitting","a small air hose connector fitting"] },
  { id:"px", name:"Sensor proximity",    en:["a photo of an inductive proximity sensor","a cylindrical threaded sensor with cable"] },
  { id:"mt", name:"Motor listrik",       en:["a photo of an electric motor","an industrial induction motor"] },
  { id:"kt", name:"Kontaktor",           en:["a photo of an electrical contactor","a magnetic contactor relay"] },
  { id:"hc", name:"Hose clamp",          en:["a photo of a stainless steel hose clamp","a metal worm gear hose clamp band"] },
  { id:"sb", name:"Sealing belt",        en:["a photo of a brown PTFE coated sealing belt with stitched edges","a brown teflon heat resistant flat belt loop"] },
  { id:"cb", name:"Conveyor belt",       en:["a photo of a green rubber conveyor belt with white fabric backing","a flat green conveyor belt loop"] },
  { id:"sc", name:"Baut / screw",        en:["a photo of a steel bolt screw","a hex socket screw with thread"] },
  { id:"gr", name:"Gear",                en:["a photo of a spur gear","a white nylon plastic gear wheel"] },
  { id:"ad", name:"Adapter sleeve",      en:["a photo of a bearing adapter sleeve with lock nut","a tapered steel sleeve with a slotted nut"] },
  { id:"gs", name:"Grease / pelumas",    en:["a photo of a grease container","a tube or tin of lubricating grease"] },
  { id:"tu", name:"Selang pneumatik (PU)",en:["a photo of a coil of polyurethane air tubing","a blue plastic pneumatic hose"] },
  { id:"sr", name:"Snap ring",           en:["a photo of a circlip snap ring","a steel retaining ring with two holes"] },
  { id:"rg", name:"Regulator & flow control",en:["a photo of a pneumatic air pressure regulator with gauge","a small pneumatic flow control valve"] },
  { id:"gb", name:"Gearbox",             en:["a photo of a worm gearbox","an industrial gear reducer housing"] },
  { id:"rb", name:"Root blower", en:["a photo of a gold colored regenerative ring blower with an electric motor","an industrial side channel air blower"] },
  { id:"lb", name:"Linear guide block", en:["a photo of a linear guide carriage block","a metal linear motion bearing block with grease nipple"] },
  { id:"dw", name:"Drawing",en:["a photo of a custom machined metal part","a machined steel component made by a workshop"] }
];
function famById(id){ for(var i=0;i<FAMS.length;i++) if(FAMS[i].id===id) return FAMS[i]; return null; }

/* ================= mesin ================= */
// struktur seperti SAP PM: mesin (functional location level 1) -> bagian (fun loc level 2) -> komponen (BOM)
// struktur mengikuti functional location SAP PM (contoh dari export BOM 27 Okt 2026): plant UVD5 -> mesin -> bagian -> BOM
// Tidak ada mesin bawaan: mesin, fun loc, dan BOM hanya berasal dari Excel yang diimpor di Master data (disimpan di Firestore).
var MACHINES = [];
var SECTIONS = [];
function sectionsOf(machine){ return SECTIONS.filter(function(x){ return x.m===machine; }); }
function sectionOf(machine, code){ for(var i=0;i<SECTIONS.length;i++) if(SECTIONS[i].m===machine && SECTIONS[i].code===code) return SECTIONS[i]; return null; }
// komponen BOM: 1 bagian, atau semua bagian 1 mesin
function bomOf(machine, code){
  var out = {}, list = [];
  (code ? [sectionOf(machine, code)] : sectionsOf(machine)).forEach(function(sc){ if(!sc) return; sc.bom.forEach(function(b){ if(!out[b.mat]){ out[b.mat] = { mat:b.mat, q:0, secs:[] }; list.push(out[b.mat]); } out[b.mat].q += b.q; out[b.mat].secs.push(sc.code); }); });
  return list;
}
function inBom(machine, code, mat){ var sc = code ? [sectionOf(machine, code)] : sectionsOf(machine); return sc.some(function(x){ return x && x.bom.some(function(b){ return b.mat===mat; }); }); }
// where-used: no material ini ada di BOM mesin / bagian mana saja
function whereUsed(mat){ return SECTIONS.filter(function(x){ return x.bom.some(function(b){ return b.mat===mat; }); }); }
function secName(machine, code){ var x = sectionOf(machine, code); return x ? x.name : (code||""); }
function machineById(id){ for(var i=0;i<MACHINES.length;i++) if(MACHINES[i].id===id) return MACHINES[i]; return null; }

/* ================= katalog: tidak ada barang atau foto bawaan =================
   Barang diisi dari Excel BOM (CAT.items), foto dari unggahan di Master data. */
var BASE_PHOTOS = {};
var SAMPLE_SHOTS = [];
var ITEMS_SRC = [];
var AW_NEW = {}, UNIT26 = {};
var ITEMS = [], ITEM_BY = {};
(function(){
  var seed = 7; function rnd(){ seed = (seed*1103515245+12345)%2147483648; return seed/2147483648; }
  ITEMS_SRC.forEach(function(r, i){
    var st = rnd(), status = st<0.55 ? "VM" : (st<0.85 ? "VB" : "S1");
    var it = { mat:r[0], fam:r[1], name:r[2], brand:r[3], spec:r[4], key:r[5], status:status,
      bin:"R"+String(1+Math.floor(i/6)).padStart(2,"0")+"-"+"ABCD"[Math.floor(rnd()*4)]+(1+Math.floor(rnd()*6)),
      stock0: status==="S1" ? 0 : (rnd()<0.12 ? 0 : 1+Math.floor(rnd()*(r[1]==="kn"||r[1]==="mt" ? 4 : 18))),
      unit: UNIT26[r[0]] || (r[1]==="ch" ? "rol" : "pcs") };
    if(r[0]==="2001041") { it.stock0 = 6; it.status = "VM"; }
    if(r[0]==="2001007") { it.stock0 = 4; it.status = "VM"; }
    if(r[0]==="2001012") { it.stock0 = 5; it.status = "VB"; }
    if(r[0]==="2001061") { it.stock0 = 2; it.status = "VB"; }
    if(r[0]==="2001006") { it.stock0 = 0; it.status = "VM"; }
    if(r[0]==="2001003") { it.stock0 = 7; it.status = "VM"; }
    if(r[0]==="2001040") { it.stock0 = 3; it.status = "VM"; }
    if(r[0]==="2001042") { it.stock0 = 2; it.status = "VB"; }
    var LAP = { "2001004":[8,"VM"], "2001014":[6,"VM"], "2001015":[4,"VB"], "2001380":[12,"VM"], "2001400":[3,"VB"], "2001420":[2,"VB"], "2001123":[5,"VM"], "2001302":[40,"VM"], "2001303":[35,"VM"], "2001440":[20,"VM"], "2001441":[50,"VM"], "2001442":[60,"VM"], "2001460":[2,"VB"], "2001202":[3,"VB"], "2001480":[0,"S1"] };
    if(LAP[r[0]]){ it.stock0 = LAP[r[0]][0]; it.status = LAP[r[0]][1]; it.lap = true; }
    if(AW_NEW[r[0]]){ var an = AW_NEW[r[0]]; it.bin = an.bin; it.unit = an.unit; it.stock0 = an.stok; it.status = an.st; it.lap = true; }
    ITEMS.push(it); ITEM_BY[it.mat] = it;
  });
})();
function item(mat){ return ITEM_BY[mat] || null; }

/* ================= katalog dari Excel BOM (diimpor di halaman Master) ================= */
// CAT.machines[id] = { id, name, fl, secs:[{ code, name, bom:[[mat, qty]] }], items:[{ mat, fam, fn, name, brand, spec, key, unit }], t }
// Disimpan bersama data lain (localStorage / Firestore sp_meta "cat-<id>") dan diterapkan ke MACHINES, SECTIONS, ITEMS.
var CAT = { machines:{}, items:{} }, CAT_ORIG = {}, CAT_ADDED = {}, CAT_OVR = {}, EMBS = {};   // EMBS: no material -> { m: label model, e: { kunci foto: embedding base64 } }
function slugOf(s){ return String(s||"").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 24) || "lain"; }
function titleCase(s){
  return String(s||"").toLowerCase().replace(/\s+/g, " ").trim().split(" ").map(function(w){ return /\d/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase()+w.slice(1); }).join(" ");
}
var CAT_FAM_RULES = [
  [/^(BEARING ADAPTER|ADAPTER SLEEVE)/, "ad"], [/^LINEAR (BLOCK|BEARING)/, "lb"], [/^BEARING/, "bb"], [/^ROD END/, "re"],
  [/POTENTIOMETER|VAR\.?\s?RESISTOR/, "pot"], [/^TM\.?\s?BELT|^TIMING BELT/, "tb"], [/^SEALING BELT/, "sb"], [/^CONV\.?\s?BELT|^CONVEYOR BELT/, "cb"],
  [/^V[\.\- ]?\s?BELT/, "vb"], [/^(HYD\.?\s?)?SEAL|^OIL SEAL/, "os"], [/^O.?RING/, "or"], [/^CHAIN/, "ch"], [/^SPROCKET/, "sk"], [/^COUPLING/, "cp"],
  [/KNIFE|SAW BLADE|^BLADE|SLITTER/, "kn"], [/SOL(ENOID)?\.?\s?VALVE/, "sv"], [/^PNEU\.?\s?CYLINDER|^CYLINDER/, "cy"],
  [/^PUSH-IN|CONNECTOR|STUD ELBOW|^FITTING|^SILENCER/, "pf"], [/PROXIMITY|PHOTO|^SENSOR/, "px"], [/CONTACTOR/, "kt"],
  [/^AC MOTOR|^MOTOR|^DC MOTOR|^SERVO MOTOR/, "mt"], [/HOSE CLAMP/, "hc"], [/^(HX)?BOLT|SCREW|WASHER|^(HX)?NUT/, "sc"],
  [/^GR\.?\s?BOX|^GEAR ?BOX/, "gb"], [/^GR\.?\s?MOTOR/, "mt"], [/^(SP\.?\s?)?GEAR/, "gr"], [/^PNEU\.?\s?VALVE/, "sv"], [/^GREASE|^LUBRICANT/, "gs"], [/^TUBE|^HOSE/, "tu"],
  [/SNAP RING|CIRCLIP|RETAINING RING/, "sr"], [/REGULATOR|FLOW CONTROL/, "rg"], [/BLOWER/, "rb"], [/^DWG\.|^PN\.|DRAWING/, "dw"]
];
var CAT_UNITS = { PC:"pcs", PCS:"pcs", EA:"pcs", M:"m", UNI:"unit", SET:"set", ROL:"rol", ROLL:"rol", KG:"kg", L:"l", LTR:"l" };
// "BEARING;6004-ZZ,TIMKEN" -> keluarga, nama, brand, spesifikasi
function catItem(mat, desc, uom){
  var d = String(desc||"").trim(), old = d.charAt(0)==="~"; if(old) d = d.replace(/^~/, "");
  var k = d.indexOf(";"), head, rest;
  if(k>0){ head = d.slice(0, k).trim(); rest = d.slice(k+1).trim(); }
  else { head = d.split(/[ ,]/)[0]; rest = d.slice(head.length).replace(/^[ ,]+/, ""); }
  var parts = rest ? rest.split(",").map(function(x){ return x.trim(); }).filter(Boolean) : [], brand = "–";
  if(parts.length>=2){ var l = parts[parts.length-1]; if(/^[A-Za-z][A-Za-z .&\-]{2,}$/.test(l)){ brand = l.toUpperCase(); parts.pop(); } }
  var up = head.toUpperCase(), fam = null, fn = "";
  CAT_FAM_RULES.some(function(r){ if(r[0].test(up)){ fam = r[1]; return true; } return false; });
  if(!fam){ fam = "x-"+slugOf(head); fn = head.replace(/\.+$/, "").toUpperCase(); }
  var first = parts[0] ? (/\d/.test(parts[0]) ? parts[0].toUpperCase() : titleCase(parts[0])) : "";
  var name = (titleCase(head)+(first ? " "+first : "")).slice(0, 70);
  var spec = parts.join(", ") || d;
  if(old) spec = "Material lama: "+spec;
  var u = String(uom||"").trim().toUpperCase();
  return { mat:String(mat), fam:fam, fn:fn, name:name, brand:brand, spec:spec, key:(parts[0]||head).replace(/\s+/g, ""), unit:CAT_UNITS[u] || (u ? u.toLowerCase() : "pcs"), old:old };
}
// teks keluarga bebas ("BEARING", "ROOT BLOWER", "HXBOLT") -> id keluarga; yang belum dikenal jadi keluarga baru bernama persis seperti teksnya
function catFamFromText(t){
  t = String(t||"").trim(); if(!t || /^#/.test(t)) return null;
  var up = t.toUpperCase(), fam = null;
  CAT_FAM_RULES.some(function(r){ if(r[0].test(up)){ fam = r[1]; return true; } return false; });
  return fam ? { fam:fam, fn:"" } : { fam:"x-"+slugOf(t), fn:up.replace(/\.+$/, "") };
}
function ensureFam(id, name){ if(!famById(id)) FAMS.push({ id:id, name:name || id.replace(/^x-/, "").replace(/-/g, " ").toUpperCase(), en:[] }); }
// grid = baris sheet (array of array). Mengenali kolom dari judulnya: Functional Location, NO Material, Description Material, QTY, UoM.
function catHeader(row){
  var ci = {};
  row.forEach(function(c, i){
    var t = String(c||"").toLowerCase().trim(); if(!t) return;
    if(t.indexOf("function")>=0){ if(t.indexOf("desc")>=0) ci.fd = i; else ci.fl = i; }
    else if(t.indexOf("material")>=0){ if(t.indexOf("desc")>=0) ci.md = i; else ci.mat = i; }
    else if(t==="qty" || t.indexOf("qty")===0 || t.indexOf("jumlah")===0) ci.q = i;
    else if(t.indexOf("uom")>=0 || t.indexOf("satuan")>=0) ci.u = i;
    else if(t==="nama" || t==="nama barang" || t==="name") ci.nm = i;
    else if(t==="brand" || t==="merek" || t==="merk") ci.br = i;
    else if(t.indexOf("spesifikasi")===0 || t==="spec" || t==="specification") ci.sp = i;
    else if(t==="stok" || t==="stock" || t==="stok awal") ci.st = i;
    else if(t==="bin" || t==="rak" || t==="lokasi rak") ci.bn = i;
    else if(t==="family" || t==="keluarga") ci.fm = i;
  });
  return (ci.fl!=null && ci.mat!=null) ? ci : null;
}
function catHasHeader(grid){ for(var i=0;i<Math.min(grid.length, 15);i++) if(catHeader(grid[i])) return true; return false; }
function catParse(grid){
  var hi = -1, ci = null, i;
  for(i=0;i<Math.min(grid.length, 15);i++){ ci = catHeader(grid[i]); if(ci){ hi = i; break; } }
  if(hi<0) return { err:"Kolom 'Functional Location' dan 'NO Material' tidak ditemukan di sheet ini.", machines:[] };
  var machines = {}, order = [], cur = null, n = 0, descOf = {};
  for(i=hi+1;i<grid.length;i++){
    var r = grid[i], fl = String(r[ci.fl]||"").trim();
    if(fl){ cur = fl; if(ci.fd!=null && r[ci.fd]) descOf[fl] = String(r[ci.fd]).trim(); }
    var mat = String(r[ci.mat]==null ? "" : r[ci.mat]).replace(/\s+/g, "");
    if(!cur) continue;
    var parts = cur.split("-"); if(parts.length<2) continue;
    var mfl = parts.slice(0, 2).join("-"), code = parts.length>2 ? parts.slice(2).join("-") : "MAIN";
    var m = machines[mfl]; if(!m){ m = machines[mfl] = { fl:mfl, id:parts[1], desc:"", secs:{}, order:[] }; order.push(mfl); }
    if(parts.length===2 && descOf[cur]) m.desc = descOf[cur];
    if(!/^\d{5,12}$/.test(mat)){ if(parts.length>2 && !m.secs[code]){ m.secs[code] = { code:code, fl:cur, desc:descOf[cur]||"", rows:[], map:{} }; m.order.push(code); } continue; }
    var sc = m.secs[code]; if(!sc){ sc = m.secs[code] = { code:code, fl:cur, desc:descOf[cur]||"", rows:[], map:{} }; m.order.push(code); }
    if(!sc.desc && descOf[cur]) sc.desc = descOf[cur];
    var q = parseFloat(String(r[ci.q]==null ? "" : r[ci.q]).replace(",", ".")); if(!isFinite(q) || q<=0) q = 1;
    var dm = ci.md!=null ? String(r[ci.md]||"").trim() : "", uom = ci.u!=null ? String(r[ci.u]||"").trim() : "";
    function cell(k){ var v = ci[k]!=null && r[ci[k]]!=null ? String(r[ci[k]]).trim() : ""; return /^#/.test(v) ? "" : v; }
    if(sc.map[mat]){ sc.map[mat].q += q; } else { var row = { mat:mat, desc:dm, q:q, uom:uom, nm:cell("nm"), br:cell("br"), sp:cell("sp"), st:cell("st"), bn:cell("bn"), fm:cell("fm") }; sc.map[mat] = row; sc.rows.push(row); n++; }
    if(sc.map[mat]){ var rw = sc.map[mat]; ["nm","br","sp","st","bn","fm"].forEach(function(k){ if(!rw[k]) rw[k] = cell(k); }); }
  }
  return { err:"", rows:n, machines:order.map(function(k){ var m = machines[k]; return { fl:m.fl, id:m.id, desc:m.desc, secs:m.order.map(function(c){ var s = m.secs[c]; return { code:s.code, fl:s.fl, desc:s.desc, rows:s.rows }; }) }; }) };
}
// nama bagian dari deskripsi SAP: buang nama mesin di belakangnya ("UNWIND 01 FACIAL INTERFOLD 42" -> "Unwind 01")
function catSecName(desc, mdesc){
  var d = String(desc||"").trim().replace(/\s+/g, " ");
  if(mdesc && d.toUpperCase().slice(-mdesc.length)===mdesc.toUpperCase() && d.length>mdesc.length) d = d.slice(0, d.length-mdesc.length).trim();
  d = d.replace(/\s+(FACIAL|FC|INTE?R?FOLD(ER)?)\s*(INTE?R?FOLD(ER)?)?\s*\d+([A-Z]?)$/i, function(m, a, b, c, d2, x){ return x ? " "+x : ""; }).replace(/\s+OK$/i, "");
  return titleCase(d) || "Bagian";
}
// m = hasil catParse untuk satu mesin, pick = { kode: { on, name } }
function catBuild(m, name, pick){
  var items = {}, secs = [];
  m.secs.forEach(function(s){
    var p = pick[s.code]; if(!p || !p.on || !s.rows.length) return;
    secs.push({ code:s.code, name:p.name || s.code, bom:s.rows.map(function(r){
      var it = items[r.mat] || (items[r.mat] = catItem(r.mat, r.desc, r.uom));
      if(r.nm && !it.exName){ it.name = r.nm; it.exName = 1; }
      if(r.br && !it.exBrand){ it.brand = r.br.toUpperCase(); it.exBrand = 1; }
      if(r.sp && !it.exSpec){ it.spec = r.sp; it.exSpec = 1; }
      if(r.bn && !it.bin) it.bin = r.bn;
      if(r.fm && !it.exFam){ var f = catFamFromText(r.fm); if(f){ it.fam = f.fam; it.fn = f.fn; it.exFam = 1; } }
      if(r.st!=="" && r.st!=null && it.stok==null){ var sv = parseInt(String(r.st).replace(/[^\d]/g, ""), 10); if(isFinite(sv)) it.stok = sv; }
      return [r.mat, r.q]; }) });
  });
  return { id:m.id, name:name, fl:m.fl, secs:secs, items:Object.keys(items).map(function(k){ return items[k]; }), t:Date.now() };
}
function catPurgeSeed(id){ if(S && S.hist) S.hist = S.hist.filter(function(h){ return !(h.m===id && h.by==="seed"); }); }
function catIdx(list, id){ for(var i=0;i<list.length;i++) if(list[i].id===id) return i; return -1; }
// pasang CAT ke MACHINES / SECTIONS / ITEMS (bisa dipanggil berulang)
function applyCat(){
  Object.keys(CAT_ORIG).forEach(function(id){
    var o = CAT_ORIG[id], i = catIdx(MACHINES, id);
    SECTIONS = SECTIONS.filter(function(x){ return x.m!==id; }).concat(o.secs);
    if(o.mach){ if(i>=0) MACHINES[i] = o.mach; else MACHINES.push(o.mach); } else if(i>=0) MACHINES.splice(i, 1);
  });
  CAT_ORIG = {};
  Object.keys(CAT_OVR).forEach(function(mat){ var it = ITEM_BY[mat]; if(it) Object.keys(CAT_OVR[mat]).forEach(function(k){ it[k] = CAT_OVR[mat][k]; }); });
  CAT_OVR = {};
  Object.keys(CAT_ADDED).forEach(function(mat){ delete ITEM_BY[mat]; });
  ITEMS = ITEMS.filter(function(it){ return !CAT_ADDED[it.mat]; }); CAT_ADDED = {};
  Object.keys(CAT.machines).forEach(function(id){
    var c = CAT.machines[id], i = catIdx(MACHINES, id), old = i>=0 ? MACHINES[i] : null;
    CAT_ORIG[id] = { mach:old, secs:SECTIONS.filter(function(x){ return x.m===id; }) };
    var mo = { id:id, name:c.name || (old && old.name) || id, fl:c.fl, secs:[], imp:true };
    if(old) MACHINES[i] = mo; else MACHINES.push(mo);
    SECTIONS = SECTIONS.filter(function(x){ return x.m!==id; });
    c.secs.forEach(function(s){ SECTIONS.push({ m:id, code:s.code, name:s.name, fl:c.fl+"-"+s.code, bom:s.bom.map(function(b){ return { mat:String(b[0]), q:b[1] }; }), imp:true }); });
    (c.items||[]).forEach(function(r){
      if(ITEM_BY[r.mat]) return;
      ensureFam(r.fam, r.fn);
      var it = { mat:r.mat, fam:r.fam, name:r.name, brand:r.brand, spec:r.spec, key:r.key, status:"VM", bin:r.bin || "–", stock0:0, unit:r.unit, imp:true };
      ITEMS.push(it); ITEM_BY[it.mat] = it; CAT_ADDED[it.mat] = 1;
    });
  });
  // hasil edit di Master data: berlaku untuk no material itu di semua mesin & fun loc
  Object.keys(CAT.items||{}).forEach(function(mat){
    var r = CAT.items[mat], it = ITEM_BY[mat];
    if(r.fam) ensureFam(r.fam, r.fn);
    if(!it){
      it = { mat:mat, fam:r.fam||"x-lain", name:r.name||mat, brand:r.brand||"–", spec:r.spec||"", key:r.key||mat, status:"VM", bin:"–", stock0:0, unit:r.unit||"pcs", imp:true };
      ITEMS.push(it); ITEM_BY[mat] = it; CAT_ADDED[mat] = 1; return;
    }
    if(!CAT_ADDED[mat]){ CAT_OVR[mat] = {}; ["fam","name","brand","spec","key","unit"].forEach(function(k){ CAT_OVR[mat][k] = it[k]; }); }
    ["fam","name","brand","spec","key","unit"].forEach(function(k){ if(r[k]!=null && r[k]!=="") it[k] = r[k]; });
  });
  // no material di BOM yang datanya tidak ada (mis. bekas katalog contoh yang sudah dihapus): buat data sementara supaya aplikasi tidak error
  SECTIONS.forEach(function(sc){ sc.bom.forEach(function(b){
    if(ITEM_BY[b.mat]) return;
    ensureFam("x-lain", "Lain-lain");
    var it = { mat:b.mat, fam:"x-lain", name:"Material "+b.mat+" (data belum lengkap)", brand:"–", spec:"Nama dan jenis belum diisi. Lengkapi di Master data.", key:b.mat, status:"VM", bin:"–", stock0:0, unit:"pcs", imp:true };
    ITEMS.push(it); ITEM_BY[b.mat] = it; CAT_ADDED[b.mat] = 1;
  }); });
}

/* ---- edit dinamis dari Master data: mesin -> fun loc -> material ---- */
function catSave(){ applyCat(); ITEMS.forEach(function(it){ if(S.stock[it.mat]==null) S.stock[it.mat] = it.stock0; }); saveState(); }
// mesin bawaan (contoh) disalin ke CAT saat pertama diedit; setelah itu isinya milik pengguna
function catAdopt(id){
  if(CAT.machines[id]) return CAT.machines[id];
  var m = machineById(id); if(!m) return null;
  var c = { id:id, name:m.name, fl:m.fl, secs:sectionsOf(id).map(function(x){ return { code:x.code, name:x.name, bom:x.bom.map(function(b){ return [b.mat, b.q]; }) }; }), items:[], t:Date.now(), adopted:true };
  CAT.machines[id] = c; return c;
}
function catSec(c, code){ for(var i=0;i<c.secs.length;i++) if(c.secs[i].code===code) return c.secs[i]; return null; }
function catNewMachine(code, name){
  code = String(code||"").trim().toUpperCase().replace(/\s+/g, ""); name = String(name||"").trim();
  if(!code) return { err:"Isi kode mesin (mis. UVD5-FCI50)." };
  var parts = code.split("-"), id = parts.length>1 ? parts.slice(1).join("-") : code, fl = parts.length>1 ? code : "UVD5-"+code;
  if(machineById(id)) return { err:"Mesin dengan kode "+id+" sudah ada." };
  CAT.machines[id] = { id:id, name:name || id, fl:fl, secs:[], items:[], t:Date.now() };
  catSave(); return { id:id };
}
function catMachineSet(id, patch){ var c = catAdopt(id); if(!c) return; if(patch.name!=null) c.name = String(patch.name).trim() || c.name; c.t = Date.now(); catSave(); }
function catRemoveMachine(id){ delete CAT.machines[id]; catSave(); }
function catAddSec(id, code, name){
  var c = catAdopt(id); if(!c) return { err:"Mesin tidak ditemukan." };
  code = String(code||"").trim().toUpperCase().replace(/\s+/g, ""); if(!code) return { err:"Isi kode fun loc (mis. UNW01)." };
  if(catSec(c, code)) return { err:"Fun loc "+code+" sudah ada di mesin ini." };
  c.secs.push({ code:code, name:String(name||"").trim() || code, bom:[] }); c.t = Date.now(); catSave(); return { code:code };
}
function catRenameSec(id, code, name){ var c = catAdopt(id), s = c && catSec(c, code); if(!s) return; s.name = String(name||"").trim() || code; c.t = Date.now(); catSave(); }
function catDelSec(id, code){ var c = catAdopt(id); if(!c) return; c.secs = c.secs.filter(function(s){ return s.code!==code; }); c.t = Date.now(); catSave(); }
function catSetQty(id, code, mat, q){ var c = catAdopt(id), s = c && catSec(c, code); if(!s) return; q = parseFloat(String(q).replace(",", ".")); if(!isFinite(q) || q<=0) return; s.bom.forEach(function(b){ if(String(b[0])===mat) b[1] = q; }); c.t = Date.now(); catSave(); }
function catDelMat(id, code, mat){ var c = catAdopt(id), s = c && catSec(c, code); if(!s) return; s.bom = s.bom.filter(function(b){ return String(b[0])!==mat; }); c.t = Date.now(); catSave(); }
// info = { name, brand, spec, fam, fn, unit } (dipakai hanya kalau no material belum ada di katalog)
function catAddMat(id, code, mat, q, info){
  var c = catAdopt(id), s = c && catSec(c, code); if(!s) return { err:"Pilih fun loc dulu." };
  mat = String(mat||"").replace(/\s+/g, ""); if(!/^\d{4,12}$/.test(mat)) return { err:"No material harus angka (4–12 digit)." };
  if(s.bom.some(function(b){ return String(b[0])===mat; })) return { err:mat+" sudah ada di fun loc ini." };
  q = parseFloat(String(q==null ? 1 : q).replace(",", ".")); if(!isFinite(q) || q<=0) q = 1;
  var isNew = !ITEM_BY[mat];
  if(isNew){
    info = info || {}; if(!String(info.name||"").trim()) return { err:"No material baru: isi nama barangnya." };
    var fam = info.fam || "x-lain";
    CAT.items[mat] = { fam:fam, fn:info.fn || "", name:String(info.name).trim(), brand:String(info.brand||"").trim() || "–", spec:String(info.spec||"").trim(), key:String(info.key||"").trim() || mat, unit:String(info.unit||"").trim() || "pcs" };
  }
  s.bom.push([mat, q]); c.t = Date.now(); catSave(); return { mat:mat, isNew:isNew };
}
// ubah data barang: berlaku di semua mesin
function catSetItem(mat, patch){
  var cur = CAT.items[mat] || {}, it = ITEM_BY[mat]; if(!it) return;
  Object.keys(patch).forEach(function(k){ cur[k] = patch[k]; });
  if(patch.name!=null && !CAT.items[mat] && patch.key==null) cur.key = it.key;
  CAT.items[mat] = cur; catSave();
}
function catNewFam(name){
  name = String(name||"").trim(); if(!name) return null;
  var id = "x-"+slugOf(name); ensureFam(id, name); return { id:id, fn:name };
}

/* ================= history pemakaian per mesin & bagian (contoh, seperti ZM148 / MB51) ================= */
function seedHistory(){
  var seed = 11; function rnd(){ seed = (seed*1103515245+12345)%2147483648; return seed/2147483648; }
  var h = [], t = todayStr(), must = { "2001041":1, "2001007":1, "2001012":1, "2001061":1 };
  SECTIONS.forEach(function(sc){
    if(CAT.machines[sc.m] && !CAT.machines[sc.m].adopted) return;   // mesin hasil impor BOM asli: tidak diberi history karangan
    sc.bom.forEach(function(b, k){
      if(!(must[b.mat] || rnd()<0.6)) return;
      var n = 1+Math.floor(rnd()*3), d = -(8+Math.floor(rnd()*70)+k*7);
      for(var i=0;i<n;i++){ h.push({ m:sc.m, s:sc.code, mat:b.mat, d:addDays(t, d), q:1+(rnd()<0.2 ? 1 : 0), by:"seed" }); d -= 40+Math.floor(rnd()*140); }
    });
  });
  return h;
}

/* ================= state ================= */
var S = { stock:{}, hist:[], seq:0, v:4, known:{} }, ORDERS = [], PHOTOS = {};   // PHOTOS: mat -> [dataURL] (foto tambahan dari master data)
function resetState(){ S = { stock:{}, hist:seedHistory(), seq:0, v:4, known:{} }; ITEMS.forEach(function(it){ S.stock[it.mat] = it.stock0; }); ORDERS = []; PHOTOS = {}; EMBS = {}; seedMaint2(); }
function stockOf(mat){ var s = S.stock[mat]; return s==null ? 0 : s; }
// stok barang hasil impor BOM belum diketahui sampai tim sparepart mengisinya (di Master data); barang bawaan POC selalu dianggap diketahui
function stockKnown(mat){ var it = ITEM_BY[mat]; return !(it && it.imp) || !!(S.known && S.known[mat]); }
// stok yang sudah dipesan tapi belum diserahkan
function reservedOf(mat){ var n = 0; ORDERS.forEach(function(o){ if(o.status==="selesai" || o.status==="batal") return; o.items.forEach(function(x){ if(x.mat===mat && !x.res) n += x.q; }); }); return n; }
function photosOf(mat){ return (BASE_PHOTOS[mat]||[]).concat(PHOTOS[mat]||[]); }
function lastUse(machine, mat, code){ var best = null; S.hist.forEach(function(h){ if(h.m===machine && h.mat===mat && (!code || h.s===code) && (!best || h.d>best.d)) best = h; }); return best; }
function machineHistory(machine){
  var by = {};
  S.hist.forEach(function(h){ if(h.m!==machine) return; var x = by[h.mat] || (by[h.mat] = { mat:h.mat, n:0, q:0, last:"" }); x.n++; x.q += h.q; if(h.d>x.last) x.last = h.d; });
  return Object.keys(by).map(function(k){ return by[k]; }).sort(function(a, b){ return a.last<b.last ? 1 : -1; });
}
function usedOn(mat){ var r = {}; S.hist.forEach(function(h){ if(h.mat===mat){ if(!r[h.m] || h.d>r[h.m]) r[h.m] = h.d; } }); return r; }

/* ================= pencarian teks ================= */
function norm(s){ return String(s||"").toLowerCase().replace(/[×x]/g,"x").replace(/[^a-z0-9.,x ]+/g," ").replace(/\s+/g," ").trim(); }
function searchText(q, machine){
  q = norm(q); if(!q) return [];
  var words = q.split(" ");
  var out = [];
  ITEMS.forEach(function(it){
    var f = famById(it.fam), hay = norm([it.mat, it.name, it.brand, it.spec, it.key, f.name, it.bin].join(" ")), hayc = hay.replace(/\s/g,"");
    var sc = 0, ok = true;
    words.forEach(function(w){ if(hay.indexOf(w)>=0) sc += w.length; else if(hayc.indexOf(w.replace(/\s/g,""))>=0) sc += w.length*0.8; else ok = false; });
    if(!ok) return;
    if(it.mat===q) sc += 50;
    if(machine && inBom(machine, null, it.mat)) sc += 15;
    if(machine && lastUse(machine, it.mat)) sc += 20;
    out.push({ it:it, score:sc });
  });
  out.sort(function(a, b){ return b.score-a.score; });
  return out.map(function(x){ return x.it; });
}
// urutan kandidat: ada di BOM bagian ini, lalu BOM mesin ini, lalu pernah dipakai, lalu kemiripan foto, lalu stok
function rankFamily(famIds, machine, photoSim, code){
  var list = ITEMS.filter(function(it){ return famIds.indexOf(it.fam)>=0; });
  function tier(it){ if(!machine) return 3; if(code && inBom(machine, code, it.mat)) return 0; if(inBom(machine, null, it.mat)) return 1; if(lastUse(machine, it.mat)) return 2; return 3; }
  // ada hasil foto: kemiripan foto tetap paling berpengaruh, BOM / history jadi tambahan nilai
  function score(it){ var p = (photoSim && photoSim[it.mat]) || 0, t = tier(it); return p + (t===0 ? 0.25 : t===1 ? 0.12 : t===2 ? 0.06 : 0); }
  var hasPhoto = photoSim && Object.keys(photoSim).length;
  list.sort(function(a, b){
    if(hasPhoto){ var sa = score(a), sb = score(b); if(Math.abs(sa-sb)>0.005) return sb-sa; }
    var ta = tier(a), tb = tier(b); if(ta!==tb) return ta-tb;
    var ua = machine && lastUse(machine, a.mat, code), ub = machine && lastUse(machine, b.mat, code);
    if(!!ua!==!!ub) return ua ? -1 : 1;
    if(ua && ub && ua.d!==ub.d) return ua.d<ub.d ? 1 : -1;
    var pa = (photoSim && photoSim[a.mat]) || 0, pb = (photoSim && photoSim[b.mat]) || 0;
    if(Math.abs(pa-pb)>0.005) return pb-pa;
    var fa = famIds.indexOf(a.fam), fb = famIds.indexOf(b.fam); if(fa!==fb) return fa-fb;
    return (stockOf(b.mat)>0) - (stockOf(a.mat)>0) || a.name.localeCompare(b.name);
  });
  return list;
}

/* ================= order ================= */
function newOrder(o){
  S.seq++;
  var ord = { id:"SPO-"+todayStr().slice(5).replace("-","")+"-"+String(S.seq).padStart(3,"0"), ts:Date.now(), name:o.name, machine:o.machine, sec:o.sec||"", note:o.note||"", urgent:!!o.urgent,
    items:o.items.map(function(x){ return { mat:x.mat, q:x.q, cand:!!x.cand, res:null }; }), status:"baru", log:[{ t:Date.now(), s:"baru" }] };
  ORDERS.push(ord); return ord;
}
function orderById(id){ for(var i=0;i<ORDERS.length;i++) if(ORDERS[i].id===id) return ORDERS[i]; return null; }
function setOrderStatus(o, s){ o.status = s; o.log.push({ t:Date.now(), s:s }); }
// serah terima: barang yang cocok dipakai (stok berkurang, masuk history mesin), kandidat yang tidak cocok kembali ke rak
function closeOrder(o){
  o.items.forEach(function(x){
    if(x.res==="pakai"){ S.stock[x.mat] = Math.max(0, stockOf(x.mat)-x.q); S.hist.push({ m:o.machine, s:o.sec||"", mat:x.mat, d:todayStr(), q:x.q, by:o.id }); }
  });
  setOrderStatus(o, "selesai");
}
var STATUS_LBL = { baru:["Menunggu disiapkan","warn"], siapkan:["Sedang disiapkan","info"], siap:["Siap diambil","ok"], selesai:["Selesai","dim"], batal:["Dibatalkan","dim"] };

/* ================= gambar ilustrasi per keluarga (dipakai kalau belum ada foto) ================= */
function famSvg(fam, size){
  var s = size||64, c = "currentColor", g = "";
  switch(fam){
    case "bb": g = '<circle cx="32" cy="32" r="26" fill="none" stroke="'+c+'" stroke-width="5"/><circle cx="32" cy="32" r="12" fill="none" stroke="'+c+'" stroke-width="4"/>'+[0,1,2,3,4,5,6,7].map(function(i){ var a = i*Math.PI/4; return '<circle cx="'+(32+19*Math.cos(a)).toFixed(1)+'" cy="'+(32+19*Math.sin(a)).toFixed(1)+'" r="3.4" fill="'+c+'"/>'; }).join(""); break;
    case "re": g = '<circle cx="32" cy="20" r="15" fill="none" stroke="'+c+'" stroke-width="4"/><circle cx="32" cy="20" r="6" fill="none" stroke="'+c+'" stroke-width="3"/><rect x="27" y="34" width="10" height="26" fill="none" stroke="'+c+'" stroke-width="3"/>'+[38,43,48,53].map(function(y){ return '<line x1="27" y1="'+y+'" x2="37" y2="'+(y+3)+'" stroke="'+c+'" stroke-width="1.6"/>'; }).join(""); break;
    case "pot": g = '<rect x="12" y="22" width="40" height="26" rx="4" fill="none" stroke="'+c+'" stroke-width="4"/><rect x="29" y="6" width="6" height="16" fill="'+c+'"/><line x1="20" y1="48" x2="20" y2="58" stroke="'+c+'" stroke-width="3"/><line x1="32" y1="48" x2="32" y2="58" stroke="'+c+'" stroke-width="3"/><line x1="44" y1="48" x2="44" y2="58" stroke="'+c+'" stroke-width="3"/>'; break;
    case "pb": g = '<path d="M8 50 H56 V44 H46 A16 16 0 1 0 18 44 H8 Z" fill="none" stroke="'+c+'" stroke-width="4" stroke-linejoin="round"/><circle cx="32" cy="30" r="7" fill="none" stroke="'+c+'" stroke-width="3"/>'; break;
    case "vb": g = '<rect x="6" y="14" width="52" height="36" rx="18" fill="none" stroke="'+c+'" stroke-width="7"/>'; break;
    case "tb": g = '<rect x="6" y="14" width="52" height="36" rx="18" fill="none" stroke="'+c+'" stroke-width="4"/>'+[14,20,26,32,38,44,50].map(function(x){ return '<rect x="'+(x-1.5)+'" y="17" width="3" height="4" fill="'+c+'"/><rect x="'+(x-1.5)+'" y="43" width="3" height="4" fill="'+c+'"/>'; }).join(""); break;
    case "os": g = '<circle cx="32" cy="32" r="24" fill="none" stroke="'+c+'" stroke-width="8"/><circle cx="32" cy="32" r="13" fill="none" stroke="'+c+'" stroke-width="2"/>'; break;
    case "or": g = '<circle cx="32" cy="32" r="22" fill="none" stroke="'+c+'" stroke-width="5"/>'; break;
    case "ch": g = [0,1,2].map(function(i){ return '<rect x="'+(4+i*19)+'" y="22" width="22" height="20" rx="10" fill="none" stroke="'+c+'" stroke-width="3.5"/><circle cx="'+(15+i*19)+'" cy="32" r="3" fill="'+c+'"/>'; }).join(""); break;
    case "sk": g = '<circle cx="32" cy="32" r="20" fill="none" stroke="'+c+'" stroke-width="5"/><circle cx="32" cy="32" r="6" fill="none" stroke="'+c+'" stroke-width="3"/>'+[0,1,2,3,4,5,6,7,8,9,10,11].map(function(i){ var a = i*Math.PI/6; return '<circle cx="'+(32+25*Math.cos(a)).toFixed(1)+'" cy="'+(32+25*Math.sin(a)).toFixed(1)+'" r="3" fill="'+c+'"/>'; }).join(""); break;
    case "cp": g = '<rect x="6" y="20" width="22" height="24" rx="3" fill="none" stroke="'+c+'" stroke-width="4"/><rect x="36" y="20" width="22" height="24" rx="3" fill="none" stroke="'+c+'" stroke-width="4"/><rect x="28" y="24" width="8" height="16" fill="'+c+'"/>'; break;
    case "kn": g = '<circle cx="32" cy="32" r="24" fill="none" stroke="'+c+'" stroke-width="3"/>'+[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15].map(function(i){ var a = i*Math.PI/8, b = a+0.2; return '<line x1="'+(32+24*Math.cos(a)).toFixed(1)+'" y1="'+(32+24*Math.sin(a)).toFixed(1)+'" x2="'+(32+29*Math.cos(b)).toFixed(1)+'" y2="'+(32+29*Math.sin(b)).toFixed(1)+'" stroke="'+c+'" stroke-width="2.4"/>'; }).join("")+'<circle cx="32" cy="32" r="7" fill="none" stroke="'+c+'" stroke-width="3"/>'; break;
    case "sv": g = '<rect x="8" y="34" width="48" height="18" rx="2" fill="none" stroke="'+c+'" stroke-width="4"/><rect x="22" y="10" width="20" height="24" rx="2" fill="none" stroke="'+c+'" stroke-width="4"/><circle cx="16" cy="43" r="3" fill="'+c+'"/><circle cx="48" cy="43" r="3" fill="'+c+'"/>'; break;
    case "cy": g = '<rect x="6" y="22" width="36" height="20" rx="3" fill="none" stroke="'+c+'" stroke-width="4"/><line x1="42" y1="32" x2="60" y2="32" stroke="'+c+'" stroke-width="4"/><rect x="10" y="18" width="5" height="4" fill="'+c+'"/><rect x="32" y="18" width="5" height="4" fill="'+c+'"/>'; break;
    case "pf": g = '<rect x="22" y="6" width="20" height="16" rx="3" fill="none" stroke="'+c+'" stroke-width="4"/><rect x="26" y="22" width="12" height="14" fill="none" stroke="'+c+'" stroke-width="3"/>'+[38,44,50].map(function(y){ return '<line x1="26" y1="'+y+'" x2="38" y2="'+(y+3)+'" stroke="'+c+'" stroke-width="2"/>'; }).join("")+'<rect x="26" y="36" width="12" height="20" fill="none" stroke="'+c+'" stroke-width="3"/>'; break;
    case "px": g = '<rect x="20" y="6" width="24" height="40" rx="2" fill="none" stroke="'+c+'" stroke-width="4"/>'+[14,20,26,32,38].map(function(y){ return '<line x1="20" y1="'+y+'" x2="44" y2="'+(y+2)+'" stroke="'+c+'" stroke-width="1.6"/>'; }).join("")+'<path d="M32 46 C32 54 44 56 52 60" fill="none" stroke="'+c+'" stroke-width="3"/>'; break;
    case "mt": g = '<rect x="8" y="16" width="36" height="32" rx="6" fill="none" stroke="'+c+'" stroke-width="4"/><line x1="44" y1="32" x2="58" y2="32" stroke="'+c+'" stroke-width="5"/>'+[22,28,34,40].map(function(y){ return '<line x1="12" y1="'+y+'" x2="40" y2="'+y+'" stroke="'+c+'" stroke-width="1.6"/>'; }).join("")+'<rect x="12" y="48" width="28" height="6" fill="'+c+'"/>'; break;
    case "kt": g = '<rect x="12" y="8" width="40" height="48" rx="3" fill="none" stroke="'+c+'" stroke-width="4"/>'+[20,32,44].map(function(x){ return '<circle cx="'+x+'" cy="16" r="3" fill="'+c+'"/><circle cx="'+x+'" cy="48" r="3" fill="'+c+'"/>'; }).join("")+'<rect x="22" y="26" width="20" height="12" fill="none" stroke="'+c+'" stroke-width="3"/>'; break;
    case "hc": g = '<circle cx="32" cy="34" r="20" fill="none" stroke="'+c+'" stroke-width="4"/><rect x="22" y="6" width="20" height="10" rx="2" fill="none" stroke="'+c+'" stroke-width="3"/><line x1="26" y1="11" x2="38" y2="11" stroke="'+c+'" stroke-width="2"/>'+[0,1,2,3,4,5].map(function(i){ var a = 1.2+i*0.55; return '<line x1="'+(32+16*Math.cos(a)).toFixed(1)+'" y1="'+(34+16*Math.sin(a)).toFixed(1)+'" x2="'+(32+19*Math.cos(a)).toFixed(1)+'" y2="'+(34+19*Math.sin(a)).toFixed(1)+'" stroke="'+c+'" stroke-width="1.6"/>'; }).join(""); break;
    case "sb": g = '<rect x="4" y="22" width="56" height="20" rx="10" fill="none" stroke="'+c+'" stroke-width="3"/><rect x="10" y="27" width="44" height="10" rx="5" fill="none" stroke="'+c+'" stroke-width="1.5" stroke-dasharray="3 2"/>'; break;
    case "cb": g = '<rect x="4" y="18" width="56" height="28" rx="14" fill="none" stroke="'+c+'" stroke-width="4"/><circle cx="18" cy="32" r="6" fill="none" stroke="'+c+'" stroke-width="2.5"/><circle cx="46" cy="32" r="6" fill="none" stroke="'+c+'" stroke-width="2.5"/>'; break;
    case "sc": g = '<rect x="22" y="6" width="20" height="12" rx="2" fill="none" stroke="'+c+'" stroke-width="4"/><rect x="27" y="18" width="10" height="40" fill="none" stroke="'+c+'" stroke-width="3"/>'+[24,30,36,42,48].map(function(y){ return '<line x1="27" y1="'+y+'" x2="37" y2="'+(y+3)+'" stroke="'+c+'" stroke-width="1.6"/>'; }).join(""); break;
    case "gr": g = '<circle cx="32" cy="32" r="18" fill="none" stroke="'+c+'" stroke-width="4"/><circle cx="32" cy="32" r="6" fill="none" stroke="'+c+'" stroke-width="3"/>'+[0,1,2,3,4,5,6,7,8,9].map(function(i){ var a = i*Math.PI/5; return '<rect x="'+(32+21*Math.cos(a)-3).toFixed(1)+'" y="'+(32+21*Math.sin(a)-3).toFixed(1)+'" width="6" height="6" fill="'+c+'" transform="rotate('+(i*36)+' '+(32+21*Math.cos(a)).toFixed(1)+' '+(32+21*Math.sin(a)).toFixed(1)+')"/>'; }).join(""); break;
    case "dw": g = '<rect x="8" y="8" width="48" height="48" rx="3" fill="none" stroke="'+c+'" stroke-width="3"/><circle cx="26" cy="30" r="9" fill="none" stroke="'+c+'" stroke-width="2.5"/><line x1="26" y1="18" x2="26" y2="42" stroke="'+c+'" stroke-width="1" stroke-dasharray="2 2"/><line x1="14" y1="30" x2="38" y2="30" stroke="'+c+'" stroke-width="1" stroke-dasharray="2 2"/><line x1="40" y1="44" x2="52" y2="44" stroke="'+c+'" stroke-width="2"/><line x1="40" y1="49" x2="50" y2="49" stroke="'+c+'" stroke-width="2"/>'; break;
    case "ad": g = '<path d="M14 20 L50 24 L50 40 L14 44 Z" fill="none" stroke="'+c+'" stroke-width="3.5" stroke-linejoin="round"/><line x1="30" y1="22" x2="30" y2="42" stroke="'+c+'" stroke-width="2"/><rect x="50" y="18" width="8" height="28" rx="2" fill="none" stroke="'+c+'" stroke-width="3"/>'; break;
    case "gs": g = '<rect x="16" y="16" width="32" height="40" rx="4" fill="none" stroke="'+c+'" stroke-width="4"/><rect x="20" y="8" width="24" height="8" rx="2" fill="'+c+'"/><path d="M24 34 q8 -8 16 0 q-8 8 -16 0" fill="'+c+'"/>'; break;
    case "tu": g = [0,1,2].map(function(i){ return '<ellipse cx="32" cy="32" rx="'+(24-i*7)+'" ry="'+(16-i*4)+'" fill="none" stroke="'+c+'" stroke-width="3.5"/>'; }).join(""); break;
    case "sr": g = '<path d="M20 50 A20 20 0 1 1 44 50" fill="none" stroke="'+c+'" stroke-width="6" stroke-linecap="round"/><circle cx="18" cy="52" r="3.5" fill="none" stroke="'+c+'" stroke-width="2"/><circle cx="46" cy="52" r="3.5" fill="none" stroke="'+c+'" stroke-width="2"/>'; break;
    case "rg": g = '<rect x="22" y="28" width="20" height="26" rx="2" fill="none" stroke="'+c+'" stroke-width="4"/><circle cx="32" cy="16" r="10" fill="none" stroke="'+c+'" stroke-width="3.5"/><line x1="32" y1="16" x2="37" y2="11" stroke="'+c+'" stroke-width="2.5"/><line x1="8" y1="40" x2="22" y2="40" stroke="'+c+'" stroke-width="4"/><line x1="42" y1="40" x2="56" y2="40" stroke="'+c+'" stroke-width="4"/>'; break;
    case "gb": g = '<rect x="10" y="18" width="34" height="32" rx="4" fill="none" stroke="'+c+'" stroke-width="4"/><circle cx="27" cy="34" r="8" fill="none" stroke="'+c+'" stroke-width="3"/><line x1="44" y1="34" x2="58" y2="34" stroke="'+c+'" stroke-width="5"/><rect x="18" y="8" width="18" height="10" fill="none" stroke="'+c+'" stroke-width="3"/>'; break;
    case "rb": g = '<circle cx="32" cy="38" r="20" fill="none" stroke="'+c+'" stroke-width="4"/><circle cx="32" cy="38" r="7" fill="none" stroke="'+c+'" stroke-width="3"/><rect x="22" y="6" width="20" height="14" rx="3" fill="none" stroke="'+c+'" stroke-width="3.5"/>'; break;
    case "lb": g = '<rect x="6" y="40" width="52" height="8" rx="1" fill="none" stroke="'+c+'" stroke-width="3"/><rect x="16" y="18" width="32" height="22" rx="3" fill="none" stroke="'+c+'" stroke-width="4"/><line x1="32" y1="18" x2="32" y2="40" stroke="'+c+'" stroke-width="2"/>'; break;
    default: g = '<rect x="10" y="10" width="44" height="44" rx="6" fill="none" stroke="'+c+'" stroke-width="4"/>';
  }
  return '<svg viewBox="0 0 64 64" width="'+s+'" height="'+s+'" aria-hidden="true">'+g+'</svg>';
}
function thumbHtml(it, cls){
  var ph = photosOf(it.mat);
  return ph.length ? '<img class="'+(cls||"thumb")+'" src="'+esc(ph[0])+'" alt="'+esc(it.name)+'" loading="lazy">' : '<span class="'+(cls||"thumb")+' ill" aria-hidden="true">'+famSvg(it.fam)+'</span>';
}

/* ================= simpan & sinkron (Firestore kalau online, localStorage kalau offline) ================= */
var IN_FRAME = true; try{ IN_FRAME = window.self !== window.top; }catch(e){ IN_FRAME = true; }
var LS_KEY = "sp-sim-v4";
var FB_CONFIG = { apiKey:"AIzaSyBBRo7tTq25VAaES42pEbTlH1_9jvhAm4Y", authDomain:"packaging-wms.firebaseapp.com", projectId:"packaging-wms", storageBucket:"packaging-wms.firebasestorage.app", messagingSenderId:"808365853689", appId:"1:808365853689:web:4171dfd98ce30776a40b28" };
var STORE = { mode:"local", state:"off", msg:"", db:null, synced:{ meta:"", orders:{}, photos:{}, cat:{}, emb:{} }, raw:{ meta:null, orders:{}, photos:{}, cat:{}, emb:{} }, ready:{}, onChange:null, booted:false };
function snapshotAll(){
  var o = { meta:JSON.stringify(S), orders:{}, photos:{}, cat:{}, emb:{} };
  ORDERS.forEach(function(x){ o.orders[x.id] = JSON.stringify(x); });
  Object.keys(PHOTOS).forEach(function(k){ if(PHOTOS[k] && PHOTOS[k].length) o.photos[k] = JSON.stringify(PHOTOS[k]); });
  Object.keys(CAT.machines).forEach(function(k){ o.cat[k] = JSON.stringify(CAT.machines[k]); });
  if(CAT.items && Object.keys(CAT.items).length) o.cat["__items"] = JSON.stringify(CAT.items);
  // embedding foto unggahan (hanya foto yang masih ada), dihitung sekali lalu dipakai semua perangkat
  Object.keys(EMBS).forEach(function(mat){
    var e = EMBS[mat], live = {}, n = 0; if(!e || !e.e) return;
    (PHOTOS[mat]||[]).forEach(function(src){ var kk = photoKey(src); if(kk && e.e[kk]){ live[kk] = e.e[kk]; n++; } });
    if(n) o.emb[mat] = JSON.stringify({ m:e.m, e:live });
  });
  return o;
}
function importAll(o){
  var m = JSON.parse(o.meta); if(!m || m.v!==4) throw new Error("versi");
  S = m; if(!S.known) S.known = {}; ensureMaint();
  CAT = { machines:{}, items:{} }; Object.keys(o.cat||{}).forEach(function(k){ try{ if(k==="__items") CAT.items = JSON.parse(o.cat[k]); else CAT.machines[k] = JSON.parse(o.cat[k]); }catch(e){} });
  EMBS = {}; Object.keys(o.emb||{}).forEach(function(k){ try{ EMBS[k] = JSON.parse(o.emb[k]); }catch(e){} });
  applyCat();
  ITEMS.forEach(function(it){ if(S.stock[it.mat]==null) S.stock[it.mat] = it.stock0; });
  ORDERS = Object.keys(o.orders||{}).map(function(k){ return JSON.parse(o.orders[k]); }).sort(function(a, b){ return a.ts-b.ts; });
  PHOTOS = {}; Object.keys(o.photos||{}).forEach(function(k){ PHOTOS[k] = JSON.parse(o.photos[k]); });
  purgeUnknown();
}
// buang data contoh lama (pesanan, riwayat, event) yang merujuk mesin atau no material yang tidak ada lagi di katalog
function purgeUnknown(){
  var okM = function(id){ return !!machineById(id); }, okI = function(mat){ return !!ITEM_BY[mat]; };
  S.hist = (S.hist||[]).filter(function(h){ return okM(h.m) && okI(h.mat); });
  ORDERS = ORDERS.filter(function(x){ x.items = (x.items||[]).filter(function(i){ return okI(i.mat); }); return okM(x.machine) && x.items.length; });
  if(S.maint){
    S.maint.events = (S.maint.events||[]).filter(function(ev){ if(!okM(ev.machine)) return false; ev.lines = (ev.lines||[]).filter(function(l){ return okI(l.mat); }); return true; });
    var ids = {}; S.maint.events.forEach(function(ev){ ids[ev.id] = 1; });
    S.maint.reqs = (S.maint.reqs||[]).filter(function(r){ return ids[r.evId] && (!r.mat || okI(r.mat)); });
  }
}
function lsGet(){ try{ var j = localStorage.getItem(LS_KEY); return j ? JSON.parse(j) : null; }catch(e){ return null; } }
function lsSet(o){ try{ localStorage.setItem(LS_KEY, JSON.stringify(o)); }catch(e){} }
function saveState(){
  maintSync();
  var snap = snapshotAll();
  navBadge();
  if(STORE.mode!=="fb"){ lsSet(snap); STORE.synced = snap; return; }
  var db = STORE.db, b = db.batch(), n = 0;
  if(snap.meta!==STORE.synced.meta){ b.set(db.collection("sp_meta").doc("state"), { j:snap.meta, t:Date.now() }); n++; }
  Object.keys(snap.orders).forEach(function(k){ if(snap.orders[k]!==STORE.synced.orders[k]){ b.set(db.collection("sp_order").doc(k), { j:snap.orders[k], t:Date.now() }); n++; } });
  Object.keys(STORE.synced.orders).forEach(function(k){ if(!snap.orders[k]){ b.delete(db.collection("sp_order").doc(k)); n++; } });
  Object.keys(snap.photos).forEach(function(k){ if(snap.photos[k]!==STORE.synced.photos[k]){ b.set(db.collection("sp_photo").doc(k), { j:snap.photos[k], t:Date.now() }); n++; } });
  Object.keys(STORE.synced.photos).forEach(function(k){ if(!snap.photos[k]){ b.delete(db.collection("sp_photo").doc(k)); n++; } });
  var sc = STORE.synced.cat || {}, se = STORE.synced.emb || {};
  Object.keys(snap.cat).forEach(function(k){ if(snap.cat[k]!==sc[k]){ b.set(db.collection("sp_meta").doc("cat-"+k), { j:snap.cat[k], t:Date.now() }); n++; } });
  Object.keys(sc).forEach(function(k){ if(!snap.cat[k]){ b.delete(db.collection("sp_meta").doc("cat-"+k)); n++; } });
  Object.keys(snap.emb).forEach(function(k){ if(snap.emb[k]!==se[k]){ b.set(db.collection("sp_meta").doc("emb-"+k), { j:snap.emb[k], t:Date.now() }); n++; } });
  Object.keys(se).forEach(function(k){ if(!snap.emb[k]){ b.delete(db.collection("sp_meta").doc("emb-"+k)); n++; } });
  STORE.synced = snap;
  if(n) b.commit().catch(function(e){ setStoreState("err", (e && (e.code||e.message)) || String(e)); });
}
// angka pesanan baru di menu "Tim sparepart" (dan di judul tab pada halaman tim sparepart)
function navBadge(){
  try{ maintBadge(); }catch(e){}
  try{
    var n = 0, u = 0; ORDERS.forEach(function(o){ if(o.status==="baru"){ n++; if(o.urgent) u++; } });
    var mt = maintTodo(), no = n; n += mt.n; u += mt.k;
    var a = document.querySelector('.topnav a[href="sp-gudang.html"]');
    if(a){
      var b = a.querySelector(".nbadge");
      if(!n){ if(b) b.parentNode.removeChild(b); }
      else{
        if(!b){ b = document.createElement("span"); a.appendChild(b); }
        b.className = "nbadge"+(u ? " urg" : ""); b.textContent = n>99 ? "99+" : String(n);
        b.title = no+" pesanan baru, "+mt.n+" barang reservasi perlu ditindak"+(u ? " ("+u+" mendesak/kritis)" : "");
        a.setAttribute("aria-label", "Tim sparepart, "+b.title);
      }
      if(a.className.indexOf("on")>=0){ var t = document.title.replace(/^\(\d+\+?\)\s*/, ""); document.title = n ? "("+n+") "+t : t; }
    }
  }catch(e){}
}
function resetAll(){ resetState(); saveState(); }
function setStoreState(st, msg){ STORE.state = st; STORE.msg = msg||""; if(STORE.onChange) STORE.onChange("status"); }
function storeBadge(){
  var t = { on:["ok","Online · tersinkron"], wait:["warn","Menyambung…"], off:["","Offline · data di perangkat ini"], err:["crit","Offline · gagal tersambung"] }[STORE.state] || ["","Offline"];
  return '<span class="fbst '+t[0]+'" title="'+esc(STORE.msg||"")+'">'+t[1]+'</span>';
}
function bootLocal(){
  STORE.mode = "local";
  var o = lsGet();
  if(o && o.meta){ try{ importAll(o); STORE.synced = o; }catch(e){ resetAll(); } } else resetAll();
  window.addEventListener("storage", function(e){ if(e.key!==LS_KEY || !e.newValue) return; try{ var o2 = JSON.parse(e.newValue); importAll(o2); STORE.synced = o2; }catch(x){ return; } if(STORE.onChange) STORE.onChange("remote"); });
}
function fbRemote(){
  if(!(STORE.ready.m && STORE.ready.o && STORE.ready.p && STORE.ready.c)) return;
  var raw = STORE.raw, bad = !raw.meta;
  try{ if(raw.meta && JSON.parse(raw.meta).v!==4) bad = true; }catch(e){ bad = true; }
  if(bad){ if(!STORE.booted){ STORE.booted = true; resetState(); saveState(); setStoreState("on"); if(STORE.onChange) STORE.onChange("remote"); } return; }
  var o = { meta:raw.meta, orders:raw.orders, photos:raw.photos, cat:raw.cat, emb:raw.emb };
  var same = o.meta===STORE.synced.meta && JSON.stringify(o.orders)===JSON.stringify(STORE.synced.orders) && JSON.stringify(o.photos)===JSON.stringify(STORE.synced.photos) && JSON.stringify(o.cat)===JSON.stringify(STORE.synced.cat||{}) && JSON.stringify(o.emb)===JSON.stringify(STORE.synced.emb||{});
  STORE.booted = true;
  if(!same){ try{ importAll(o); STORE.synced = { meta:o.meta, orders:Object.assign({}, o.orders), photos:Object.assign({}, o.photos), cat:Object.assign({}, o.cat), emb:Object.assign({}, o.emb) }; }catch(e){} try{ if(STORE.onChange) STORE.onChange("remote"); }catch(e){ console.error(e); } }
  if(STORE.state!=="on") setStoreState("on");
}
function initStore(onChange){
  STORE.onChange = function(k){ navBadge(); if(onChange) onChange(k); };
  bootLocal(); navBadge();
  if(IN_FRAME || !window.firebase || !window.firebase.initializeApp){ setStoreState("off"); return; }
  setStoreState("wait");
  try{
    if(!(window.firebase.apps && window.firebase.apps.length)) window.firebase.initializeApp(FB_CONFIG);
    window.firebase.auth().signInAnonymously().then(function(){
      STORE.db = window.firebase.firestore(); STORE.mode = "fb"; STORE.synced = { meta:"", orders:{}, photos:{}, cat:{}, emb:{} };
      function fail(e){ STORE.mode = "local"; setStoreState("err", (e && (e.code || e.message)) || String(e)); }
      STORE.db.collection("sp_meta").doc("state").onSnapshot(function(d){ STORE.raw.meta = d.exists ? d.data().j : null; STORE.ready.m = true; fbRemote(); }, fail);
      STORE.db.collection("sp_order").onSnapshot(function(snap){ var r = {}; snap.forEach(function(d){ r[d.id] = d.data().j; }); STORE.raw.orders = r; STORE.ready.o = true; fbRemote(); }, fail);
      STORE.db.collection("sp_meta").onSnapshot(function(snap){ var c = {}, e = {}; snap.forEach(function(d){ var id = d.id; if(id.indexOf("cat-")===0) c[id.slice(4)] = d.data().j; else if(id.indexOf("emb-")===0) e[id.slice(4)] = d.data().j; }); STORE.raw.cat = c; STORE.raw.emb = e; STORE.ready.c = true; fbRemote(); }, fail);
      STORE.db.collection("sp_photo").onSnapshot(function(snap){ var r = {}; snap.forEach(function(d){ r[d.id] = d.data().j; }); STORE.raw.photos = r; STORE.ready.p = true; fbRemote(); }, fail);
    }).catch(function(e){ var c = (e && e.code) || String(e); setStoreState("err", c==="auth/network-request-failed" ? "Tidak ada koneksi internet." : "Login anonim gagal ("+c+")."); });
  }catch(e){ setStoreState("err", String(e && e.message || e)); }
}

/* ================= CLIP: menebak keluarga barang dari foto (jalan di browser) ================= */
// Model: Xenova/clip-vit-base-patch32 (ONNX, kuantisasi 8-bit) lewat transformers.js. Di pratinjau Claude model tidak bisa diunduh -> mode simulasi.
var CLIP = { state:IN_FRAME ? "sim" : "off", msg:"", pct:0, T:null, proc:null, vis:null, famEmb:null, imgEmb:{}, cache:null, listeners:[] };
// Pilihan model pencarian foto: ?model=clip | dino-small | dino-base (boleh diberi akhiran -mean / -clsmean untuk DINO), atau lewat Master data.
var MODEL_BASE = {
  "clip":       { id:"Xenova/clip-vit-base-patch32", kind:"clip", name:"CLIP",          temp:50, hi:0.88, mid:0.80 },
  "dino-small": { id:"Xenova/dinov2-small",          kind:"dino", name:"DINOv2 small",  temp:25, hi:0.70, mid:0.55 },
  "dino-base":  { id:"Xenova/dinov2-base",           kind:"dino", name:"DINOv2 base",   temp:25, hi:0.70, mid:0.55 }
};
function pickModel(){
  var q = "", fromUrl = false;
  try{ q = new URLSearchParams(location.search).get("model") || ""; fromUrl = !!q; }catch(e){}
  if(!q){ try{ q = localStorage.getItem("sp-model") || ""; }catch(e){} }
  var m = /^(clip|dino-small|dino-base)(?:-(mean|clsmean))?$/.exec(q);
  if(!m || (m[1]==="clip" && m[2])){ m = ["dino-base", "dino-base", undefined]; fromUrl = false; }   // bawaan: DINOv2 base (CLIP / DINOv2 small tetap bisa dipilih di Master data)
  var base = MODEL_BASE[m[1]], pool = base.kind==="dino" ? (m[2] || "cls") : null, label = m[1]+(pool && pool!=="cls" ? "-"+pool : "");
  if(fromUrl){ try{ localStorage.setItem("sp-model", label); }catch(e){} }
  return { key:m[1], label:label, id:base.id, kind:base.kind, name:base.name, pool:pool, dtype:"q8", temp:base.temp, hi:base.hi, mid:base.mid, file:(m[1]==="clip" ? "sp-img/embeddings.json" : "sp-img/embeddings-"+label+".json") };
}
var MODEL = pickModel();
var CLIP_MODEL = MODEL.id, CLIP_DTYPE = MODEL.dtype;
var CLIP_LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/transformers.min.js";
// File embedding foto katalog yang dihitung lebih dulu (dibuat dari halaman Master data), supaya HP tidak menghitung ulang semua foto katalog tiap kali.
var EMB_FILE = MODEL.file;
function clipNotify(){ CLIP.listeners.forEach(function(f){ try{ f(); }catch(e){} }); }
function l2(v){ var s = 0, i; for(i=0;i<v.length;i++) s += v[i]*v[i]; s = Math.sqrt(s)||1; var o = new Float32Array(v.length); for(i=0;i<v.length;i++) o[i] = v[i]/s; return o; }
function dot(a, b){ var s = 0; for(var i=0;i<a.length;i++) s += a[i]*b[i]; return s; }
function f32b64(v){ var u = new Uint8Array(new Float32Array(v).buffer), s = "", i; for(i=0;i<u.length;i+=8192) s += String.fromCharCode.apply(null, u.subarray(i, i+8192)); return btoa(s); }
function b64f32(t){ var s = atob(t), u = new Uint8Array(s.length), i; for(i=0;i<s.length;i++) u[i] = s.charCodeAt(i); return new Float32Array(u.buffer); }
// baca embeddings.json (bila ada) ke memori; hanya dipakai kalau modelnya sama dengan model yang dipakai pencarian
function clipLoadCache(){
  if(CLIP.cacheP) return CLIP.cacheP;
  if(!staticPhotos().length){ CLIP.cache = { none:true, skip:true }; CLIP.cacheP = Promise.resolve(CLIP.cache); return CLIP.cacheP; }
  CLIP.cacheP = fetch(EMB_FILE, { cache:"no-cache" }).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); }).then(function(d){
    if(!d || !d.e || d.model!==CLIP_MODEL || d.dtype!==CLIP_DTYPE || (MODEL.kind==="dino" && (d.pool || "cls")!==MODEL.pool)){ CLIP.cache = { bad:true, model:d && d.model || "" }; return CLIP.cache; }
    var n = 0; Object.keys(d.e).forEach(function(k){ var v = b64f32(d.e[k]); if(d.dim && v.length!==d.dim) return; CLIP.imgEmb[k] = l2(v); n++; });
    CLIP.cache = { n:n, made:d.made||"", model:d.model }; return CLIP.cache;
  }).catch(function(){ CLIP.cache = { none:true }; return CLIP.cache; });
  return CLIP.cacheP;
}
// memuat model (dan file embedding) tanpa menghitung foto katalog
function clipLoadModel(){
  if(CLIP.modelP) return CLIP.modelP;
  var files = {};
  function prog(p){ if(p && p.status==="progress" && p.file){ files[p.file] = [p.loaded||0, p.total||0]; var a = 0, b = 0; Object.keys(files).forEach(function(k){ a += files[k][0]; b += files[k][1]; }); CLIP.pct = b ? Math.round(a/b*100) : 0; CLIP.msg = "Mengunduh model "+MODEL.name+" "+CLIP.pct+"% ("+Math.round(b/1048576)+" MB, sekali saja)"; clipNotify(); } }
  CLIP.modelP = clipLoadCache().then(function(){ CLIP.msg = "Memuat pustaka…"; clipNotify(); return import(CLIP_LIB); }).then(function(T){
    CLIP.T = T; T.env.allowLocalModels = false;
    var opt = { dtype:MODEL.dtype, progress_callback:prog };
    var mp = MODEL.kind==="clip" ? T.CLIPVisionModelWithProjection.from_pretrained(MODEL.id, opt) : T.AutoModel.from_pretrained(MODEL.id, opt);
    return Promise.all([ T.AutoProcessor.from_pretrained(MODEL.id), mp ]);
  }).then(function(r){ CLIP.proc = r[0]; CLIP.vis = r[1]; });
  CLIP.modelP.catch(function(){ CLIP.modelP = null; });
  return CLIP.modelP;
}
function clipLoad(){
  if(CLIP.state==="ready" || CLIP.state==="loading") return CLIP.ready;
  if(IN_FRAME){ CLIP.state = "sim"; clipNotify(); return Promise.resolve(false); }
  CLIP.state = "loading"; CLIP.msg = "Memuat pustaka…"; CLIP.pct = 0; clipNotify();
  CLIP.ready = clipLoadModel().then(function(){
    CLIP.msg = "Membaca foto katalog…"; clipNotify();
    return clipIndexCatalog();
  }).then(function(){ CLIP.state = "ready"; var c = CLIP.cache; CLIP.msg = MODEL.name+" siap · berjalan di perangkat ini"+(c && c.n ? " · "+c.n+" foto katalog dari file embedding" : ""); clipNotify(); return true; })
  .catch(function(e){ console.error("CLIP", e); CLIP.state = "error"; CLIP.msg = MODEL.name+" gagal dimuat ("+String(e && e.message || e).slice(0,120)+"). Pakai pencarian nama atau pilih keluarga barangnya."; clipNotify(); return false; });
  return CLIP.ready;
}
// foto katalog bawaan (file di folder sp-img), tanpa foto unggahan
function staticPhotos(){ var o = [], seen = {}; ITEMS.forEach(function(it){ (BASE_PHOTOS[it.mat]||[]).forEach(function(s){ if(!seen[s]){ seen[s] = 1; o.push(s); } }); }); return o; }
// hitung ulang embedding semua foto bawaan dan kembalikan isi embeddings.json
function clipBuildFile(){
  var srcs = staticPhotos(), out = {}, dim = 0;
  var p = clipLoadModel();
  srcs.forEach(function(s, i){ p = p.then(function(){ CLIP.msg = "Menghitung embedding "+(i+1)+"/"+srcs.length+"…"; clipNotify(); return clipEmbed(s).then(function(v){ dim = v.length; out[s] = f32b64(v); CLIP.imgEmb[s] = v; }).catch(function(e){ throw new Error("Foto "+s+" gagal dibaca ("+String(e && e.message || e).slice(0,80)+")"); }); }); });
  return p.then(function(){ return { model:MODEL.id, dtype:MODEL.dtype, pool:MODEL.pool || undefined, dim:dim, made:new Date().toISOString().slice(0,10), n:srcs.length, e:out }; });
}
// DINOv2: token pertama = CLS, sisanya token patch. Sama dengan perhitungan di tools/buat-embedding.mjs.
function dinoPool(h, pool){
  var T = h.dims[1], D = h.dims[2], d = h.data, cls = l2(d.slice(0, D)), mean = new Float32Array(D), t, i;
  for(t=1;t<T;t++) for(i=0;i<D;i++) mean[i] += d[t*D+i]/(T-1);
  if(pool==="cls") return cls;
  if(pool==="mean") return l2(mean);
  var o = new Float32Array(2*D); o.set(cls, 0); o.set(l2(mean), D); return l2(o);
}
function clipEmbed(src){
  return CLIP.T.RawImage.read(src).then(function(img){ return CLIP.proc(img); }).then(function(inp){ return CLIP.vis(inp); }).then(function(out){ return MODEL.kind==="clip" ? l2(out.image_embeds.data) : dinoPool(out.last_hidden_state, MODEL.pool); });
}
// kunci foto unggahan = hash isi gambarnya; embedding-nya disimpan di EMBS (localStorage / Firestore "emb-<no material>") supaya dihitung sekali saja
var PK_MEMO = {};
function photoKey(src){
  if(String(src).indexOf("data:")!==0) return null;
  var m = PK_MEMO[src]; if(m) return m;
  var h = 2166136261, i; for(i=0;i<src.length;i++){ h ^= src.charCodeAt(i); h = Math.imul(h, 16777619); }
  m = (h>>>0).toString(36)+"."+src.length.toString(36); PK_MEMO[src] = m; return m;
}
function embStored(mat, src){ var k = photoKey(src), e = EMBS[mat]; return (k && e && e.m===MODEL.label && e.e && e.e[k]) ? l2(b64f32(e.e[k])) : null; }
function embRemember(mat, src, v){ var k = photoKey(src); if(!k) return false; var e = EMBS[mat]; if(!e || e.m!==MODEL.label) e = EMBS[mat] = { m:MODEL.label, e:{} }; e.e[k] = f32b64(v); return true; }
function clipJobs(mats){
  var jobs = [], seen = {};
  ITEMS.forEach(function(it){
    if(mats && mats.indexOf(it.mat)<0) return;
    photosOf(it.mat).forEach(function(src){
      if(CLIP.imgEmb[src] || seen[src]) return;
      var v = embStored(it.mat, src); if(v){ CLIP.imgEmb[src] = v; return; }
      seen[src] = 1; jobs.push({ src:src, mat:it.mat });
    });
  });
  return jobs;
}
function clipRunJobs(jobs, hint){
  var p = Promise.resolve(), dirty = false;
  jobs.forEach(function(j, i){ p = p.then(function(){ CLIP.msg = (hint||"")+"Membaca foto katalog "+(i+1)+"/"+jobs.length+"…"; clipNotify(); return clipEmbed(j.src).then(function(v){ CLIP.imgEmb[j.src] = v; if(embRemember(j.mat, j.src, v)) dirty = true; }).catch(function(){}); }); });
  return p.then(function(){ if(dirty) saveState(); return jobs.length; });
}
// embedding semua foto katalog (foto asli + foto unggahan); disimpan di memori per sumber foto
function clipIndexCatalog(){
  var c = CLIP.cache, hint = c && c.bad ? "File embedding tidak cocok dengan model "+MODEL.name+" (isinya model "+(c.model||"lain")+"), jadi foto katalog dihitung ulang di perangkat ini. " : (c && c.none && !c.skip ? "File "+EMB_FILE.split("/").pop()+" tidak ditemukan, jadi foto katalog dihitung di perangkat ini. " : "");
  return clipRunJobs(clipJobs(), hint);
}
// foto yang baru diunggah: hitung embedding-nya sekarang dan simpan bersama fotonya (dipanggil dari halaman Master)
function clipEmbedMats(mats){
  if(IN_FRAME) return Promise.resolve(0);
  return clipLoadModel().then(function(){ return clipRunJobs(clipJobs(mats), "Menghitung embedding foto baru… "); });
}
// hasil: { fams:[{id, p}], photo:{mat: kemiripan 0..1}, ms }
function clipSearch(src){
  var t0 = Date.now();
  return clipIndexCatalog().then(function(){ return clipEmbed(src); }).then(function(v){
    // hanya foto ke foto: bandingkan dengan semua foto katalog (cosine similarity)
    var photo = {}, famBest = {};
    ITEMS.forEach(function(it){ var best = 0; photosOf(it.mat).forEach(function(s){ var e = CLIP.imgEmb[s]; if(e){ var c = dot(v, e); if(c>best) best = c; } }); if(best){ photo[it.mat] = best; if(!(famBest[it.fam]>best)) famBest[it.fam] = best; } });
    // keluarga = foto katalog terdekat per keluarga, diubah jadi persen dengan softmax (hanya keluarga yang punya foto)
    var ks = Object.keys(famBest), mx = Math.max.apply(null, ks.map(function(k){ return famBest[k]; }));
    var fams = ks.map(function(k){ return { id:k, p:Math.exp(MODEL.temp*(famBest[k]-mx)) }; }), tot = fams.reduce(function(a, b){ return a+b.p; }, 0);
    fams.forEach(function(f){ f.p /= tot; });
    fams.sort(function(a, b){ return b.p-a.p; });
    return { fams:fams, famSim:famBest, photo:photo, temp:MODEL.temp, ms:Date.now()-t0, real:true };
  });
}
// tingkat kemiripan dari nilai kemiripan sebenarnya (cosine foto ke foto), bukan dari peringkat.
// Batas per model masih perkiraan awal; setel ulang dengan foto uji asli dari HP.
function simLevel(v){ if(v==null) return null; return v>=MODEL.hi ? { k:"tinggi", c:"ok" } : (v>=MODEL.mid ? { k:"sedang", c:"warn" } : { k:"rendah", c:"crit" }); }
// simulasi untuk pratinjau: hasil yang sudah ditentukan untuk contoh foto
function simSearch(shot){
  var fams = FAMS.map(function(f){ return { id:f.id, p:shot.sim[f.id] || 0.003 }; }), tot = fams.reduce(function(a, b){ return a+b.p; }, 0);
  fams.forEach(function(f){ f.p /= tot; }); fams.sort(function(a, b){ return b.p-a.p; });
  var photo = {}; photo[shot.near] = 0.91;
  ITEMS.forEach(function(it){ if(it.fam===item(shot.near).fam && it.mat!==shot.near && photosOf(it.mat).length) photo[it.mat] = 0.78; });
  return { fams:fams, photo:photo, temp:30, ms:0, real:false };
}
// kecilkan foto unggahan (master data / mekanik) supaya ringan disimpan
function shrinkImage(file, max, q){
  return new Promise(function(res, rej){
    var fr = new FileReader();
    fr.onload = function(){ var img = new Image(); img.onload = function(){ var k = Math.min(1, (max||420)/Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width*k); c.height = Math.round(img.height*k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", q||0.78)); }; img.onerror = rej; img.src = fr.result; };
    fr.onerror = rej; fr.readAsDataURL(file);
  });
}

/* ================= kotak potong foto + panduan memotret =================
   Alasan: pencarian foto membandingkan seluruh gambar, jadi lantai, tangan, dan plastik ikut dinilai.
   Dengan memotong ke part saja (foto katalog dan foto pencarian), yang dibandingkan model hanya bentuk part. */
var PHOTO_TIPS = [
  "Taruh part di <b>kertas putih atau alas polos</b>, bukan di lantai bermotif.",
  "Part mengisi <b>sekitar 70% bingkai</b>. Dekatkan kamera, lalu potong sisanya.",
  "<b>Tanpa tangan, plastik, atau label</b> di dalam foto.",
  "Foto dari atas, lurus, dengan cahaya merata dan tanpa bayangan keras.",
  "Pakai cara yang sama untuk foto katalog dan foto pencarian. Foto katalog: 3 sudut (atas, samping, serong)."
];
function photoTipsHtml(){ return '<ul class="tips">'+PHOTO_TIPS.map(function(t){ return '<li>'+t+'</li>'; }).join("")+'</ul>'; }
function loadPhotoFile(file){
  return new Promise(function(res, rej){
    var u = URL.createObjectURL(file), im = new Image();
    im.onload = function(){ res({ im:im, url:u }); };
    im.onerror = function(){ URL.revokeObjectURL(u); rej(new Error("Foto tidak bisa dibaca.")); };
    im.src = u;
  });
}
// gambar bagian foto asli (resolusi penuh) ke canvas, sisi terpanjang paling besar "max"
function exportRegion(im, box, max, q){
  var k = Math.min(1, (max||420)/Math.max(box.w, box.h)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(box.w*k)); c.height = Math.max(1, Math.round(box.h*k));
  c.getContext("2d").drawImage(im, box.x, box.y, box.w, box.h, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", q||0.78);
}
// Tampilkan kotak potong. Hasil: dataURL (dipotong atau seluruh foto), atau null kalau dibatalkan.
// opt: { max, q, label (mis. "Foto 2 dari 5"), skipLabel }
function cropPhoto(file, opt){
  opt = opt || {};
  return loadPhotoFile(file).then(function(L){
    return new Promise(function(done){
      var im = L.im, NW = im.naturalWidth, NH = im.naturalHeight;
      var ov = document.createElement("div"); ov.className = "crop-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Potong foto");
      ov.innerHTML = '<div class="crop-card"><div class="crop-head"><b>Potong foto: lingkari part saja</b>'+(opt.label ? '<span class="note">'+esc(opt.label)+'</span>' : '')+'</div>'+
        '<details class="crop-tips"><summary>Panduan memotret</summary>'+photoTipsHtml()+'</details>'+
        '<div class="crop-stage"><img alt="Foto yang dipotong" draggable="false"><div class="crop-box"><i class="h tl"></i><i class="h tr"></i><i class="h bl"></i><i class="h br"></i></div></div>'+
        '<p class="note crop-hint" id="crop-hint"></p>'+
        '<div class="crop-act"><button type="button" class="primary" data-c="ok">Potong dan pakai</button><button type="button" data-c="all">Pakai seluruh foto</button><button type="button" class="ghost" data-c="no">'+(opt.skipLabel || "Batal")+'</button></div></div>';
      var stage = ov.querySelector(".crop-stage"), img = ov.querySelector("img"), bx = ov.querySelector(".crop-box"), hint = ov.querySelector("#crop-hint");
      img.src = L.url;
      var B = { x:0, y:0, w:0, h:0 }, W = 0, H = 0, MIN = 28, drag = null;
      function layout(){
        W = img.clientWidth; H = img.clientHeight; if(!W || !H) return false;
        if(!B.w){ B.w = Math.round(W*0.7); B.h = Math.round(H*0.7); B.x = Math.round((W-B.w)/2); B.y = Math.round((H-B.h)/2); }
        draw(); return true;
      }
      function clamp(){ B.w = Math.max(MIN, Math.min(B.w, W)); B.h = Math.max(MIN, Math.min(B.h, H)); B.x = Math.max(0, Math.min(B.x, W-B.w)); B.y = Math.max(0, Math.min(B.y, H-B.h)); }
      function draw(){
        clamp(); bx.style.left = B.x+"px"; bx.style.top = B.y+"px"; bx.style.width = B.w+"px"; bx.style.height = B.h+"px";
        var k = NW/W, nw = Math.round(B.w*k), nh = Math.round(B.h*k), frac = Math.round(100*B.w*B.h/(W*H));
        hint.textContent = "Potongan "+nw+" × "+nh+" px ("+frac+"% dari foto). "+(nw<160 || nh<160 ? "Potongan kecil: detail part bisa buram, dekatkan kamera." : "Geser kotak, tarik sudutnya untuk mengubah ukuran, atau gambar kotak baru.");
      }
      function pt(e){ var r = stage.getBoundingClientRect(); return { x:e.clientX-r.left, y:e.clientY-r.top }; }
      function hit(p){
        var T = 26, cs = { tl:[B.x, B.y], tr:[B.x+B.w, B.y], bl:[B.x, B.y+B.h], br:[B.x+B.w, B.y+B.h] }, best = null, bd = T;
        Object.keys(cs).forEach(function(k){ var d = Math.hypot(p.x-cs[k][0], p.y-cs[k][1]); if(d<bd){ bd = d; best = k; } });
        if(best) return best;
        return (p.x>=B.x && p.x<=B.x+B.w && p.y>=B.y && p.y<=B.y+B.h) ? "move" : "new";
      }
      stage.addEventListener("pointerdown", function(e){
        var p = pt(e), m = hit(p); if(!W) return;
        drag = { m:m, p:p, B:{ x:B.x, y:B.y, w:B.w, h:B.h } };
        if(m==="new"){ drag.o = { x:Math.max(0, Math.min(p.x, W)), y:Math.max(0, Math.min(p.y, H)) }; B.x = drag.o.x; B.y = drag.o.y; B.w = MIN; B.h = MIN; }
        try{ stage.setPointerCapture(e.pointerId); }catch(x){}
        e.preventDefault();
      });
      stage.addEventListener("pointermove", function(e){
        if(!drag) return; var p = pt(e), dx = p.x-drag.p.x, dy = p.y-drag.p.y, o = drag.B, m = drag.m;
        if(m==="move"){ B.x = o.x+dx; B.y = o.y+dy; }
        else if(m==="new"){ var x = Math.max(0, Math.min(p.x, W)), y = Math.max(0, Math.min(p.y, H)); B.x = Math.min(drag.o.x, x); B.y = Math.min(drag.o.y, y); B.w = Math.abs(x-drag.o.x); B.h = Math.abs(y-drag.o.y); }
        else {
          var l = o.x, t = o.y, r = o.x+o.w, b = o.y+o.h;
          if(m.indexOf("l")>=0) l = Math.min(o.x+dx, r-MIN); else r = Math.max(o.x+o.w+dx, l+MIN);
          if(m.indexOf("t")>=0) t = Math.min(o.y+dy, b-MIN); else b = Math.max(o.y+o.h+dy, t+MIN);
          l = Math.max(0, l); t = Math.max(0, t); r = Math.min(W, r); b = Math.min(H, b);
          B.x = l; B.y = t; B.w = r-l; B.h = b-t;
        }
        draw();
      });
      function up(){ drag = null; if(B.w<MIN || B.h<MIN){ B.w = Math.max(B.w, MIN); B.h = Math.max(B.h, MIN); draw(); } }
      stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
      function close(v){ document.removeEventListener("keydown", onKey); window.removeEventListener("resize", onResize); URL.revokeObjectURL(L.url); ov.remove(); done(v); }
      function onKey(e){ if(e.key==="Escape") close(null); }
      function onResize(){ var oW = W, oH = H; if(!img.clientWidth) return; var kx = img.clientWidth/oW, ky = img.clientHeight/oH; B.x *= kx; B.w *= kx; B.y *= ky; B.h *= ky; W = img.clientWidth; H = img.clientHeight; draw(); }
      ov.addEventListener("click", function(e){
        var b = e.target.closest ? e.target.closest("button[data-c]") : null; if(!b) return; var c = b.getAttribute("data-c");
        if(c==="no") return close(null);
        if(c==="all") return close(exportRegion(im, { x:0, y:0, w:NW, h:NH }, opt.max, opt.q));
        var k = NW/W; close(exportRegion(im, { x:Math.round(B.x*k), y:Math.round(B.y*k), w:Math.max(1, Math.round(B.w*k)), h:Math.max(1, Math.round(B.h*k)) }, opt.max, opt.q));
      });
      document.addEventListener("keydown", onKey); window.addEventListener("resize", onResize);
      document.body.appendChild(ov);
      if(img.complete){ layout(); } else img.onload = layout;
      setTimeout(function(){ if(!W) layout(); }, 60);
    });
  });
}
// beberapa foto berurutan (foto katalog). Berhenti kalau dibatalkan; foto yang sudah dipotong tetap dipakai.
function cropPhotos(files, opt){
  var out = [], p = Promise.resolve(true);
  files.forEach(function(f, i){
    p = p.then(function(go){
      if(!go) return false;
      var o = Object.assign({}, opt, { label:"Foto "+(i+1)+" dari "+files.length, skipLabel:(files.length>1 ? "Berhenti" : "Batal") });
      return cropPhoto(f, o).then(function(u){ if(u){ out.push(u); return true; } return false; });
    });
  });
  return p.then(function(){ return out; });
}

/* ================= reservasi maintenance (modul terpisah dari order unplan; data di S.maint, tahanan hanya di aplikasi) ================= */
var KRIT = { kritis:["Kritis","crit",0], penting:["Penting","warn",1], opsional:["Opsional","dim",2] };
var TINDAKAN = { beli_urgent:"Beli urgent", beli_biasa:"Beli biasa", padanan:"Cari padanan", tidak_bisa:"Tidak bisa diadakan" };
var PUTUSAN = { beli_urgent:"Beli urgent", tunggu:"Tunggu", padanan:"Pakai padanan", tunda_penggantian:"Tunda penggantian", tunda_event:"Tunda event" };
function ensureMaint(){
  if(!S.maint) S.maint = { seq:0, events:[], reqs:[] };
  // buang event contoh bawaan versi lama (dulu dibuat otomatis); event contoh yang dibuat sendiri lewat tombol bertanda contoh:true
  var gone = {}; S.maint.events = S.maint.events.filter(function(ev){ var seed = !ev.contoh && /\(contoh\)\s*$/.test(ev.name||"") && ev.log && ev.log[0] && ev.log[0].by==="sistem"; if(seed) gone[ev.id] = 1; return !seed; });
  if(Object.keys(gone).length) S.maint.reqs = S.maint.reqs.filter(function(r){ return !gone[r.evId]; });
}
function maintLog(ev, txt, by){ ev.log.push({ t:Date.now(), by:by||"", txt:txt }); }
function evActive(ev){ return ev.status!=="selesai" && ev.status!=="dibatalkan"; }
function eventById(id){ var L = (S.maint && S.maint.events) || []; for(var i=0;i<L.length;i++) if(L[i].id===id) return L[i]; return null; }
function lineById(ev, id){ for(var i=0;i<ev.lines.length;i++) if(ev.lines[i].id===id) return ev.lines[i]; return null; }
function heldOf(mat, except){ var n = 0; if(!S.maint) return 0; S.maint.events.forEach(function(ev){ if(!evActive(ev)) return; ev.lines.forEach(function(l){ if(l.mat===mat && l!==except && !l.dilepas) n += l.tahan; }); }); return n; }
function grantedOf(mat){ var n = 0; if(!S.maint) return 0; S.maint.reqs.forEach(function(r){ if(r.mat===mat && r.status==='disetujui' && !r.diambil && !r.orderId) n += r.q; }); return n; }
function freeOf(mat){ return stockOf(mat) - heldOf(mat) - reservedOf(mat) - grantedOf(mat); }
function heldBy(mat){ var r = []; if(!S.maint) return r; S.maint.events.forEach(function(ev){ if(!evActive(ev)) return; ev.lines.forEach(function(l){ if(l.mat===mat && !l.dilepas && l.tahan>0) r.push({ ev:ev, line:l }); }); }); return r; }
var HARI = ["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"];
function tglMaint(s){ if(!s) return "-"; var a = s.split("-"); return HARI[new Date(+a[0], +a[1]-1, +a[2]).getDay()]+", "+tgFull(s); }
function sisaHari(s){ var d = daysTo(s); return d===0 ? "hari ini" : d===1 ? "besok" : d>1 ? d+" hari lagi" : "lewat "+(-d)+" hari"; }
function maintTodo(){ var n = 0, k = 0; if(!S.maint) return { n:0, k:0 }; S.maint.events.forEach(function(ev){ if(!evActive(ev)) return; ev.lines.forEach(function(l){ if(!l.dilepas && l.tunda>0 && !l.tindakan){ n++; if(l.krit==="kritis") k++; } }); }); return { n:n, k:k }; }
function engTodo(){ var n = 0, k = 0; if(!S.maint) return { n:0, k:0 }; S.maint.events.forEach(function(ev){ if(!evActive(ev)) return; var r = readiness(ev); n += r.tanpaKrit + r.kritKosong + r.draft; k += r.kritKosong; }); return { n:n, k:k }; }
function daysTo(s){ if(!s) return 0; var a = s.split("-"), t = todayStr().split("-"); return Math.round((new Date(+a[0],+a[1]-1,+a[2]) - new Date(+t[0],+t[1]-1,+t[2]))/864e5); }
// BR-13: baris yang disimpan menahan sebesar stok bebas yang ada; sisanya kebutuhan tertunda
function holdLine(ev, l){
  if(l.dilepas){ l.tahan = 0; l.tunda = 0; return; }
  var free = Math.max(0, freeOf(l.mat) ), keep = Math.min(l.tahan, l.q);
  var extra = Math.min(l.q-keep, Math.max(0, stockOf(l.mat) - heldOf(l.mat, l) - keep));
  l.tahan = keep + Math.max(0, extra); l.tunda = l.q - l.tahan;
}
function addLine(ev, mat, q, krit, by){
  var ex = ev.lines.filter(function(l){ return l.mat===mat && !l.dilepas; })[0];
  if(ex) return null;
  S.maint.seq++;
  var l = { id:"L"+S.maint.seq, mat:mat, q:Math.max(1, q|0), krit:krit||"", tahan:0, tunda:0, note:"", eta:"", pr:"", putusan:"", alasan:"", dilepas:false, terpakai:0, draft:true };
  ev.lines.push(l);   // belum dikirim: belum menahan stok dan belum terlihat oleh tim sparepart
  return l;
}
function setLineQty(ev, l, q, by){ q = Math.max(1, q|0); if(l.draft){ l.q = q; return; } l.q = q; l.tahan = Math.min(l.tahan, q); l.tunda = q - l.tahan; holdLine(ev, l); maintLog(ev, "Jumlah "+item(l.mat).name+" diubah ke "+q, by); }
function releaseLine(ev, l, by){ if(l.draft){ var di = ev.lines.indexOf(l); if(di>=0) ev.lines.splice(di, 1); return; } if(l.siapH && l.tahan>0) l.balikRak = l.tahan; l.dilepas = true; l.tahan = 0; l.tunda = 0; maintLog(ev, "Baris dilepas: "+item(l.mat).name, by); maintSync(); }
// BR-14: stok masuk dialokasikan ke kebutuhan tertunda menurut kritikalitas, lalu tanggal H terdekat, lalu waktu baris dibuat
// kirim ke tim sparepart: barang yang dipilih mulai menahan stok dan muncul di tim sparepart (barang baru bisa dikirim lagi kapan saja)
function sendLines(ev, by, nosave){
  var ds = ev.lines.filter(function(l){ return l.draft && !l.dilepas; }); if(!ds.length) return { n:0, held:0, short:0 };
  var held = 0, short = 0;
  ds.forEach(function(l){ l.draft = false; l.sent = Date.now(); l.tahan = 0; l.tunda = l.q; holdLine(ev, l); held += l.tahan; if(l.tunda>0) short++; });
  maintLog(ev, "Dikirim ke tim sparepart: "+ds.length+" barang ("+held+" pcs ditahan"+(short ? ", "+short+" barang kurang stok" : "")+")", by);
  if(!nosave) saveState();
  return { n:ds.length, held:held, short:short };
}
function allocPending(mat){
  var q = [];
  S.maint.events.forEach(function(ev, ei){ if(!evActive(ev)) return; ev.lines.forEach(function(l, li){ if(l.mat===mat && !l.dilepas && l.tunda>0) q.push({ ev:ev, l:l, k:[(KRIT[l.krit]||[0,0,1])[2], ev.tgl, ev.created, ei, li] }); }); });
  q.sort(function(a, b){ for(var i=0;i<a.k.length;i++){ if(a.k[i]<b.k[i]) return -1; if(a.k[i]>b.k[i]) return 1; } return 0; });
  var got = false;
  q.forEach(function(x){
    var free = freeOf(mat); if(free<=0) return;
    var take = Math.min(x.l.tunda, free); x.l.tahan += take; x.l.tunda -= take; got = true;
    maintLog(x.ev, "Stok masuk dialokasikan: "+item(mat).name+" +"+take+(x.l.tunda ? " (masih kurang "+x.l.tunda+")" : " (lengkap)"), "sistem");
  });
  return got;
}
function maintSync(){
  if(!S.maint) return;
  var mats = {}; S.maint.events.forEach(function(ev){ if(evActive(ev)) ev.lines.forEach(function(l){ if(!l.dilepas && l.tunda>0) mats[l.mat] = 1; }); });
  Object.keys(mats).forEach(allocPending);
}
function lineStatus(l){ if(l.draft) return ["belum dikirim","info"]; if(l.dilepas) return ["dilepas","dim"]; if((l.diambil||0)>0 && l.tahan<=0 && l.tunda<=0) return ["diserahkan","ok"]; if(l.tahan>=l.q) return ["siap","ok"]; if(l.tahan>0) return ["sebagian","warn"]; return ["kosong","crit"]; }
function overHeld(mat){ return heldOf(mat) > stockOf(mat); }
function etaLate(ev, l){ return !!(l.eta && l.eta > ev.tgl); }
function lineSafe(ev, l){ return l.tunda<=0 || (l.tindakan && l.tindakan!=="tidak_bisa" && l.eta && !etaLate(ev, l)); }
function readiness(ev){
  var r = { total:0, siap:0, kurang:0, kritKosong:0, tanpaTindakan:0, tanpaKrit:0, disiapkan:0, draft:0 };
  ev.lines.forEach(function(l){
    if(l.dilepas) return; if(l.draft){ r.draft++; return; } r.total++;
    if(!l.krit) r.tanpaKrit++;
    if(l.tahan + (l.diambil||0) - (l.kembali||0) >= l.q || (l.diambil||0)>0 && l.tunda<=0) r.siap++;
    if(l.siapH && l.tahan>0) r.disiapkan++;
    if(l.tunda>0){ r.kurang++; if(!l.tindakan) r.tanpaTindakan++; if(l.krit==="kritis" && !lineSafe(ev, l)) r.kritKosong++; }
  });
  r.risk = evActive(ev) && r.kritKosong>0;
  return r;
}
// tim sparepart: tindakan untuk barang kurang (beli, padanan), lalu barang datang
function setTindakan(ev, l, t, eta, ref, by){ l.tindakan = t; l.eta = eta||""; l.ref = ref||""; l.tdkBy = by||"Tim sparepart"; maintLog(ev, "Tindakan tim sparepart untuk "+item(l.mat).name+": "+TINDAKAN[t]+(eta ? ", perkiraan datang "+tgFull(eta) : "")+(ref ? " ("+ref+")" : ""), l.tdkBy); saveState(); }
function receiveStock(mat, q, by){ S.stock[mat] = stockOf(mat) + Math.max(1, q|0); S.maint.events.forEach(function(ev){ if(evActive(ev) && ev.lines.some(function(l){ return l.mat===mat && l.tunda>0; })) maintLog(ev, "Barang datang di gudang: "+item(mat).name+" +"+q, by||"Tim sparepart"); }); saveState(); }
function evLabel(ev){
  if(evActive(ev)){ var r0 = readiness(ev); if(!r0.total && r0.draft) return ["belum dikirim","info"]; return r0.kritKosong>0 ? ["berisiko","crit"] : r0.kurang>0 ? ["ada yang kurang","warn"] : r0.total ? ["lengkap","ok"] : ["belum ada barang","info"]; }
  if(ev.status==="dikunci"){ var r = readiness(ev); return r.kritKosong>0 ? ["berisiko","crit"] : ["siap","ok"]; }
  return { draf:["draf","info"], selesai:["selesai","dim"], ditunda:["ditunda","warn"], dibatalkan:["dibatalkan","dim"] }[ev.status] || [ev.status,""];
}
// BR-15: baris kurang atau kosong memberi peringatan seketika ke expert, planner, dan tim sparepart; baris kritis jadi prioritas
function maintAlerts(){
  var out = []; if(!S.maint) return out;
  S.maint.events.forEach(function(ev){ if(ev.status==="selesai" || ev.status==="dibatalkan") return; ev.lines.forEach(function(l){ if(!l.dilepas && l.tunda>0) out.push({ ev:ev, l:l, krit:l.krit, kurang:l.tunda }); }); });
  out.sort(function(a, b){ var ka = (KRIT[a.krit]||[0,0,1])[2], kb = (KRIT[b.krit]||[0,0,1])[2]; if(ka!==kb) return ka-kb; return a.ev.tgl<b.ev.tgl ? -1 : a.ev.tgl>b.ev.tgl ? 1 : 0; });
  return out;
}
function maintAlertsHtml(){
  var al = maintAlerts(), kr = al.filter(function(x){ return x.krit==="kritis"; }).length;
  var h = '<section><div class="section-head"><h2>Peringatan barang kosong untuk maintenance</h2><a class="note" href="sp-reservasi.html">Buka Reservasi maintenance &rsaquo;</a></div>';
  if(!al.length) return h+'<div class="panel"><p class="note">Tidak ada barang kurang atau kosong untuk event maintenance.</p></div></section>';
  h += '<div class="row" style="margin-bottom:8px"><span class="tag crit">'+kr+' baris kritis</span><span class="tag warn">'+al.length+' baris kurang / kosong</span></div><div class="panel tbl-wrap" style="padding:0"><table class="list"><tr><th>Prioritas</th><th>Barang</th><th>Kurang</th><th>Event</th><th>Catatan expert &amp; ETA</th><th>Keputusan</th></tr>';
  al.forEach(function(x){
    var it = item(x.l.mat), k = KRIT[x.krit], d = daysTo(x.ev.tgl);
    h += '<tr><td>'+(k ? '<span class="tag '+k[1]+'">'+k[0]+'</span>' : '<span class="tag">belum dikategorikan</span>')+'</td><td><b>'+esc(it.name)+'</b><div class="note"><span class="mono">'+it.mat+'</span> &middot; stok '+stockOf(it.mat)+' '+it.unit+' &middot; bin <span class="mono">'+esc(it.bin)+'</span></div></td><td class="mono">'+x.kurang+' '+it.unit+'</td><td>'+esc(x.ev.name)+'<div class="note">H '+tgFull(x.ev.tgl)+' &middot; '+(d>=0 ? d+' hari lagi' : 'lewat '+(-d)+' hari')+'</div></td><td>'+(x.l.note ? esc(x.l.note) : '<span class="note">belum ada catatan</span>')+(x.l.eta ? '<div class="note">ETA '+tgFull(x.l.eta)+'</div>' : '')+'</td><td>'+(x.l.putusan ? esc(PUTUSAN[x.l.putusan]) : '<span class="tag warn">belum diputuskan</span>')+'</td></tr>';
  });
  return h+'</table></div></section>';
}
function maintBadge(){
  var a = document.querySelector('.topnav a[href="sp-reservasi.html"]'); if(!a) return;
  var t = engTodo(), b = a.querySelector(".nbadge");
  if(!t.n){ if(b) b.parentNode.removeChild(b); return; }
  if(!b){ b = document.createElement("span"); a.appendChild(b); }
  b.className = "nbadge"+(t.k ? " urg" : ""); b.textContent = String(t.n); b.title = t.n+" barang perlu perhatian engineering"+(t.k ? ", "+t.k+" kritis belum aman" : "");
}
// FR-25 / FR-26: stok tertahan terlihat di halaman mekanik; mekanik hanya bisa mengajukan pakai
function heldTag(mat){
  var h = heldBy(mat); if(!h.length) return "";
  var n = h.reduce(function(a, x){ return a+x.line.tahan; }, 0);
  return '<span class="tag info" title="'+esc(h.map(function(x){ return x.ev.name; }).join(", "))+'">'+n+' tertahan untuk '+esc(h[0].ev.name)+(h.length>1 ? ' +'+(h.length-1) : '')+'</span>';
}
function requestUse(mat, q, by, note){
  ensureMaint(); var h = heldBy(mat)[0]; if(!h) return null;
  var open = S.maint.reqs.filter(function(r){ return r.mat===mat && r.status==="diajukan" && r.by===(by||"Mekanik"); })[0]; if(open) return open;
  S.maint.seq++;
  var r = { id:"AJU-"+String(S.maint.seq).padStart(3,"0"), mat:mat, q:Math.max(1, q|0), by:by||"Mekanik", note:note||"", evId:h.ev.id, lineId:h.line.id, status:"diajukan", ts:Date.now(), alasan:"" };
  S.maint.reqs.push(r); maintLog(h.ev, "Pengajuan pakai "+item(mat).name+" ×"+r.q+" dari "+r.by, r.by); saveState(); return r;
}
function decideReq(r, ok, alasan, by){
  var ev = eventById(r.evId), l = ev && lineById(ev, r.lineId);
  r.status = ok ? "disetujui" : "ditolak"; r.alasan = alasan||""; r.by2 = by||"Pemilik event";
  if(ok && l){ var mv = Math.min(r.q, l.tahan); r.q = mv; l.tahan -= mv; l.tunda += mv; 
    // barang masih di gudang: pengajuan jadi pesanan biasa (order unplan) atas nama mekanik, diproses tim sparepart seperti order lain
    var ord = mv>0 ? newOrder({ name:r.by, machine:ev.machine, note:"Dari reservasi maintenance "+ev.name+" ("+r.id+")", items:[{ mat:r.mat, q:mv }] }) : null;
    if(ord) r.orderId = ord.id;
    maintLog(ev, "Pengajuan "+r.id+" disetujui: "+mv+" "+item(r.mat).name+" dilepas untuk "+r.by+(ord ? ", jadi pesanan "+ord.id : "")+"; baris kembali kurang", by); }
  else if(ev) maintLog(ev, "Pengajuan "+r.id+" ditolak"+(alasan ? ": "+alasan : ""), by);
  saveState();
}
function closeMaint(ev, used, by){
  ev.lines.forEach(function(l){
    if(l.dilepas) return;
    var u = Math.max(0, Math.min(l.tahan, used && used[l.id]!=null ? used[l.id] : l.tahan));
    l.terpakai = u; if(u>0){ S.stock[l.mat] = Math.max(0, stockOf(l.mat)-u); S.hist.push({ m:ev.machine, s:"", mat:l.mat, d:todayStr(), q:u, by:ev.id }); }
    l.kembali = l.tahan-u; l.gagal = l.tunda; l.tahan = 0; l.tunda = 0;
  });
  ev.status = "selesai"; ev.closed = Date.now();
  var f = ev.lines.filter(function(l){ return l.gagal>0; }).length;
  maintLog(ev, "Event ditutup: "+ev.lines.filter(function(l){ return l.terpakai>0; }).length+" baris terpakai, "+f+" baris gagal diganti karena kosong", by);
  saveState();
}
function newEvent(o){
  ensureMaint(); S.maint.seq++;
  var ev = { id:"MNT-"+todayStr().slice(2,4)+todayStr().slice(5,7)+"-"+String(S.maint.seq).padStart(3,"0"), name:o.name, machine:o.machine, tgl:o.tgl, cakupan:o.cakupan||"Seluruh mesin", status:"aktif", planner:o.planner||"Planner engineering", expert:o.expert||"", created:Date.now(), lines:[], log:[] };
  S.maint.events.push(ev); maintLog(ev, "Event dibuat untuk "+(machineById(o.machine)||{}).name+", H "+tgFull(o.tgl), ev.planner); saveState(); return ev;
}
function seedMaint(){
  ensureMaint(); S.maint.seq++;
  var ev = { id:"MNT-"+todayStr().slice(2,4)+todayStr().slice(5,7)+"-"+String(S.maint.seq).padStart(3,"0"), name:"Maintenance Facial 26 (contoh)", contoh:true, machine:"FCI26", tgl:addDays(todayStr(), 21), cakupan:"Seluruh mesin", status:"aktif", planner:"Planner engineering", expert:"Expert mesin Facial", created:Date.now(), lines:[], log:[] };
  S.maint.events.push(ev); maintLog(ev, "Event contoh dibuat", "sistem");
  [["2001004",4,"penting"],["2001015",4,"kritis"],["2001302",6,"opsional"],["2001007",6,"kritis"],["2001006",2,"kritis"],["2001480",1,"penting"]].forEach(function(r){ if(item(r[0])) addLine(ev, r[0], r[1], r[2], "sistem"); });
  sendLines(ev, "sistem", true);
  var l = ev.lines.filter(function(x){ return x.mat==="2001006"; })[0]; if(l) l.note = "Dipakai saat ganti roller unwind; tanpa ini roller tidak bisa dipasang.";
  var l2 = ev.lines.filter(function(x){ return x.mat==="2001480"; })[0]; if(l2){ l2.tindakan = "beli_biasa"; l2.eta = addDays(ev.tgl, 10); l2.ref = "PR 1000xxxx"; }
  return ev;
}
// hapus event dari daftar (hanya yang sudah selesai/dibatalkan)
function deleteEvent(id){
  var ev = eventById(id); if(!ev || evActive(ev)) return false;
  S.maint.events = S.maint.events.filter(function(e){ return e.id!==id; }); S.maint.reqs = S.maint.reqs.filter(function(r){ return r.evId!==id; });
  saveState(); return true;
}
// klik "Ajukan pakai" di halaman mekanik
document.addEventListener("click", function(e){
  var b = e.target && e.target.closest ? e.target.closest("[data-req]") : null; if(!b) return;
  var who = ""; try{ who = (document.querySelector("#who")||{}).value || localStorage.getItem("sp-who") || ""; }catch(x){}
  var qi = b.parentNode && b.parentNode.querySelector ? b.parentNode.querySelector("[data-rqty]") : null, qn = qi ? Math.max(1, parseInt(qi.value, 10) || 1) : 1;
  var r = requestUse(b.getAttribute("data-req"), qn, who || "Mekanik");
  if(r){ b.disabled = true; b.textContent = "Pengajuan terkirim ke "+((eventById(r.evId)||{}).planner||"pemilik event"); }
});

function seedMaint2(){ S.maint = { seq:0, events:[], reqs:[] }; }

// serah terima di hari maintenance: stok berkurang saat barang diserahkan ke mekanik
function handOver(ev, l, by){
  var n = l.tahan; if(n<=0) return;
  S.stock[l.mat] = Math.max(0, stockOf(l.mat)-n); l.diambil = (l.diambil||0)+n; l.tahan = 0; l.siapH = true; l.serahT = Date.now();
  S.hist.push({ m:ev.machine, s:"", mat:l.mat, d:todayStr(), q:n, by:ev.id });
  maintLog(ev, "Diserahkan ke mekanik: "+item(l.mat).name+" ×"+n+" (stok berkurang)", by||"Tim sparepart"); saveState();
}
function returnUnused(ev, l, q, by){
  q = Math.max(0, Math.min(q|0, (l.diambil||0)-(l.kembali||0)-(l.reject||0))); if(!q) return;
  S.stock[l.mat] = stockOf(l.mat)+q; l.kembali = (l.kembali||0)+q;
  if(!evActive(ev)) l.terpakai = (l.diambil||0)-(l.kembali||0);
  var left = q;
  for(var i=S.hist.length-1;i>=0 && left>0;i--){ var h = S.hist[i]; if(h.by===ev.id && h.mat===l.mat){ var d = Math.min(left, h.q); h.q -= d; left -= d; if(h.q<=0) S.hist.splice(i,1); } }
  maintLog(ev, "Tidak terpakai, kembali ke rak: "+item(l.mat).name+" \u00d7"+q, by||"Tim sparepart"); saveState();
}
/* ================= pengembalian barang (order unplan dan reservasi maintenance) =================
   Dicatat petugas sparepart di loket, mekanik tidak mengajukan. Kondisi "baik": stok naik dan pemakaian di riwayat mesin turun.
   Kondisi "reject" (rusak/cacat): stok dan riwayat tidak berubah, hanya tercatat. Batas 7 hari setelah serah terima (lewat batas = hanya ditandai). */
var RET_DAYS = 7;
function retLate(t){ return !!t && (Date.now()-t)/86400000 > RET_DAYS; }
function orderDoneT(o){ for(var i=o.log.length-1;i>=0;i--) if(o.log[i].s==="selesai") return o.log[i].t; return o.ts; }
function orderTaken(o, mat){ var n = 0; o.items.forEach(function(x){ if(x.mat===mat && x.res==="pakai") n += x.q; }); return n; }
function orderRetN(o, mat, k){ var n = 0; (o.ret||[]).forEach(function(r){ if(r.mat===mat && (!k || r.k===k)) n += r.q; }); return n; }
function orderCanReturn(o, mat){ return o.status==="selesai" ? Math.max(0, orderTaken(o, mat) - orderRetN(o, mat)) : 0; }
function lineCanReturn(l){ return Math.max(0, (l.diambil||0)-(l.kembali||0)-(l.reject||0)); }
function histMinus(by, mat, q){ for(var i=S.hist.length-1;i>=0 && q>0;i--){ var h = S.hist[i]; if(h.by===by && h.mat===mat){ var d = Math.min(q, h.q); h.q -= d; q -= d; if(h.q<=0) S.hist.splice(i,1); } } }
function returnOrder(o, mat, q, kond, alasan, by, ganti){
  q = Math.max(0, Math.min(q|0, orderCanReturn(o, mat))); if(!q) return null;
  var rec = { t:Date.now(), mat:mat, q:q, k:kond==="reject" ? "reject" : "baik", alasan:alasan||"", by:by||"Tim sparepart", late:retLate(orderDoneT(o)), ganti:"" };
  if(rec.k==="baik"){ S.stock[mat] = stockOf(mat)+q; histMinus(o.id, mat, q); }
  else if(ganti){ var n = newOrder({ name:o.name, machine:o.machine, sec:o.sec, note:"Pengganti barang reject dari "+o.id, items:[{ mat:mat, q:q }] }); rec.ganti = n.id; }
  (o.ret = o.ret || []).push(rec); saveState(); return rec;
}
function returnMaint(ev, l, q, kond, alasan, by, ganti, nama){
  q = Math.min(q|0, lineCanReturn(l)); if(q<=0) return null;
  var rec = { t:Date.now(), q:q, k:kond==="reject" ? "reject" : "baik", alasan:alasan||"", by:by||"Tim sparepart", late:retLate(l.serahT), ganti:"" };
  if(rec.k==="baik") returnUnused(ev, l, q, by);
  else {
    l.reject = (l.reject||0)+q;
    if(ganti){ var n = newOrder({ name:nama||"Mekanik maintenance", machine:ev.machine, note:"Pengganti barang reject dari "+ev.id, items:[{ mat:l.mat, q:q }] }); rec.ganti = n.id; }
    maintLog(ev, "Barang reject dikembalikan: "+item(l.mat).name+" \u00d7"+q+(alasan ? " ("+alasan+")" : "")+(rec.ganti ? ", pengganti jadi pesanan "+rec.ganti : ""), by||"Tim sparepart");
  }
  (l.rets = l.rets || []).push(rec); saveState(); return rec;
}
function retText(rs){
  var b = 0, r = 0; (rs||[]).forEach(function(x){ if(x.k==="reject") r += x.q; else b += x.q; });
  return (b ? "dikembalikan \u00d7"+b : "")+(b && r ? ", " : "")+(r ? "reject \u00d7"+r : "");
}
function finishMaint(ev, by){
  ev.lines = ev.lines.filter(function(l){ return !l.draft; });
  ev.lines.forEach(function(l){ if(l.dilepas) return; l.terpakai = (l.diambil||0)-(l.kembali||0); l.gagal = l.tunda; if(l.tahan>0) maintLog(ev, "Tidak diambil, tahanan dilepas: "+item(l.mat).name+" ×"+l.tahan, by); l.tahan = 0; l.tunda = 0; });
  ev.status = "selesai"; ev.closed = Date.now();
  var f = ev.lines.filter(function(l){ return l.gagal>0; }).length;
  maintLog(ev, "Maintenance selesai"+(f ? "; "+f+" barang gagal diganti karena kosong" : ""), by||"Tim sparepart"); saveState();
}
