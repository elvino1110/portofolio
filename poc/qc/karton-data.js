/* Data QC karton, dipakai bersama oleh aplikasi QC (qc/index.html) dan gudang karton (karton.html).
   MASTER = salinan master karton di karton.html: [no material, kode box, P, L, T (mm), flute, jml SKU, nama produk, kategori, pilot] */
(function(w){
  "use strict";
  var MASTER = [["20666453","L500",730,510,410,"K150/M125",1,"Lion Facial Kiloan 500's MS","Facial",1],["20758947","LNL1",485,455,310,"550GSM",1,"Livi Napkin 100's x 30 Maldives","Napkin",1],["20762686","NVT150S",440,370,505,"550G",1,"Nice Value Toilet Rolls 150's 10Roll","Toilet",1],["20826994","LEJP",460,460,365,"K200/M150",1,"Livi EVO JRT 200M x 16Roll OL (Philipine)","Toilet",1],["20890916","SAR1",885,395,325,"K150/M125",1,"Jolly facial Kiloan 700 gr (Limited Edition)","Facial",1],["20910979","PPBL",370,310,319,"WK200/M150",1,"Paperblue Interfold Toilet 250's","Toilet",1],["20980322","LEMN",510,310,430,"K125/M125",1,"Livi EVO Napkin MG White Full Embossed Potong 2 100's","Napkin",1],["20980684","I900",570,510,410,"K200/M150",2,"Indomaret Facial Kiloan 900gr MS","Facial",1],["20980686","LEC1",655,505,405,"K200/M150",1,"Livi ECO Facial Refill Pop Up 1000gr","Facial",1],["20980795","LFSP",510,405,395,"K150/M150",1,"Larisst Facial Softpack 220's MS","Facial",1],["20983409","LRT5",430,370,220,"K125/M125",2,"Larisst Facial Travel Pack 50's MS","Facial",1],["20984355","LFCP",610,510,455,"K200/M150",2,"Livi EVO Facial Tissue Plain Flat Box 50'sx72boxes","Facial",1],["20984368","LFPB",560,450,450,"K125/M125",2,"Livi EVO Facial Tissue Plain Cube Box, 50'sx60boxes","Facial",1],["20986756","NPUS",530,370,375,"K150/M150",4,"Nice Facial Pop Up 200's Attractive","Facial",1],["20996167","JTCL",480,400,540,"K125/M125",1,"Jolly Kuliner Facial Core Lunak Emboss 10 Roll","Toilet",1],["21001983","PST8",360,360,450,"K150/M150",1,"Paseo Towel 3 Roll Calorie Absorb","Toilet",1],["21015195","PB4N",465,365,405,"K150/M150",1,"Paseo Luxuri Bathroom Tissue 3ply 300's 4 roll","Toilet",1],["21015196","PBRN",420,315,400,"K150/M150",1,"Paseo Luxuri Bathroom 300s 3ply 12rolls x 4 pack","Toilet",1],["21015197","NB1R",485,390,475,"K150/M150",2,"Nice Bathroom Tissue 150's 2ply Single roll MT","Toilet",1],["21015198","NB4R",390,390,570,"K150/M150",2,"Nice Bathroom Tissue 150's 4 roll x 24 pack","Toilet",1],["21040762","LEP1",410,320,420,"K150/M150",1,"Livi EVO Pop Up Napkin 200's","Napkin",1],["21053374","LPN1",500,210,400,"K125/M125",1,"Livi Pop Up 200's Napkin","Napkin",1],["21058722","NLSG",375,320,540,"K125/M150",2,"Nice Living Facial Softpack 250's GT","Facial",1],["21060170","CLNP",470,300,610,"K125/M125",1,"LotteMart Choice L Napkin Luncheon 250'sx 12Pack","Napkin",1],["21109752","NKFC",410,330,480,"K125/M125",1,"KFC Napkin Luncheon 60's","Napkin",1],["21114813","NHKN",630,250,450,"K125/M125",1,"Hokben Napkin 50'sx60pack","Napkin",1],["21114815","NAWN",455,310,325,"K125/M125",1,"A&W Napkin Luncheon  300'sX20pack","Napkin",1],["21114816","NYSN",485,325,360,"K125/M125",1,"Yoshinoya Luncheon Napkin 50's x60pack","Napkin",1],["21120620","LNLN",470,220,770,"K125/M125",1,"Larrist Napkin 100s Banded 4","Napkin",1],["21152713","N10B",530,420,575,"K125/M112",2,"Nice Toilet 10 Roll Emboss 510 Helai Bogof","Toilet",1],["21183145","P109",435,315,240,"K125/M125",1,"Paseo Elegant Facial Travelpack 108 ply GT","Facial",1]];
  // contoh dengan gambar desain asli (belum ada di master gudang)
  MASTER.push(["21183109","P542",563,425,350,"K125/M150",1,"Paseo Smart Softpack 540's x 48 Pack GT (New Batik)","Facial",1]);
  // SKU FG -> no material karton (dari Data Cbox Description.xlsx). QR di karton berisi SKU FG.
  var SKU = {"69920671":"21183109","69916424":"21053374","69921402":"21152713","69919510":"21040762","69911034":"20980322","69917103":"20984368","69907905":"21114815","69917102":"20984355","69917101":"20980686","69910333":"21114816","69917325":"20980684","69911711":"21114813","69920947":"20980684","69918570":"20996167","69919333":"20890916","69920932":"21109752","69917318":"20980795","69917319":"20983409","69920130":"20983409","69920270":"21120620","69917373":"20666453","69920342":"20984355","69920343":"20984368","69919188":"21060170","69919846":"21058722","69920366":"21058722","69918418":"20986756","69920360":"20986756","69918419":"20986756","69920361":"20986756","69921380":"21152713","69918831":"21001983","69918623":"20762686","69919041":"21015195","69919042":"21015196","69919043":"21015197","69920520":"21015197","69919044":"21015198","69920521":"21015198","69917261":"20826994","69917358":"20910979","69911241":"20758947","69920852":"21183145"};
  // nama SKU FG dari file yang sama
  var SKUN = {"69920671":"Paseo Smart Softpack 540's x 48 Pack GT (New Batik)","69916424":"Livi Pop Up 200's Napkin","69921402":"Nice Toilet 10 Roll Emboss 510 Helai Bogof","69919510":"Livi EVO Pop Up Napkin 200's","69911034":"Livi EVO Napkin MG White Full Embossed Potong 2 100's","69917103":"Livi EVO Facial Tissue Plain Cube Box, 50'sx60boxes","69907905":"A&W Napkin Luncheon 300'sX20pack","69917102":"Livi EVO Facial Tissue Plain Flat Box 50'sx72boxes","69917101":"Livi ECO Facial Refill Pop Up 1000gr","69910333":"Yoshinoya Luncheon Napkin 50's x60pack","69917325":"Indomaret Facial Kiloan 900gr MS","69911711":"Hokben Napkin 50'sx60pack","69920947":"Indomaret Facial Kiloan 900gr MS (Pack Lama)","69918570":"Jolly Kuliner Facial Core Lunak Emboss 10 Roll","69919333":"Jolly facial Kiloan 700 gr (Limited Edition)","69920932":"KFC Napkin Luncheon 60's","69917318":"Larisst Facial Softpack 220's MS","69917319":"Larisst Facial Travel Pack 50's MS","69920130":"Larisst Facial Travel Pack 50's MS","69920270":"Larrist Napkin 100s Banded 4","69917373":"Lion Facial Kiloan 500's MS","69920342":"Livi EVO Facial Tissue Plain Flat Box 50'sx72boxes","69920343":"Livi EVO Facial Tissue Plain Cube Box, 50'sx60boxes","69919188":"LotteMart Choice L Napkin Luncheon 250'sx 12Pack","69919846":"Nice Living Facial Softpack 250's GT","69920366":"Nice Living Facial Softpack 250's GT","69918418":"Nice Facial Pop Up 200's Attractive","69920360":"Nice Facial Pop Up 200's Attractive","69918419":"Nice Facial Pop Up 200's Multi Pack MS","69920361":"Nice Facial Pop Up 200's Multi Pack MS","69921380":"Nice Toilet 10 Roll Emboss 510 Helai Bogof","69918831":"Paseo Towel 3 Roll Calorie Absorb","69918623":"Nice Value Toilet Rolls 150's 10Roll","69919041":"Paseo Luxuri Bathroom Tissue 3ply 300's 4 roll","69919042":"Paseo Luxuri Bathroom 300s 3ply 12rolls x 4 pack","69919043":"Nice Bathroom Tissue 150's 2ply Single roll MT","69920520":"Nice Bathroom Tissue 150's 2ply Single roll MT","69919044":"Nice Bathroom Tissue 150's 4 roll x 24 pack","69920521":"Nice Bathroom Tissue 150's 4 roll x 24 pack","69917261":"Livi EVO JRT 200M x 16Roll OL (Philipine)","69917358":"Paperblue Interfold Toilet 250's","69911241":"Livi Napkin 100's x 30 Maldives","69920852":"Paseo Elegant Facial Travelpack 108 ply GT"};
  var here = document.currentScript ? document.currentScript.src : "";
  var REF = { "21183109": here ? new URL("ref/21183109.jpg", here).href : "" };
  /* Master plastik: CONTOH semua (no material, ukuran, tebal, barcode), karena data aslinya belum ada.
     [no material, nama, kategori, lebar film mm, panjang potong mm, tebal mikron, SKU FG, barcode produk, bahan] */
  var PLASTIK = [["31000101","Plastik Paseo Smart 540's GT","Facial",560,385,38,"69920671","8990000101017","PE putih, cetak 4 warna"],["31000102","Plastik Nice Facial Pop Up 200's","Facial",430,290,32,"69918418","8990000101024","PE putih, cetak 5 warna"],["31000103","Plastik Nice Bathroom 150's Single roll MT","Toilet",340,310,28,"69919043","8990000101031","PE bening, cetak 4 warna"],["31000104","Plastik Nice Bathroom 150's 4 roll","Toilet",340,310,28,"69920521","8990000101048","PE bening, cetak 4 warna"],["31000105","Plastik Livi EVO Pop Up Napkin 200's","Napkin",380,265,30,"69919510","8990000101055","PE putih, cetak 3 warna"],["31000106","Plastik Paseo Elegant Travel Pack 108 ply GT","Facial",290,180,35,"","8990000101062","PE putih, cetak 6 warna"]];
  var BY = {}; MASTER.forEach(function(r){ BY[r[0]] = { code:r[0], box:r[1], p:r[2], l:r[3], t:r[4], flute:r[5], sku:r[6], name:r[7].replace(/\s+/g, " "), cat:r[8], jenis:"karton" }; });
  PLASTIK.forEach(function(r){ BY[r[0]] = { code:r[0], name:r[1], cat:r[2], lebar:r[3], pot:r[4], mic:r[5], skuP:r[6], ean:r[7], bahan:r[8], jenis:"plastik" }; });
  function jenisOf(r){ var m = r && BY[r.mat]; return (m && m.jenis) || (r && r.jenis) || "karton"; }
  // parameter cek fisik (urutan = urutan di layar)
  var VIS = [
    { k:"desain", n:"Nama produk & desain", hint:"Sama dengan master di atas" },
    { k:"cetak",  n:"Kode yang tercetak", hint:"Kode box dan no material" },
    { k:"warna",  n:"Kualitas cetak", hint:"Warna jelas, tidak luntur atau bergeser" },
    { k:"fisik",  n:"Kondisi karton", hint:"Tidak basah, sobek, atau penyok" },
    { k:"lem",    n:"Lem & lipatan", hint:"Sambungan merekat, lipatan rapi" }
  ];
  var VIS_P = [
    { k:"desain", n:"Nama produk & desain", hint:"Sama dengan master di atas" },
    { k:"cetak",  n:"Barcode produk", hint:"Terbaca dan angkanya sama" },
    { k:"warna",  n:"Warna & kualitas cetak", hint:"Tidak luntur, belang, atau bergeser" },
    { k:"gulung", n:"Gulungan", hint:"Rapi, arah gulung benar, eye mark jelas" },
    { k:"fisik",  n:"Kondisi roll", hint:"Tidak sobek, basah, atau penyok" }
  ];
  function visOf(r){ return jenisOf(r)==="plastik" ? VIS_P : VIS; }
  // parameter lab plastik: CONTOH, menunggu daftar resmi dari QC
  var LAB_P = [
    { k:"lebar", n:"Lebar film", u:"mm", dim:true }, { k:"mic", n:"Ketebalan", u:"mikron" }, { k:"tarik", n:"Kuat tarik", u:"N/mm²" },
    { k:"mulur", n:"Mulur", u:"%" }, { k:"seal", n:"Kuat seal", u:"N/15mm" }, { k:"cof", n:"COF", u:"" }
  ];
  function labOf(r){ return jenisOf(r)==="plastik" ? LAB_P : LAB; }
  // parameter lab; ukuran dibandingkan otomatis ke master, sisanya ke spek yang diisi QC
  var LAB = [
    { k:"p", n:"Panjang", u:"mm", dim:true }, { k:"l", n:"Lebar", u:"mm", dim:true }, { k:"t", n:"Tinggi", u:"mm", dim:true },
    { k:"thick", n:"Ketebalan", u:"mm" }, { k:"burst", n:"Bursting", u:"kgf/cm²" }, { k:"bct", n:"BCT", u:"kgf" }
  ];
  /* POC: DN_DEMO menggantikan SAP. Nanti cukup ganti isi dnLookup(); bentuk hasilnya tetap. */
  var DN_DEMO = {
    "DN-KTN-001": { nopol:"B 9045 KTA", supplier:"Supplier karton contoh A", lines:[["20986756",2400],["21015197",1200],["21058722",800]] },
    "DN-KTN-002": { nopol:"B 9720 UYT", supplier:"Supplier karton contoh B", lines:[["21053374",1500],["21040762",1000]] },
    "DN-KTN-003": { nopol:"B 9312 KYZ", supplier:"Supplier karton contoh C", lines:[["21183109",1500],["21183145",900]] },
    "DN-PLS-001": { jenis:"plastik", nopol:"B 9558 PLA", supplier:"Supplier plastik contoh D", lines:[["31000101",24,612],["31000103",18,436],["31000105",12,288]] },
    "DN-PLS-002": { jenis:"plastik", nopol:"B 9701 PLB", supplier:"Supplier plastik contoh E", lines:[["31000102",20,540],["31000106",10,205]] }
  };
  function norm(x){ return String(x||"").trim().toUpperCase().replace(/\s+/g, "-"); }
  function dnLookup(no){ var d = DN_DEMO[norm(no)]; return d ? { no:norm(no), jenis:d.jenis||"karton", nopol:d.nopol, supplier:d.supplier, lines:d.lines.map(function(x){ return { mat:x[0], qty:x[1], kg:x[2]||0 }; }), src:"SAP (simulasi)" } : null; }
  // isi barcode di karton = no material (8 digit). Label QR gudang (BC-..., LOC-...) bukan barcode karton.
  function parse(raw, jenis){
    var s = String(raw||"").trim().toUpperCase(); if(!s) return { type:"kosong" };
    if(/^(BC|LOC|MC|SN)-/.test(s)) return { type:"gudang", raw:s };
    var c = s.replace(/^0+(?=\d{8}$)/, ""); if(BY[c]) return { type:"mat", mat:c, raw:s };
    var pl = PLASTIK.filter(function(r){ return r[7]===s || (jenis==="plastik" && r[6]===s); })[0]; if(pl) return { type:"mat", mat:pl[0], sku:pl[6]===s ? s : "", raw:s };
    if(SKU[s]) return { type:"mat", mat:SKU[s], sku:s, raw:s };
    var tk = s.split(/[^0-9]+/).map(function(x){ return x.replace(/^0+(?=\d{8}$)/, ""); }).filter(function(x){ return BY[x]; });
    if(tk.length) return { type:"mat", mat:tk[0], raw:s };
    var bx = MASTER.filter(function(r){ return r[1].toUpperCase()===s; }); if(bx.length===1) return { type:"mat", mat:bx[0][0], raw:s };
    return { type:"asing", raw:s };
  }
  function progress(r){ var ch = (r && r.chk) || {}, n = 0, bad = [], V = visOf(r); V.forEach(function(p){ if(ch[p.k]) n++; if(ch[p.k]==="bad") bad.push(p); }); return { n:n, total:V.length, bad:bad, done:n===V.length }; }
  function limits(mat, spec, tol){
    var m = BY[mat], o = {}; tol = tol==null ? 0.02 : tol;
    labOf({ mat:mat }).forEach(function(p){ if(p.k==="lebar"){ o[p.k] = m ? [m.lebar-3, m.lebar+3] : null; return; } o[p.k] = p.dim ? (m ? [Math.round(m[p.k]*(1-tol)), Math.round(m[p.k]*(1+tol))] : null) : ((spec && spec[p.k]) || null); }); return o;
  }
  function inRange(v, a){ if(!a || v===null || v===undefined || v==="" || isNaN(v)) return null; if(a[0]!==null && a[0]!==undefined && v<a[0]) return false; if(a[1]!==null && a[1]!==undefined && v>a[1]) return false; return true; }
  function labOut(r, spec, tol){ if(!r || !r.lab) return []; var L = limits(r.mat, spec, tol); return labOf(r).filter(function(p){ return inRange(r.lab.vals[p.k], L[p.k])===false; }); }
  // status satu no material dalam satu surat jalan. out = nama parameter lab di luar batas (disimpan saat hasil lab disimpan)
  function status(r){
    if(!r) return { key:"none", label:"Belum dicek QC", cls:"dim" };
    var w = r.samp && !r.lab ? " · menunggu lab" : "";
    if(r.disp==="hold") return { key:"hold", label:"Hold QC"+w, cls:"warn" };
    if(r.disp==="reject") return { key:"reject", label:"Reject QC", cls:"crit" };
    if(r.disp==="release") return { key:"release", label:"OK dari QC", cls:"ok" };
    var pr = progress(r);
    if(!r.vis) return { key:"cek", label:pr.n ? "Dicek "+pr.n+"/"+pr.total : "Belum selesai dicek", cls:"info" };
    if(pr.bad.length) return { key:"temuan", label:"Temuan: "+pr.bad.map(function(p){ return p.n; }).join(", ")+w, cls:"crit" };
    if(r.extra) return { key:"extra", label:"Menunggu keputusan QC", cls:"crit" };
    if(r.lab && r.labOut && r.labOut.length) return { key:"labout", label:"Lab di luar batas: "+r.labOut.join(", "), cls:"crit" };
    if(r.samp && !r.lab) return { key:"wait", label:"Menunggu hasil lab", cls:"warn" };
    if(r.lab) return { key:"labok", label:"Cek dan lab OK", cls:"ok" };
    return { key:"visok", label:"Cek OK", cls:"ok" };
  }
  function warn(r){
    var s = status(r), n = r && r.dispNote ? " ("+r.dispNote+")" : "";
    if(s.key==="reject") return { cls:"crit", text:"REJECT dari QC"+n+". Jangan dipakai." };
    if(s.key==="hold") return { cls:"crit", text:"HOLD dari QC"+n+". Jangan dipakai dulu, tanya QC." };
    if(s.key==="temuan" || s.key==="extra" || s.key==="labout") return { cls:"warn", text:"QC menemukan masalah di karton ini dan belum memutuskan. Tanya QC dulu." };
    return null;
  }
  w.KQC = { PLASTIK:PLASTIK, jenisOf:jenisOf, visOf:visOf, labOf:labOf, LAB_P:LAB_P, REF:REF, SKUN:SKUN, SKU:SKU, skuOf:function(mat){ var m = BY[mat]; if(m && m.jenis==="plastik") return m.skuP ? [m.skuP] : []; return Object.keys(SKU).filter(function(k){ return SKU[k]===mat; }); }, MASTER:MASTER, BY:BY, VIS:VIS, LAB:LAB, names:function(){ return Object.keys(DN_DEMO); }, norm:norm, dnLookup:dnLookup, parse:parse, progress:progress, limits:limits, inRange:inRange, labOut:labOut, status:status, warn:warn, key:function(dn, mat){ return norm(dn)+"|"+mat; } };
})(window);
