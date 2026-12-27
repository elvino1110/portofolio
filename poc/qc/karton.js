/* Modul QC karton. Dipanggil dari qc/index.html; memakai KQC (karton-data.js) dan penyimpanan TASKS di jrt-core.js.
   Catatan: qckA = kedatangan, qckL = satu no material dalam satu surat jalan, qckS = spek lab. */
window.KQ = (function(){
  "use strict";
  var A = null, K = { dn:"", tab:"cek", cur:"", warn:"", viaCam:false, open:"", labOpen:"", labEdit:"", draft:{}, note:{}, confirm:"", spOpen:"", form:null, dnai:null };
  var WH = { dn:{}, tol:0.02, sub:false }, FOTO = {}, FERR = {};
  function api(x){ A = x; }
  function E(s){ return document.querySelector(s); }
  function fmt(n){ return Math.round(n||0).toLocaleString("id-ID"); }
  function M(c){ return KQC.BY[c] || null; }
  function nm(c){ var m = M(c); return m ? m.name : "Tidak dikenal di master"; }

  function isP(){ var a = arrRec(K.dn); return !!a && a.jenis==="plastik"; }
  function W(){ return isP() ? "plastik" : "karton"; }
  function mTx(m){ return !m ? "" : m.jenis==="plastik" ? "lebar "+m.lebar+" mm, "+m.mic+" mikron" : "kode box "+m.box; }
  function qTx(x){ var m = M(x.mat); return m && m.jenis==="plastik" ? fmt(x.qty)+" roll"+(x.kg ? ", "+fmt(x.kg)+" kg" : "") : fmt(x.qty)+" pcs"; }

  /* ---------- data ---------- */
  function all(kind){ return TASKS.filter(function(t){ return t.kind===kind; }); }
  function arrRec(dn){ return all("qckA").filter(function(t){ return t.dn===dn; })[0] || null; }
  function recs(dn){ return all("qckL").filter(function(t){ return t.dn===dn; }); }
  function rec(dn, mat){ return recs(dn).filter(function(t){ return t.mat===mat; })[0] || null; }
  function cur(){ return K.cur ? rec(K.dn, K.cur) : null; }
  function line(dn, mat){ var a = arrRec(dn); return a ? a.lines.filter(function(x){ return x.mat===mat; })[0] || null : null; }
  function missing(dn){ var a = arrRec(dn); return a ? a.lines.filter(function(x){ return !rec(dn, x.mat); }) : []; }
  function spec(mat){ return all("qckS").filter(function(t){ return t.mat===mat; })[0] || null; }
  function lim(mat){ return KQC.limits(mat, spec(mat), WH.tol); }
  function mkArr(d){
    var a = arrRec(d.no), by = {}, L = [];
    d.lines.forEach(function(x){ if(by[x.mat]) { by[x.mat].qty += x.qty; by[x.mat].kg += x.kg||0; } else { by[x.mat] = { mat:x.mat, qty:x.qty, kg:x.kg||0 }; L.push(by[x.mat]); } });
    if(!a){ a = { kind:"qckA", seq:Date.now()+TASKS.length, id:"QCKA-"+qcSafeId(d.no), dn:d.no, status:"qc" }; TASKS.push(a); }
    a.jenis = d.jenis||"karton"; a.by = a.by || QX.by(); a.nopol = d.nopol||""; a.supplier = d.supplier||""; a.src = d.src||""; a.lines = L; a.ts = Date.now();
    demoSpec(true); saveState(); return a;
  }
  function mkRec(mat, extra, o){
    var r = { kind:"qckL", seq:Date.now()+TASKS.length, id:"QCKL-"+qcSafeId(K.dn)+"-"+qcSafeId(mat), dn:K.dn, jenis:(M(mat)||{}).jenis || W(), mat:mat, extra:!!extra, scans:1, chk:{}, vis:null, samp:null, lab:null, labOut:[], labHist:[], disp:"", dispNote:"", dispTs:0, status:"qc", ts:Date.now() };
    if(o && o.noscan) r.noscan = true; TASKS.push(r); saveState(); return r;
  }
  // angka CONTOH, bukan spek asli
  function demoSpec(only){
    KQC.MASTER.forEach(function(m){ if(!only || !spec(m[0])) setSpec(m[0], { thick:[2.8, 4.2], burst:[7, null], bct:[150, null] }); });
    KQC.PLASTIK.forEach(function(m){ if(!only || !spec(m[0])) setSpec(m[0], { mic:[Math.round(m[5]*0.92), Math.round(m[5]*1.08)], tarik:[18, null], mulur:[300, null], seal:[8, null], cof:[0.15, 0.3] }); });
  }
  function setSpec(mat, v){ var s = spec(mat); if(!s){ s = { kind:"qckS", seq:Date.now()+TASKS.length, id:"QCKS-"+mat, mat:mat, status:"qc" }; TASKS.push(s); } Object.keys(v).forEach(function(k){ s[k] = v[k]; }); s.ts = Date.now(); }
  function tag(r){ var s = KQC.status(r); return '<span class="tag '+s.cls+'">'+esc(s.label)+'</span>'; }
  function xTag(r){ return (r.extra ? '<span class="tag crit fill">Tidak ada di surat jalan</span>' : '')+(r.noscan ? '<span class="tag dim">Tanpa scan</span>' : ''); }
  // perlu keputusan QC: sudah selesai dicek, bermasalah, belum OK / Reject
  function isCase(r){ return !!r.vis && (!!r.extra || KQC.progress(r).bad.length>0 || (r.labOut||[]).length>0 || !!r.disp || (r.labHist||[]).length>0); }
  function isOpen(r){ return isCase(r) && r.disp!=="reject" && r.disp!=="release"; }
  function stat(dn){
    var rs = recs(dn), a = arrRec(dn), s = { tot:(a ? a.lines.length : 0)+rs.filter(function(r){ return r.extra; }).length, vis:0, samp:0, lab:0, open:0, cases:0 };
    rs.forEach(function(r){ if(r.vis) s.vis++; if(r.samp) s.samp++; if(r.samp && r.lab) s.lab++; if(isCase(r)) s.cases++; if(isOpen(r)) s.open++; });
    s.done = s.tot>0 && s.vis>=s.tot && !s.open && s.lab>=s.samp; return s;
  }

  /* ---------- sambungan ke gudang karton: DN yang diinput admin + posisi stoknya ---------- */
  function whBuild(docs, tol){
    var o = {};
    function add(dn, mat, qty, pos, date, pend){ var k = KQC.norm(dn); if(!k || k==="-" || k==="RETUR" || k==="DN-AWAL" || /^SISA-/.test(k) || !(qty>0)) return; var d = o[k] = o[k] || { no:k, date:date||"", rows:[] }; d.rows.push({ mat:String(mat), qty:qty, pos:pos, pend:!!pend }); if(pend) d.pend = true; if((date||"")>d.date) d.date = date; }
    docs.forEach(function(d){ var pend = d.status!=="TERKONFIRMASI"; (d.lots||[]).forEach(function(l){ add(l.noDn, d.noMaterial, l.qty, d.bin, l.tanggal, pend); }); (d.masuk||[]).forEach(function(l){ add(l.noDn, d.noMaterial, l.qty, d.bin, l.tanggal, true); }); });
    WH.dn = o; if(tol!=null) WH.tol = tol;
  }
  function whLocal(){ try{ var j = JSON.parse(localStorage.getItem("karton-wh-share")||"null"); if(j) whBuild(j.docs||[], j.tol); }catch(e){} }
  function sync(){
    if(STORE.mode==="fb" && STORE.db && !WH.sub){
      WH.sub = true;
      STORE.db.collection("tumpukan").onSnapshot(function(s){ var d = []; s.forEach(function(x){ d.push(x.data()); }); whBuild(d); A.soft(); }, function(){});
      STORE.db.doc("meta/sistem").onSnapshot(function(d){ if(d.exists && d.data().masterTol!=null){ WH.tol = d.data().masterTol; } }, function(){});
    } else if(STORE.mode!=="fb") whLocal();
  }
  window.addEventListener("storage", function(e){ if(e.key==="karton-wh-share" && A && STORE.mode!=="fb"){ whLocal(); A.soft(); } });
  function whLines(d){ var by = {}, L = []; d.rows.forEach(function(x){ if(by[x.mat]) by[x.mat].qty += x.qty; else { by[x.mat] = { mat:x.mat, qty:x.qty }; L.push(by[x.mat]); } }); return L; }
  function whPos(dn, mat){
    var d = WH.dn[dn]; if(!d) return ""; var by = {}, o = [];
    d.rows.filter(function(x){ return x.mat===mat; }).forEach(function(x){ var k = x.pend ? "transit point" : "bin "+x.pos; if(!by[k]) o.push(k); by[k] = (by[k]||0)+x.qty; });
    return o.map(function(k){ return k+" ("+fmt(by[k])+" pcs)"; }).join(", ");
  }
  function lookup(no){
    no = KQC.norm(no); var d = KQC.dnLookup(no); if(d) return d;
    var w = WH.dn[no]; return w ? { no:no, nopol:"", supplier:"", lines:whLines(w), src:"gudang karton" } : null;
  }
  // DN yang sudah diinput gudang (barang masih di transit) tapi belum dibuka QC
  function waiting(){ return Object.keys(WH.dn).filter(function(k){ return WH.dn[k].pend && !arrRec(k); }); }

  /* ---------- gambar desain master per material ---------- */
  function shrink(file, cb, max){ var u = URL.createObjectURL(file), im = new Image(); im.onload = function(){ var k = Math.min(1, (max||900)/Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width*k); c.height = Math.round(im.height*k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); cb(c.toDataURL("image/jpeg", 0.62)); }; im.onerror = function(){ URL.revokeObjectURL(u); cb(null); }; im.src = u; }
  function fotoSet(id, url){
    FOTO[id] = url; delete FERR[id];
    function gagal(){ FERR[id] = 1; A.soft(); }
    if(STORE.mode==="fb"){ STORE.db.collection("material").doc(id).set({ foto:url, ts:Date.now() }).catch(gagal); return; }
    try{ localStorage.setItem("qck-"+id, url); }catch(e){ gagal(); }
  }
  function foto(id){
    if(FOTO[id]!==undefined) return FOTO[id];
    if(STORE.mode==="fb"){ FOTO[id] = ""; STORE.db.collection("material").doc(id).get().then(function(d){ if(d.exists && d.data().foto){ FOTO[id] = d.data().foto; A.soft(); } }).catch(function(){}); return ""; }
    var v = ""; try{ v = localStorage.getItem("qck-"+id)||""; }catch(e){} if(v) FOTO[id] = v; return v;
  }
  function fotoDel(id){ delete FOTO[id]; delete FERR[id]; if(/contoh/.test(id)) return; if(STORE.mode==="fb") STORE.db.collection("material").doc(id).delete().catch(function(){}); else try{ localStorage.removeItem("qck-"+id); }catch(e){} }
  function refId(mat){ return "qcref-"+qcSafeId(mat); }

  /* ---------- gambar acuan ---------- */
  // skema bentangan karton dari ukuran master; dipakai sampai gambar desain asli diisi
  function schemeP(m){
    var h = "", w = 100; for(var i=0;i<3;i++){ var x = 34+i*w; h += '<rect x="'+x+'" y="22" width="'+w+'" height="96"/><rect x="'+(x+w-9)+'" y="24" width="7" height="10" style="fill:#3b2f1e"/>'; }
    return '<svg class="skema" viewBox="0 0 370 150" role="img" aria-label="Skema ukuran film plastik"><ellipse cx="26" cy="70" rx="17" ry="54" style="fill:var(--core)"/><ellipse cx="26" cy="70" rx="6" ry="18" style="fill:var(--surface-2)"/>'+h+'<g><text x="184" y="67" font-size="12" text-anchor="middle" font-weight="700">'+esc(m.name.replace(/^Plastik /, "").replace(/^(.{24}).{2,}$/, "$1…"))+'</text><text x="184" y="84" font-size="10" text-anchor="middle">'+m.mic+' mikron</text><text x="184" y="137" font-size="10" text-anchor="middle">panjang potong '+m.pot+' mm</text><text x="184" y="14" font-size="10" text-anchor="middle">eye mark</text><text x="352" y="74" font-size="10" text-anchor="middle" transform="rotate(-90 352 74)">lebar '+m.lebar+' mm</text></g></svg>';
  }
  function scheme(m){
    if(m.jenis==="plastik") return schemeP(m);
    var s = 330/(2*(m.p+m.l)), P = m.p*s, L = m.l*s, T = m.t*s, f = L/2, x = [5, 5+P, 5+P+L, 5+2*P+L], w = [P, L, P, L], H = T+2*f, h = "";
    x.forEach(function(a, i){ h += '<rect x="'+a+'" y="'+(4+f)+'" width="'+w[i]+'" height="'+T+'"/><rect x="'+(a+1.5)+'" y="4" width="'+(w[i]-3)+'" height="'+f+'"/><rect x="'+(a+1.5)+'" y="'+(4+f+T)+'" width="'+(w[i]-3)+'" height="'+f+'"/>'; });
    function t(a, y, sz, tx, b){ return '<text x="'+a+'" y="'+y+'" font-size="'+sz+'" text-anchor="middle"'+(b ? ' font-weight="700"' : '')+'>'+tx+'</text>'; }
    var cy = 4+f+T/2;
    return '<svg class="skema" viewBox="0 0 340 '+Math.ceil(H+8)+'" role="img" aria-label="Skema ukuran karton">'+h+'<g>'+t(x[0]+P/2, cy+2, 15, esc(m.box), 1)+t(x[2]+P/2, cy+2, 15, esc(m.box), 1)+t(x[0]+P/2, cy+16, 10, "P "+m.p)+t(x[1]+L/2, cy+4, 10, "L "+m.l)+t(x[3]+L/2, cy+4, 10, "↕ T "+m.t)+'</g></svg>';
  }
  function master(r){
    var m = M(r.mat);
    if(!m) return '<div class="msg show crit" style="margin:0">Kode ini tidak ada di master, jadi tidak ada pembanding. Cek product-nya dengan mata, lalu catat temuannya.</div>';
    var rf = foto(refId(r.mat)) || KQC.REF[r.mat] || "";
    var kv = function(k, v){ return '<div><span>'+k+'</span><b>'+esc(v)+'</b></div>'; }, sku = r.sku || KQC.skuOf(m.code).join(", ") || "—";
    return '<div class="mst"><div class="vk">MENURUT BARCODE, INI HARUSNYA</div><div class="mst-n">'+esc(m.name)+'</div><div class="mst-g">'+
      (m.jenis==="plastik" ? kv("No material plastik", m.code)+kv("SKU FG"+(r.sku ? " (discan)" : ""), sku)+kv("Barcode produk", m.ean)+kv("Bahan", m.bahan)+kv("Lebar × potong", m.lebar+" × "+m.pot+" mm")+kv("Tebal", m.mic+" mikron")
        : kv("SKU FG"+(r.sku ? " (discan)" : ""), sku)+kv("Kode box", m.box)+kv("No material karton", m.code)+kv("Ukuran P × L × T", m.p+" × "+m.l+" × "+m.t)+kv("Kategori", m.cat))+'</div>'+
      (rf ? '<figure class="one"><button type="button" class="zoomb" data-kzoom="1" aria-label="Perbesar gambar desain"><img src="'+rf+'" alt="Gambar desain"></button><figcaption>Desain seharusnya. Tekan gambar untuk memperbesar.</figcaption></figure>'
          : '<figure class="one">'+scheme(m)+'<figcaption>Skema dari ukuran master. Gambar desain belum diisi.</figcaption></figure>')+'</div>';
  }
  // gambar desain layar penuh: digeser untuk melihat detail
  document.addEventListener("click", function(e){
    var z = document.getElementById("kzoom"), b = e.target.closest && e.target.closest("[data-kzoom]");
    if(z && e.target.closest("#kzoom button")) return z.remove();
    if(!b) return;
    z = document.createElement("div"); z.id = "kzoom"; z.innerHTML = '<button type="button">&times; Tutup</button><div><img alt="Gambar desain karton diperbesar"></div>';
    z.querySelector("img").src = b.querySelector("img").src; document.body.appendChild(z);
  });

  /* ---------- scan ---------- */
  function twin(mat){ // yang di surat jalan dengan nama paling mirip dan belum discan
    var w = function(c){ return nm(c).toLowerCase().split(/[^a-z0-9]+/).filter(function(x){ return x.length>2; }); }, a = w(mat), best = null, bs = 1;
    missing(K.dn).forEach(function(x){ var n = w(x.mat).filter(function(t){ return a.indexOf(t)>=0; }).length; if(n>bs){ bs = n; best = x.mat; } }); return best;
  }
  function scan(raw, o){
    var p = KQC.parse(raw, isP() ? "plastik" : "karton"); if(p.type==="kosong") return;
    if(p.type==="gudang"){ A.toast("crit", "Itu label gudang <b>"+esc(p.raw)+"</b>, bukan barcode barangnya. Scan barcode atau QR yang tercetak di "+W()+"."); A.render(); return A.toTop(); }
    var mat = p.type==="mat" ? p.mat : p.raw.slice(0, 40), r = rec(K.dn, mat), inDn = !!line(K.dn, mat);
    if(r && r.vis){
      r.scans = (r.scans||1)+1; r.ts = Date.now(); saveState();
      var tx = (r.extra ? "Tidak ada di surat jalan, sudah dicatat: " : "Cocok: ")+nm(mat)+". Sudah "+r.scans+" "+(isP() ? "roll" : "karton")+" discan.";
      if(K.viaCam) return cam(tx);
      A.toast(r.extra ? "warn" : "ok", esc(tx)); A.render(); return A.toTop();
    }
    if(!r){ r = mkRec(mat, !inDn, o); if(!inDn) K.warn = mat; }
    if(p.sku && r.sku!==p.sku){ r.sku = p.sku; saveState(); }
    K.cur = mat; A.render(); A.toTop();
  }
  function cam(note){
    A.openCam("Scan "+W(), "Arahkan kamera ke barcode atau QR di "+W()+".", function(c){ scan(c); });
    K.viaCam = A.camOn(); if(note){ if(A.camOn()) E("#cam-msg").textContent = note; else { A.toast("ok", esc(note)); A.render(); } }
  }
  function finish(r){ var p = KQC.progress(r); r.vis = p.done ? { ts:(r.vis && r.vis.ts) || Date.now() } : null; r.ts = Date.now(); return p; }
  function answer(k, v){
    var r = cur(); if(!r) return; var was = !!r.vis; if(r.chk[k]===v) delete r.chk[k]; else r.chk[k] = v;
    var p = finish(r); saveState();
    if(!r.vis || was) return A.render();
    r.vis.by = QX.by();
    // ada masalah: tetap di layar ini dulu supaya buktinya difoto
    if(r.extra || p.bad.length){ K.fin = r.mat; saveState(); return A.render(); }
    done(r);
  }
  function done(r){
    var p = KQC.progress(r), prob = r.extra || p.bad.length; K.cur = ""; K.warn = ""; K.fin = "";
    QX.log(r, "Cek visual", (p.bad.length ? "Temuan: "+p.bad.map(function(x){ return x.n; }).join(", ") : "Semua OK")+(r.extra ? ". Tidak ada di surat jalan" : "")); saveState();
    A.toast(prob ? "warn" : "ok", '<b>'+esc(nm(r.mat))+'</b> selesai dicek: '+(prob ? (p.bad.length ? "ada temuan ("+esc(p.bad.map(function(x){ return x.n; }).join(", "))+")" : "tidak ada di surat jalan")+', masuk Perlu tindakan.' : "semua OK.")+' <button type="button" class="linkb" data-kopen="'+esc(r.mat)+'">Ubah</button>');
    A.render(); A.toTop(); if(K.viaCam && missing(K.dn).length) cam();
  }

  /* ---------- layar satu karton ---------- */
  function checkView(r){
    var p = KQC.progress(r), l = line(K.dn, r.mat), fin = K.fin===r.mat && !!r.vis, re = !!r.vis && !fin;
    var h = '<button type="button" class="back" data-kclose="1">&larr; '+(re ? 'Kembali' : fin ? 'Selesai' : 'Scan '+W()+' lain (cek ini nanti)')+'</button><div class="card vischk k2'+(r.extra ? ' bad' : '')+'">'+
      '<div class="kstat '+(r.extra ? 'no' : 'yes')+'"><b>'+(r.extra ? '&#10007; Tidak ada di surat jalan' : '&#10003; Ada di surat jalan')+'</b><span>'+esc(K.dn)+(l ? ' &middot; '+qTx(l) : '')+(r.noscan ? ' &middot; dicek tanpa scan' : '')+'</span></div>'+master(r)+
      '<div class="kc"><div class="qh"><b>Cek '+W()+'nya</b><span>'+p.n+' dari '+p.total+'</span></div>';
    var m = M(r.mat);
    KQC.visOf(r).forEach(function(q){
      var v = r.chk[q.k], hint = !m ? (q.k==="desain" ? "Product apa yang tercetak?" : q.k==="cetak" ? "Kode terbaca jelas" : q.hint) : q.k==="cetak" ? (m.jenis==="plastik" ? "Terbaca, angkanya "+m.ean : "Tertulis "+(m.box==="—" ? "" : m.box+" atau ")+m.code) : q.hint;
      h += '<div class="vrow '+(v || "none")+'"><div class="vq"><b>'+esc(q.n)+'</b><span>'+esc(hint)+'</span></div><div class="vbtn"><button type="button" class="vb ok'+(v==="ok" ? ' on' : '')+'" data-kans="'+q.k+'" data-val="ok">&#10003; OK</button><button type="button" class="vb bad'+(v==="bad" ? ' on' : '')+'" data-kans="'+q.k+'" data-val="bad">&#10007; Temuan</button></div></div>';
    });
    if(p.bad.length || r.extra) h += QX.box(r);
    if(re && r.lab) h += labGrid(r);
    h += fin ? QX.finBtn(r, 'data-kfin="1"') : re ? '<button type="button" class="primary wide" data-kclose="1">Selesai</button>'+(K.confirm==="del" ? '<div class="msg show warn">Hapus hasil cek ini?</div><div class="two"><button type="button" class="b-rej" data-kdel="'+esc(r.mat)+'">Ya, hapus</button><button type="button" data-kno="1">Batal</button></div>' : '<button type="button" class="plain" data-kask="del">Salah scan? Hapus dari daftar</button>') : '<div class="bar-row"><button type="button" data-kdel="'+esc(r.mat)+'">Salah scan, hapus</button></div>';
    return h+'</div></div>'+(K.warn===r.mat ? pop(r) : '');
  }
  function pop(r){
    var tw = M(r.mat) ? twin(r.mat) : null, a = arrRec(K.dn);
    return '<div class="pop" role="alertdialog" aria-labelledby="kp-t"><div class="pop-b"><div class="pop-i">!</div><h3 id="kp-t">'+(isP() ? "Plastik" : "Karton")+' ini tidak ada di surat jalan</h3>'+(M(r.mat) ? '<div class="pm">'+master(r)+'</div>' : '<div class="kp"><span>Barcode yang discan</span><b>'+esc(r.mat)+'</b><i>tidak dikenal di master</i></div>')+
      '<div class="kp"><span>Yang tertulis di surat jalan</span>'+a.lines.map(function(x){ return '<div class="'+(x.mat===tw ? 'tw' : '')+'">'+esc(nm(x.mat))+(x.mat===tw ? ' <em>mirip, mungkin tertukar</em>' : '')+'</div>'; }).join("")+'</div>'+
      '<button type="button" class="primary wide big" data-kwarnok="1">Lanjut cek barangnya</button><button type="button" class="wide" data-kdel="'+esc(r.mat)+'">Salah scan, hapus</button></div></div>';
  }

  /* ---------- 3 langkah ---------- */
  function head(){
    var a = arrRec(K.dn), s = stat(K.dn);
    E("#bar").innerHTML = '<button type="button" class="back" data-goto="home">&larr; Semua kedatangan</button><div class="arr-head"><div class="t">'+esc(K.dn)+'</div><div class="rr-meta">'+[isP() ? "Plastik" : "Karton", a.nopol, a.supplier, a.src ? "data dari "+a.src : ""].filter(Boolean).map(esc).join(" &middot; ")+'</div>'+QX.baBtn(K.dn, s.vis>0)+'</div>';
    var T = [["cek","1. Scan &amp; cek", s.vis+' / '+s.tot, s.tot ? s.vis/s.tot : 0, ""], ["lab","2. Hasil lab", s.samp ? s.lab+' / '+s.samp : '–', s.samp ? s.lab/s.samp : 0, ""], ["aksi","3. Perlu tindakan", s.open ? s.open+' '+W() : s.cases ? 'Selesai' : 'Tidak ada', 0, s.open ? " bad" : ""]];
    E("#tabs").innerHTML = T.map(function(t){ return '<button type="button" data-ktab="'+t[0]+'" class="stp'+(K.tab===t[0] ? ' on' : '')+t[4]+'"'+(K.tab===t[0] ? ' aria-current="step"' : '')+'><span>'+t[1]+'</span><b>'+t[2]+'</b><i><u style="width:'+Math.round(t[3]*100)+'%"></u></i></button>'; }).join("");
    var n = "", b = function(tx, bt, tb){ return tb===K.tab ? "" : '<div class="next"><div class="txt">'+tx+'</div><button type="button" class="primary" data-ktab="'+tb+'">'+bt+'</button></div>'; };
    if(s.done){ var rj = recs(K.dn).filter(function(r){ return r.disp==="reject"; }).length; n = '<div class="next done"><div class="txt"><b>Kedatangan ini selesai.</b> '+s.vis+' jenis '+W()+' dicek'+(s.lab ? ', '+s.lab+' dites lab' : '')+(rj ? ', '+rj+' Reject' : '')+'.</div></div>'; }
    else if(s.vis<s.tot) n = b((s.tot-s.vis)+" jenis "+W()+" belum dicek.", "Lanjut scan", "cek");
    else if(s.open) n = b("<b>"+s.open+" "+W()+"</b> perlu keputusan QC.", "Tangani", "aksi");
    else n = b("<b>"+(s.samp-s.lab)+" "+W()+"</b> menunggu hasil lab.", "Isi hasil", "lab");
    E("#next").innerHTML = n;
  }
  function sec(key, title, n, tone, body, def){
    var k = "K|"+K.dn+"|"+key, o = A.isOpen(k, def); return '<div class="card fold sec '+tone+(o ? ' open' : '')+'">'+A.foldHead(k, o, "sec-h", '<span>'+title+'</span><i>'+n+'</i>')+'<div class="fb">'+body+'</div></div>';
  }
  function row(mat, tags, sub, act, tap){
    var m = M(mat), inner = '<span class="rl-nm">'+esc(m ? m.name : "Tidak dikenal di master")+'</span><span class="rl-sub">'+esc(mat)+(m ? ' &middot; '+esc(mTx(m)) : '')+(sub ? '<br>'+sub : '')+'</span>'+(tags ? '<span class="rl-tag">'+tags+'</span>' : '');
    return '<div class="rl" data-krow="'+esc(mat)+'">'+(tap ? '<button type="button" class="rl-main" data-kopen="'+esc(mat)+'">'+inner+'<span class="rl-go">Lihat detail &rsaquo;</span></button>' : '<div class="rl-main">'+inner+'</div>')+(act ? '<div class="rl-act">'+act+'</div>' : '')+'</div>';
  }
  function list(rows){ return '<div class="mgrp">'+rows.join("")+'</div>'; }
  function qtyTx(r){ var l = line(r.dn, r.mat), w = whPos(r.dn, r.mat); return [l ? qTx(l)+" di surat jalan" : "", r.scans>1 ? r.scans+"x discan" : "", w ? "di "+w : ""].filter(Boolean).map(esc).join(" &middot; "); }
  function recRow(r){
    var act = "";
    if(!r.vis) act = '<button type="button" class="primary" data-kopen="'+esc(r.mat)+'">Lanjut cek</button>';
    else if(isOpen(r)) act = '<button type="button" class="badbtn" data-kcase="'+esc(r.mat)+'">Tangani</button>';
    else if(!r.lab && !r.disp) act = '<button type="button"'+(r.samp ? ' class="on-lab"' : '')+' data-klab="'+esc(r.mat)+'">'+(r.samp ? '&#10003; Masuk lab' : 'Kirim ke lab')+'</button>';
    return row(r.mat, tag(r)+xTag(r), qtyTx(r), act, !!r.vis);
  }
  function viewCek(){
    var rs = recs(K.dn), todo = rs.filter(function(r){ return !r.vis; }), done = rs.filter(function(r){ return r.vis; }), miss = missing(K.dn), a = arrRec(K.dn), h = "";
    h += '<div class="card"><h3>'+(miss.length ? 'Scan '+W()+' yang datang' : 'Semua jenis '+W()+' sudah discan')+'</h3>'+(miss.length ? '' : '<p class="sub">Mau pastikan tidak ada yang tercampur? Scan lagi dari ikat, roll, atau palet lain, langsung ketahuan cocok atau tidak.</p>')+
      '<button type="button" class="'+(miss.length ? 'primary ' : '')+'wide big" id="k-cam">Scan pakai kamera</button><div class="inrow"><input type="text" id="k-code" placeholder="atau ketik no material" autocomplete="off" autocapitalize="characters" inputmode="numeric"><button type="button" id="k-go">Lanjut</button></div>'+
      '<details class="mini"><summary>Coba tanpa barcode (simulasi)</summary><div class="two" style="margin-top:8px"><button type="button" id="k-sim1"'+(miss.length ? '' : ' disabled')+'>Scan yang benar</button><button type="button" id="k-sim2">Scan yang salah</button></div></details></div>';
    if(todo.length) h += sec("todo", "Belum selesai dicek", todo.length, "warn", list(todo.map(recRow)), true);
    if(miss.length) h += sec("miss", "Belum discan", miss.length, "dim", list(miss.map(function(x){ var w = whPos(K.dn, x.mat); return row(x.mat, "", qTx(x)+(w ? ' &middot; di '+esc(w) : ''), '<button type="button" data-kpick="'+esc(x.mat)+'">Cek tanpa scan</button>'); })), true);
    if(done.length) h += sec("done", "Sudah dicek", done.length, "ok", list(done.slice().reverse().map(recRow)), !miss.length);
    return h;
  }
  function labGrid(r){
    var L = lim(r.mat);
    return '<div class="lf ro">'+KQC.labOf(r).map(function(p){ var v = r.lab.vals[p.k], s = KQC.inRange(v, L[p.k]); return '<div class="'+(s===false ? 'out' : s ? 'in' : '')+'"><span>'+p.n+'</span><b>'+(v===undefined || v==="" ? 'kosong' : A.fmtN(v, 2))+'</b><small>'+(L[p.k] ? 'Batas '+A.rng(L[p.k]) : p.u)+'</small></div>'; }).join("")+'</div>';
  }
  function labForm(r){
    var L = lim(r.mat);
    return '<div class="lf">'+KQC.labOf(r).map(function(p){
      var k = r.id+"|"+p.k, v = K.draft[k]!==undefined ? K.draft[k] : (r.lab && r.lab.vals[p.k]!=="" && r.lab.vals[p.k]!==undefined ? String(r.lab.vals[p.k]).replace(".", ",") : ""), s = KQC.inRange(A.num(v), L[p.k]);
      return '<label class="'+(s===false ? 'out' : s ? 'in' : '')+'"><span>'+p.n+'</span><input inputmode="decimal" autocomplete="off" data-kl="'+p.k+'" data-m="'+esc(r.mat)+'" value="'+esc(v)+'" placeholder="'+p.u+'"><small>'+(L[p.k] ? 'Batas '+A.rng(L[p.k]) : 'Belum ada spek')+'</small></label>'; }).join("")+
      '</div><button type="button" class="primary wide" data-klabsave="'+esc(r.mat)+'">Simpan hasil lab</button>';
  }
  function viewLab(){
    var rs = recs(K.dn), wait = rs.filter(function(r){ return r.samp && !r.lab; }), done = rs.filter(function(r){ return r.lab; }), pick = rs.filter(function(r){ return r.vis && !r.samp && !r.lab && !r.disp && !isOpen(r); }), h = "";
    if(!wait.length && !done.length && !pick.length) return '<div class="card"><h3>Belum ada yang dikirim ke lab</h3><p class="sub">Scan dan cek dulu di langkah 1.</p><button type="button" class="primary wide" data-ktab="cek">Ke langkah 1</button></div>';
    if(wait.length){
      var op = wait.some(function(r){ return r.mat===K.labOpen; }) ? K.labOpen : wait[0].mat;
      h += sec("wait", "Menunggu hasil lab", wait.length, "warn", '<p class="sub">Batas ukuran otomatis dari master, toleransi '+(isP() ? '3 mm' : A.fmtN(WH.tol*100, 1)+'%')+'.</p>'+wait.map(function(r){ var o = r.mat===op; return '<div class="acc'+(o ? ' on' : '')+'"><button type="button" class="acc-h" data-klabopen="'+esc(r.mat)+'" aria-expanded="'+o+'"><span class="rl-nm">'+esc(nm(r.mat))+'</span>'+(r.samp.re ? '<span class="rl-tag"><span class="tag info">Cek ulang</span></span>' : '')+'<span class="rl-sub">'+esc(r.mat)+' &middot; menunggu '+A.age(r.samp.ts)+'</span>'+(o ? '' : '<span class="rl-go">Isi hasil &rsaquo;</span>')+'</button>'+(o ? labForm(r)+(r.samp.re ? '' : '<button type="button" class="plain" data-klab="'+esc(r.mat)+'">Batal kirim ke lab</button>') : '')+'</div>'; }).join(""), true);
    }
    if(pick.length) h += sec("pick", "Pilih yang masuk lab", pick.length, "dim", list(pick.map(recRow)), !wait.length && !done.length);
    if(done.length) h += sec("res", "Sudah ada hasil", done.length, "ok", done.map(function(r){ var e = K.labEdit===r.mat; return '<div class="acc"><span class="rl-nm">'+esc(nm(r.mat))+'</span><span class="rl-tag">'+tag(r)+'</span>'+(e ? labForm(r) : labGrid(r)+(r.disp==="reject" || r.disp==="release" ? '' : '<button type="button" class="plain" data-klabedit="'+esc(r.mat)+'">Perbaiki angka lab</button>'))+'</div>'; }).join(""), !wait.length);
    return h;
  }
  // kesimpulan dari kombinasi barcode, surat jalan, dan desain, supaya petugas tidak perlu menebak
  function conclude(r){
    var b = r.chk||{}, m = M(r.mat);
    if(!m) return "Barcode tidak dikenal di master.";
    if(r.extra && (b.desain==="bad" || b.cetak==="bad")) return "Barcode menunjuk ke "+m.name+", tapi cetakannya bukan itu. Kemungkinan barcode salah cetak di supplier.";
    if(r.extra) return "Barcode dan cetakannya sama-sama "+m.name+", tapi product ini tidak ada di surat jalan. Kemungkinan supplier salah kirim barang.";
    if(b.desain==="bad" || b.cetak==="bad") return "Barcode cocok dengan surat jalan, tapi cetakannya bukan "+m.name+". Jangan sampai terpakai untuk product yang salah.";
    return "";
  }
  function findings(r){
    var o = [], L = lim(r.mat); if(r.extra) o.push("Tidak ada di surat jalan"); KQC.progress(r).bad.forEach(function(p){ o.push("Temuan: "+p.n); });
    if(r.lab) KQC.labOut(r, spec(r.mat), WH.tol).forEach(function(p){ o.push(p.n+" "+A.fmtN(r.lab.vals[p.k], 2)+" "+p.u+", batas "+A.rng(L[p.k])); }); return o;
  }
  function viewAksi(){
    var cs = recs(K.dn).filter(isCase), op = cs.filter(isOpen), cl = cs.filter(function(r){ return !isOpen(r); }), h = "";
    if(!cs.length) return '<div class="card"><h3>Tidak ada yang perlu ditangani</h3><p class="sub">Barang yang ada temuan, tidak ada di surat jalan, atau hasil labnya di luar batas akan muncul di sini.</p></div>';
    var cu = op.some(function(r){ return r.mat===K.open; }) ? K.open : (op[0] ? op[0].mat : "");
    op.forEach(function(r){
      var o = r.mat===cu, w = whPos(r.dn, r.mat), l = line(r.dn, r.mat), c = conclude(r);
      h += '<div class="card kcase'+(o ? ' on' : '')+'"><button type="button" class="acc-h" data-kcase="'+esc(r.mat)+'" aria-expanded="'+o+'"><span class="rl-nm">'+esc(nm(r.mat))+'</span><span class="rl-sub">'+esc(r.mat)+(l ? ' &middot; '+qTx(l) : '')+'</span><span class="rl-tag">'+(r.disp==="hold" ? tag(r) : '')+findings(r).map(function(x){ return '<span class="tag crit">'+esc(x)+'</span>'; }).join("")+'</span>'+(o ? '' : '<span class="rl-go">Tangani &rsaquo;</span>')+'</button>';
      if(o){
        if(c) h += '<div class="msg show warn" style="margin:0">'+esc(c)+'</div>';
        if(!isP()) h += '<div><div class="kv"><span>Posisi di gudang</span><b>'+esc(w || "belum ada data dari gudang")+'</b></div></div>';
        if(r.samp && !r.lab) h += '<div class="msg show info" style="margin:0">Menunggu hasil lab. <button type="button" class="linkb" data-ktab="lab">Isi hasil</button></div>';
        h += QX.box(r)+'<label class="fld">Catatan keputusan (opsional)<input type="text" data-knote="'+esc(r.mat)+'" value="'+esc(K.note[r.id]!==undefined ? K.note[r.id] : r.dispNote||"")+'" placeholder="mis. minta supplier ganti"></label>'+
          '<div class="k4"><button type="button" data-kdisp="lab"'+(r.samp && !r.lab ? ' disabled' : '')+'>'+(r.lab ? 'Cek lab ulang' : 'Cek lab')+'</button><button type="button" class="badbtn" data-kdisp="hold">Hold</button><button type="button" class="b-rej" data-kdisp="reject">Reject</button><button type="button" class="okbtn" data-kdisp="release">OK</button></div>';
      }
      h += '</div>';
    });
    if(cl.length) h += sec("cl", "Sudah diputuskan", cl.length, "ok", list(cl.map(function(r){ return row(r.mat, tag(r)+xTag(r), esc(findings(r).join(", ")+(r.dispNote ? ". "+r.dispNote : "")), "", true); })), !op.length);
    return h;
  }
  function render(){
    if(!arrRec(K.dn)) return false;
    var c = K.tab==="cek" || K.cur ? cur() : null;
    document.body.className = c ? "v-arr v-focus" : "v-arr";
    if(c){ E("#bar").innerHTML = E("#next").innerHTML = E("#tabs").innerHTML = ""; E("#body").innerHTML = A.toastHtml()+checkView(c); return true; }
    head(); E("#body").innerHTML = A.toastHtml()+(K.tab==="lab" ? viewLab() : K.tab==="aksi" ? viewAksi() : viewCek()); return true;
  }
  function openDn(dn){ var s; K.dn = dn; K.cur = ""; K.warn = ""; K.open = ""; K.confirm = ""; K.viaCam = false; s = stat(dn); K.tab = s.vis<s.tot ? "cek" : s.open ? "aksi" : s.lab<s.samp ? "lab" : "cek"; A.go("kar"); }

  /* ---------- kedatangan baru & beranda ---------- */
  function found(d){
    return '<div class="card"><div class="tyl"><span class="tag info">'+(d.jenis==="plastik" ? "Plastik" : "Karton")+'</span></div><h3>Surat jalan ditemukan</h3><div><div class="kv"><span>No polisi</span><b>'+esc(d.nopol||"–")+'</b></div><div class="kv"><span>Supplier</span><b>'+esc(d.supplier||"–")+'</b></div><div class="kv"><span>Sumber data</span><b>'+esc(d.src)+'</b></div></div><button type="button" class="primary wide big" id="k-start">Mulai scan</button></div>'+
      '<div class="card"><h3>'+d.lines.length+' jenis '+(d.jenis==='plastik' ? 'plastik' : 'karton')+' di surat jalan</h3>'+list(d.lines.map(function(x){ return row(x.mat, "", qTx(x)); }))+'</div>';
  }
  function form(jenis){
    var P = jenis==="plastik"; if(K.form && K.form.jenis!==jenis) K.form = null;
    var f = K.form = K.form || { jenis:jenis, lines:[], nopol:"", sup:"", mat:"", qty:"" }, ai = K.dnai, cats = {}; (P ? KQC.PLASTIK : KQC.MASTER).forEach(function(m){ var b = M(m[0]); (cats[b.cat] = cats[b.cat] || []).push(b); });
    return '<div class="card"><h3>Isi surat jalan '+(P ? "plastik" : "karton")+'</h3>'+(P ? '' : '<button type="button" class="wide" data-kdnfoto="1"'+(ai && ai.busy ? ' disabled' : '')+'>'+(ai && ai.busy ? 'Membaca foto...' : 'Foto surat jalan, isi otomatis')+'</button>')+(ai && ai.msg ? '<div class="msg show '+ai.cls+'" style="margin:0">'+ai.msg+'</div>' : '')+
      (f.lines.length ? list(f.lines.map(function(x, i){ return row(x.mat, "", qTx(x), '<button type="button" data-kfdel="'+i+'">Hapus</button>'); })) : '<p class="sub">Atau tambah satu per satu:</p>')+
      '<label class="fld">'+(P ? "Plastik" : "Karton")+'<select id="kf-mat"><option value="">Pilih...</option>'+Object.keys(cats).map(function(c){ return '<optgroup label="'+esc(c)+'">'+cats[c].map(function(m){ return '<option value="'+m.code+'"'+(f.mat===m.code ? ' selected' : '')+'>'+m.code+' &middot; '+esc(m.name)+'</option>'; }).join("")+'</optgroup>'; }).join("")+'</select></label>'+
      '<div class="inrow"><input type="text" id="kf-qty" inputmode="numeric" placeholder="'+(P ? "Jumlah roll" : "Jumlah pcs")+'" value="'+esc(f.qty)+'"><button type="button" id="kf-add">Tambah</button></div>'+
      '<div class="two"><label class="fld">No polisi<input type="text" id="kf-nopol" value="'+esc(f.nopol)+'" autocapitalize="characters"></label><label class="fld">Supplier<input type="text" id="kf-sup" value="'+esc(f.sup)+'"></label></div>'+
      '<button type="button" class="primary wide big" id="kf-save"'+(f.lines.length ? '' : ' disabled')+'>Simpan dan mulai scan</button></div>';
  }
  function keepForm(){ var f = K.form; if(!f || !E("#kf-mat")) return; f.mat = E("#kf-mat").value; f.qty = E("#kf-qty").value; f.nopol = E("#kf-nopol").value; f.sup = E("#kf-sup").value; }
  // layanan yang sama dengan "Isi dari foto DN" di aplikasi gudang karton
  function readDn(file){
    keepForm(); K.dnai = { busy:true }; A.render();
    function fail(t){ K.dnai = { cls:"warn", msg:t }; A.render(); }
    var fr = new FileReader(); fr.onerror = function(){ fail("Foto tidak bisa dibuka."); };
    fr.onload = function(){ var im = new Image(); im.onerror = fr.onerror; im.onload = function(){
      var W = im.width, H = im.height, k = Math.min(1, 2000/W), n = 4, st = H/n, strips = [];
      function cut(y, h, s, q){ var c = document.createElement("canvas"); c.width = Math.round(W*s); c.height = Math.round(h*s); c.getContext("2d").drawImage(im, 0, y, W, h, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", q); }
      for(var i=0;i<n;i++){ var y0 = Math.max(0, i*st-st*0.12), y1 = Math.min(H, (i+1)*st+st*0.12); strips.push(cut(y0, y1-y0, k, 0.85)); }
      fetch("/api/karton-dn", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify({ image:cut(0, H, Math.min(1, 1024/Math.max(W, H)), 0.8), strips:strips, today:new Date().toISOString().slice(0, 10) }) })
        .then(function(r){ return r.json().then(function(j){ return { ok:r.ok, j:j }; }); })
        .then(function(x){ if(!x.ok) return fail(esc(x.j.error||"Foto gagal dibaca.")); var bad = 0, f = K.form;
          (x.j.baris||[]).forEach(function(b){ var c = String(b.no_material||""), q = Math.round(b.qty||0); if(!M(c) || !(q>0)){ bad++; return; } f.lines.push({ mat:c, qty:q }); }); if(x.j.supplier && !f.sup) f.sup = x.j.supplier;
          K.dnai = { cls:bad ? "warn" : "ok", msg:f.lines.length+" jenis karton terbaca. Cocokkan dulu dengan kertasnya."+(bad ? " <b>"+bad+" baris tidak terbaca atau tidak ada di master</b>, tambahkan manual." : "") }; A.render(); })
        .catch(function(){ fail("Pembaca foto hanya jalan di versi Netlify. Tambahkan manual di bawah."); });
    }; im.src = fr.result; }; fr.readAsDataURL(file);
  }
  function cards(){
    return all("qckA").map(function(a){
      var s = stat(a.dn), n = recs(a.dn).length, g = s.open ? ['crit', s.open+' perlu tindakan'] : s.vis<s.tot ? ['info', n ? 'Sedang dicek' : 'Belum mulai'] : s.lab<s.samp ? ['warn', 'Menunggu '+(s.samp-s.lab)+' hasil lab'] : ['ok', 'Selesai'];
      var P = a.jenis==="plastik"; return { type:P ? "plastik" : "karton", dn:a.dn, rec:a, st:{ crit:"aksi", info:"cek", warn:"lab", ok:"done" }[g[0]], label:g[1], seq:a.seq, done:s.done, html:A.card('data-kdn="'+esc(a.dn)+'"', P ? "Plastik" : "Karton", a.dn, g, [a.nopol, a.supplier].filter(Boolean).join(" · "), s.tot ? s.vis/s.tot : 0, s.vis+' dari '+s.tot+' jenis dicek'+(s.samp ? ' &middot; lab '+s.lab+' dari '+s.samp : '')) };
    });
  }
  function waitHtml(){
    var w = waiting(); if(!w.length) return "";
    return '<div class="card"><h3>Karton baru dari gudang, belum dicek</h3><p class="sub">Surat jalannya sudah diinput admin gudang, tidak perlu diketik lagi.</p>'+w.map(function(k){ var L = whLines(WH.dn[k]); return '<button type="button" class="arr-card" data-kwh="'+esc(k)+'" style="margin:0"><div class="ttl"><span>'+esc(k)+'</span><i>Mulai cek &rsaquo;</i></div><div class="meta" style="margin:3px 0 0">'+L.length+' jenis karton &middot; '+fmt(L.reduce(function(s, x){ return s+x.qty; }, 0))+' pcs</div></button>'; }).join("")+'</div>';
  }
  function setList(key, title, note, list){
    var o1 = A.isOpen(key, false);
    return '<div class="card fold sec dim'+(o1 ? ' open' : '')+'">'+A.foldHead(key, o1, "sec-h", '<span>'+title+'</span><i>'+list.length+'</i>')+'<div class="fb"><p class="sub">'+note+'</p>'+list.map(function(x){
      var c = x[0], m = M(c), o = K.spOpen===c, s = spec(c), rf = o ? foto(refId(c)) || KQC.REF[c] || "" : "";
      return '<div class="acc'+(o ? ' on' : '')+'"><button type="button" class="acc-h" data-kspo="'+c+'" aria-expanded="'+o+'"><span class="rl-nm">'+esc(m.name)+'</span><span class="rl-sub">'+c+' &middot; '+esc(m.jenis==="plastik" ? m.lebar+" × "+m.pot+" mm, "+m.mic+" mikron" : m.box+" · "+m.p+" × "+m.l+" × "+m.t+" mm")+'</span></button>'+(!o ? '' :
        (rf ? '<figure class="one"><img src="'+rf+'" alt="Desain acuan"></figure>' : '')+(FERR[refId(c)] ? '<div class="msg show warn">Gambar belum tersimpan ke database, hanya tampil di HP ini.</div>' : '')+'<button type="button" class="wide" data-kreffile="'+c+'">'+(rf ? 'Ganti gambar desain' : 'Isi gambar desain')+'</button>'+
        KQC.labOf(m && { mat:c }).filter(function(p){ return !p.dim; }).map(function(p){ var v = (s && s[p.k]) || ["", ""]; return '<div class="sp3"><b>'+p.n+'<small>'+p.u+'</small></b>'+[0, 1].map(function(i){ return '<label>'+(i ? 'Maks' : 'Min')+'<input inputmode="decimal" data-ks="'+p.k+'|'+i+'" value="'+(v[i]==null ? "" : String(v[i]).replace(".", ","))+'"></label>'; }).join("")+'</div>'; }).join("")+'<button type="button" class="primary wide" data-kspsave="'+c+'">Simpan spek</button>')+'</div>'; }).join("")+'</div></div>';
  }
  function settings(){
    var n = "Isi gambar desain sekali per barang, nanti muncul sebagai pembanding saat scan. Angka batasnya masih contoh.";
    return setList("set-kar", "Karton: desain acuan &amp; spek lab", n, KQC.MASTER)+setList("set-pls", "Plastik: desain acuan &amp; spek lab", n+" No material dan ukuran plastik juga masih contoh.", KQC.PLASTIK);
  }

  /* ---------- aksi ---------- */
  function pickFile(cb, useCam){ var i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; if(useCam) i.setAttribute("capture", "environment"); i.id = "k-file"; i.hidden = true; var old = E("#k-file"); if(old) old.remove(); document.body.appendChild(i); i.addEventListener("change", function(){ var f = i.files && i.files[0]; i.remove(); if(f) cb(f); }); i.click(); }
  function saveLab(mat){
    var r = rec(K.dn, mat), v = {}, any = false; if(!r) return;
    var LB = KQC.labOf(r); LB.forEach(function(p){ var e = E('[data-kl="'+p.k+'"][data-m="'+mat+'"]'), n = e ? A.num(e.value) : null; v[p.k] = n===null || isNaN(n) ? "" : n; if(v[p.k]!=="") any = true; });
    if(!any){ A.toast("crit", "Isi minimal satu angka hasil lab."); return A.render(); }
    r.lab = { ts:Date.now(), vals:v }; r.labOut = KQC.labOut(r, spec(mat), WH.tol).map(function(p){ return p.n; }); r.lab.by = QX.by(); r.ts = Date.now(); LB.forEach(function(p){ delete K.draft[r.id+"|"+p.k]; }); K.labEdit = ""; QX.log(r, "Hasil lab", r.labOut.length ? "Di luar batas: "+r.labOut.join(", ") : "Dalam batas"); saveState();
    A.toast(r.labOut.length ? "warn" : "ok", 'Hasil lab <b>'+esc(nm(mat))+'</b> tersimpan: '+(r.labOut.length ? '<b>di luar batas ('+esc(r.labOut.join(", "))+')</b>.' : 'dalam batas.')+(isOpen(r) ? ' Sekarang pilih OK, Hold, atau Reject.' : ''));
    if(isOpen(r)){ K.tab = "aksi"; K.open = mat; } A.render(); A.toTop();
  }
  function disp(kind){
    var op = recs(K.dn).filter(isOpen), r = op.filter(function(x){ return x.mat===K.open; })[0] || op[0]; if(!r) return;
    var e = E("[data-knote]"); r.dispNote = e ? e.value.trim() : r.dispNote; delete K.note[r.id]; r.ts = Date.now();
    if(kind==="lab"){ if(r.lab){ r.labHist = (r.labHist||[]).concat([r.lab]); r.lab = null; r.labOut = []; } r.samp = { ts:Date.now(), re:true }; QX.log(r, "Cek lab ulang", r.dispNote); saveState(); K.tab = "lab"; K.labOpen = r.mat; A.toast("ok", "Masuk daftar lab. Isi hasilnya di sini kalau sudah keluar."); A.render(); return A.toTop(); }
    r.disp = kind; r.dispTs = Date.now(); r.dispBy = QX.by(); QX.log(r, "Keputusan "+({ hold:"Hold", reject:"Reject", release:"OK" })[kind], r.dispNote); if(kind!=="hold" && r.samp && !r.lab) r.samp = null; saveState();
    A.toast("ok", '<b>'+esc(nm(r.mat))+'</b> diputuskan <b>'+({ hold:"Hold", reject:"Reject", release:"OK" })[kind]+'</b>.'+(kind==="release" ? '' : isP() ? '' : ' Gudang karton mendapat peringatannya.')); K.open = ""; A.render(); A.toTop();
  }
  function click(t){
    var g = function(a){ return t.getAttribute(a); }, v, r;
    if((v = g("data-ktab"))){ K.tab = v; K.cur = ""; K.confirm = ""; K.labEdit = ""; A.render(); A.toTop(); return true; }
    if((v = g("data-kdn"))){ openDn(v); return true; }
    if((v = g("data-kwh"))){ mkArr(lookup(v)); openDn(v); return true; }
    if((v = g("data-kans"))){ answer(v, g("data-val")); return true; }
    if((v = g("data-kopen"))){ K.cur = v; K.fin = ""; K.confirm = ""; A.render(); A.toTop(); return true; }
    if(g("data-kfin")){ if((r = cur())) done(r); return true; }
    if(g("data-kclose")){ if(K.fin && (r = cur())){ done(r); return true; } K.cur = ""; K.warn = ""; K.confirm = ""; A.render(); A.toTop(); return true; }
    if(g("data-kwarnok")){ K.warn = ""; A.render(); return true; }
    if(g("data-kask")){ K.confirm = g("data-kask"); A.render(); return true; }
    if(g("data-kno")){ K.confirm = ""; A.render(); return true; }
    if((v = g("data-kdel"))){ r = rec(K.dn, v); QX.drop(r); TASKS = TASKS.filter(function(x){ return x!==r; }); saveState(); K.cur = ""; K.warn = ""; K.confirm = ""; A.toast("info", esc(v)+" dihapus dari daftar cek."); A.render(); A.toTop(); return true; }
    if((v = g("data-kpick"))){ K.viaCam = false; scan(v, { noscan:true }); return true; }
    if((v = g("data-kcase"))){ K.open = v; K.cur = ""; K.tab = "aksi"; A.render(); return true; }
    if((v = g("data-klab"))){ r = rec(K.dn, v); if(r && !r.lab){ r.samp = r.samp ? null : { ts:Date.now() }; r.ts = Date.now(); saveState(); A.render(); } return true; }
    if((v = g("data-klabopen"))){ K.labOpen = v; A.render(); return true; }
    if((v = g("data-klabedit"))){ K.labEdit = v; A.render(); return true; }
    if((v = g("data-klabsave"))){ saveLab(v); return true; }
    if((v = g("data-kdisp"))){ disp(v); return true; }
    if((v = g("data-kreffile"))){ pickFile(function(f){ shrink(f, function(u){ if(u) fotoSet(refId(v), u); A.render(); }, 1600); }); return true; }
    if((v = g("data-kspo"))){ K.spOpen = K.spOpen===v ? "" : v; A.render(); return true; }
    if((v = g("data-kspsave"))){ var s = {}; KQC.labOf({ mat:v }).forEach(function(p){ if(p.dim) return; var a = [0, 1].map(function(i){ var n = A.num(E('[data-ks="'+p.k+'|'+i+'"]').value); return n===null || isNaN(n) ? null : n; }); s[p.k] = a[0]===null && a[1]===null ? null : a; }); setSpec(v, s); saveState(); K.spOpen = ""; A.toast("ok", "Spek "+v+" tersimpan."); A.render(); return true; }
    if(g("data-kdnfoto")){ pickFile(readDn, true); return true; }
    if((v = g("data-kfdel"))!==null){ keepForm(); K.form.lines.splice(+v, 1); A.render(); return true; }
    switch(t.id){
      case "k-cam": cam(); return true;
      case "k-go": K.viaCam = false; scan(E("#k-code").value); return true;
      case "k-sim1": K.viaCam = false; var ms = missing(K.dn); if(ms.length) scan(ms[0].mat); return true;
      case "k-sim2": K.viaCam = false; var a = arrRec(K.dn), pool = (isP() ? ["31000104"] : ["21015198","20986756"]).concat((isP() ? KQC.PLASTIK : KQC.MASTER).map(function(m){ return m[0]; })).filter(function(c){ return !a.lines.some(function(x){ return x.mat===c; }) && !rec(K.dn, c); }); if(pool.length) scan(pool[0]); return true;
      case "k-start": var d = A.found(); mkArr(d); openDn(d.no); return true;
      case "kf-add": keepForm(); var f = K.form, q = parseInt(String(f.qty).replace(/\D/g, ""), 10); if(!f.mat || !(q>0)) A.toast("crit", "Pilih barangnya dan isi jumlahnya."); else { f.lines.push({ mat:f.mat, qty:q }); f.mat = ""; f.qty = ""; } A.render(); return true;
      case "kf-save": keepForm(); var n = A.newNo(); mkArr({ no:n, jenis:K.form.jenis, nopol:K.form.nopol.trim().toUpperCase(), supplier:K.form.sup.trim(), lines:K.form.lines, src:"input manual" }); K.form = null; K.dnai = null; openDn(n); return true;
    }
    return false;
  }
  function input(t){
    var k = t.getAttribute("data-kl"), r;
    if(k){ r = rec(K.dn, t.getAttribute("data-m")); if(r){ K.draft[r.id+"|"+k] = t.value; var s = KQC.inRange(A.num(t.value), lim(r.mat)[k]); t.parentNode.className = s===false ? "out" : s ? "in" : ""; } return true; }
    k = t.getAttribute("data-knote"); if(k){ r = rec(K.dn, k); if(r) K.note[r.id] = t.value; return true; }
    return false;
  }
  function enter(t){ if(t.id==="k-code"){ K.viaCam = false; scan(t.value); return true; } if(t.id==="kf-qty"){ E("#kf-add").click(); return true; } return false; }
  return { init:api, sync:sync, render:render, click:click, input:input, enter:enter, cards:cards, waitHtml:waitHtml, lookup:lookup, has:function(n){ return !!arrRec(n); }, open:openDn, found:found, form:form, settings:settings, resetForm:function(){ K.form = null; K.dnai = null; }, resetSpec:demoSpec, state:K, foto:foto, fotoSet:fotoSet, fotoDel:fotoDel, fotoErr:function(id){ return !!FERR[id]; }, shrink:shrink, pickFile:pickFile, findings:findings, isCase:isCase, isOpen:isOpen, arrRec:arrRec, line:line, qTx:qTx, nm:nm, labGrid:labGrid, lim:lim };
})();
