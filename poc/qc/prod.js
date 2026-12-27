/* Cek produk di mesin + spesifikasi produk per SKU FG. Dipakai qc/index.html.
   Daftar mesin dan produk yang jalan MENGIKUTI produksi.html (jadwal PPIC), tidak disimpan sendiri di sini.
   Catatan: qckP = satu scan kemasan di mesin (otomatis, tanpa form), qckX = spesifikasi satu SKU (versi & persetujuan). */
window.QP = (function(){
  "use strict";
  var A = null, P = { mc:"", res:"", q:"", fam:"", sq:"", sf:"", sku:"", ver:"", ed:null, err:{}, del:false }, C = { inst:null, on:false, lc:"", lt:0, mount:"" }, AP = "", J = { rows:null, mc:null, k:{}, tgl:"", out:[], stok:{}, busy:false }, RX = {};
  function E(s){ return document.querySelector(s); }
  function all(k){ return TASKS.filter(function(t){ return t.kind===k; }); }
  function byId(id){ return TASKS.filter(function(t){ return t.id===id; })[0] || null; }
  function jam(ts){ var d = new Date(ts), p = function(n){ return (n<10 ? "0" : "")+n; }; return p(d.getHours())+"."+p(d.getMinutes()); }
  function tg(ts){ return ts ? new Date(ts).toLocaleDateString("id-ID", { day:"numeric", month:"short", year:"numeric" }) : "–"; }
  function lalu(ts){ var m = Math.floor((Date.now()-ts)/6e4); return m<1 ? "baru saja" : m<60 ? m+" menit lalu" : m<1440 ? Math.floor(m/60)+" jam lalu" : Math.floor(m/1440)+" hari lalu"; }

  /* ---------- mesin & produk yang jalan: sama dengan produksi.html ---------- */
  // sebelum jadwal PPIC diunggah, produksi.html memakai mesin contoh ini
  var FAM = [["Facial","F",21,50,"Facial"],["UTT","UTT",1,12,"Toilet"],["SRT","SRT",1,10,"Toilet"],["Napkin","NAP",1,8,"Napkin"]];
  var ASLI = Object.keys(KQC.SKUN);
  function st(rm){ var t = String(rm||"").trim(); return /^off\b/i.test(t) ? "off" : /setelah/i.test(t) ? "next" : /shift\s*\d/i.test(t) && /mulai|produksi/i.test(t) ? "start" : "jalan"; }
  function pakai(d){ var j = d.jadwal; J.rows = j && j.rows && j.rows.length ? j.rows : null; J.tgl = (j && j.tgl) || ""; J.k = d.skuKarton || {}; J.mc = d.mc || null; J.out = d.produksiOut || []; J.stok = d.stokMesin || {}; }
  function load(){
    if(STORE.mode!=="fb"){ try{ pakai(JSON.parse(localStorage.getItem("produksi-share")||"{}")); }catch(e){} return; }
    if(J.busy) return; J.busy = true;
    STORE.db.collection("meta").doc("sistem").get().then(function(s){ J.busy = false; pakai((s.exists && s.data()) || {}); A.soft(); }).catch(function(){ J.busy = false; });
  }
  function jalanTanpaJadwal(id, kat, n){
    var l = null; J.out.forEach(function(r){ if(r.pid===id && r.k==="out" && (!l || (r.ts||0)>=(l.ts||0))) l = r; }); var k = l && l.matId; if(!k){ var o = J.stok[id] || {}; k = Object.keys(o).sort(function(a, b){ return o[b]-o[a]; })[0]; }
    var s = k && KQC.skuOf(String(k).replace(/^c/, ""))[0]; if(s) return s;
    var L = ASLI.filter(function(x){ var b = KQC.BY[KQC.SKU[x]]; return b && b.cat===kat && KQC.skuOf(b.code)[0]===x; }), X = L.filter(function(x){ return EX[x]; }); if(n%2===0 && X.length) return X[(n/2)%X.length]; return L[(n*7)%L.length] || "";
  }
  function machines(){
    var L = [], o = {}, src;
    if(J.rows){
      src = "jadwal PPIC"+(J.tgl ? " "+J.tgl : ""); J.rows.forEach(function(r){ (o[r.mc] = o[r.mc] || []).push({ sku:String(r.sku), desc:r.desc||"", s:st(r.remark), rm:String(r.remark||"").trim(), jr:r.jr }); });
      Object.keys(o).forEach(function(id){ var R = o[id], f = function(s){ return R.filter(function(r){ return r.s===s; })[0]; }, c = f("jalan") || f("start") || f("off") || R[0], nx = R.filter(function(r){ return r!==c && (r.s==="next" || r.s==="start"); })[0], fm = (String(c.jr||"").trim().split(/\s+/)[0] || "Mesin"); fm = fm.charAt(0).toUpperCase()+fm.slice(1).toLowerCase(); L.push({ id:id, label:id, fam:fm, sku:c.sku, desc:c.desc, off:c.s==="off", next:nx||null, src:src }); });
    } else if(J.mc && J.mc.length) J.mc.forEach(function(m, i){ L.push({ id:m.id, label:m.name, fam:m.fam, sku:m.sku || jalanTanpaJadwal(m.id, (FAM.filter(function(f){ return f[0]===m.fam; })[0]||FAM[0])[4], i), desc:"", off:false, next:null, src:"contoh dari aplikasi Produksi" }); });
    else FAM.forEach(function(f){ for(var n=f[2];n<=f[3];n++) L.push({ id:f[1]+n, label:f[0]+" "+n, fam:f[0], sku:jalanTanpaJadwal(f[1]+n, f[4], n), desc:"", off:false, next:null, src:"contoh" }); });
    L.forEach(function(m){ m.name = nama(m.sku, m.desc); }); return L;
  }
  function mc(id){ return machines().filter(function(m){ return m.id===id; })[0] || null; }
  function nama(sku, d){ var x = xrec(sku); return KQC.SKUN[sku] || (x && x.dr && x.dr.d.nama) || (EX[sku] && EX[sku].nama) || d || (J.k[sku] && J.k[sku].d) || (J.rows||[]).filter(function(r){ return String(r.sku)===String(sku) && r.desc; }).map(function(r){ return r.desc; })[0] || "SKU "+sku; }
  function plas(sku){ var r = KQC.PLASTIK.filter(function(x){ return x[6]===String(sku); })[0]; return r ? KQC.BY[r[0]] : null; }
  function kart(sku){ var k = KQC.SKU[sku] || (J.k[sku] && String(J.k[sku].k||"")); return (k && KQC.BY[k]) || null; }
  function skus(){ var o = {}; Object.keys(KQC.SKUN).forEach(function(k){ o[k] = 1; }); (J.rows||[]).forEach(function(r){ o[String(r.sku)] = 1; }); Object.keys(J.k).forEach(function(k){ o[k] = 1; }); all("qckX").forEach(function(t){ o[t.sku] = 1; }); Object.keys(EX).forEach(function(k){ o[k] = 1; }); return Object.keys(o).sort(function(a, b){ return nama(a).localeCompare(nama(b)); }); }

  /* ---------- produk yang sudah disetujui dikenali di semua menu: Produksi, Incoming karton, Incoming plastik ---------- */
  function sambung(){
    var L = all("qckX").filter(function(r){ return r.act; }), key = L.map(function(r){ return r.id+r.act.v+r.act.ts; }).join("|"); if(key===AP) return; AP = key;
    L.forEach(function(r){
      var d = r.act.d, s = r.sku, n = function(v){ return +String(v||"").replace(",", ".")||0; }; if(d.nama) KQC.SKUN[s] = d.nama; else if(!KQC.SKUN[s]) KQC.SKUN[s] = "SKU "+s;
      if(d.ktn){ if(!KQC.BY[d.ktn] && n(d.kp) && n(d.kl) && n(d.kt)){ KQC.MASTER.push([d.ktn, d.box||"—", n(d.kp), n(d.kl), n(d.kt), "—", 1, nama(s), d.kat||"Facial", 1]); KQC.BY[d.ktn] = { code:d.ktn, box:d.box||"—", p:n(d.kp), l:n(d.kl), t:n(d.kt), flute:"—", name:nama(s), cat:d.kat||"Facial", jenis:"karton" }; } if(KQC.BY[d.ktn]) KQC.SKU[s] = d.ktn; }
      if(d.plt){ var row = KQC.PLASTIK.filter(function(x){ return x[0]===d.plt; })[0]; if(!row){ if(!KQC.BY[d.plt]){ row = [d.plt, "Plastik "+nama(s), d.kat||"Facial", n(d.plw), n(d.plc), n(d.plm), s, d.ean||"", "–"]; KQC.PLASTIK.push(row); KQC.BY[d.plt] = { code:row[0], name:row[1], cat:row[2], lebar:row[3], pot:row[4], mic:row[5], skuP:s, ean:row[7], bahan:"–", jenis:"plastik" }; } } else { row[6] = s; row[7] = d.ean||row[7]; KQC.BY[d.plt].skuP = s; KQC.BY[d.plt].ean = row[7]; } }
    });
  }

  /* ---------- barcode produk per SKU ---------- */
  function cek13(b){ var t = 0; for(var i=0;i<12;i++) t += +b[i]*(i%2 ? 3 : 1); return b+((10-t%10)%10); }
  // barcode asli diisi di spesifikasi; selama belum ada, dipakai barcode CONTOH supaya alurnya bisa dicoba
  function eanOf(sku){ var r = xrec(sku), e = r && r.act && r.act.d.ean; if(e) return { c:e, ex:false }; var p = plas(sku); return { c:p ? p.ean : /^\d{8}$/.test(sku) ? cek13("8990"+sku) : "", ex:true }; }
  function resolve(raw, sku){
    var s = String(raw||"").replace(/[\s\u001d-]+/g, "").toUpperCase(), m, x; if(!s) return null;
    x = eanOf(sku).c===s ? sku : skus().filter(function(k){ return eanOf(k).c===s; })[0]; if(x) return { t:"plastik", mat:(plas(x)||{}).code||"", sku:x, code:s, ok:x===sku };
    x = KQC.PLASTIK.filter(function(r){ return r[0]===s; })[0]; if(x) return { t:"plastik", mat:x[0], sku:x[6], code:s, ok:!!x[6] && x[6]===sku };
    if(s===sku || skus().indexOf(s)>=0){ var k1 = kart(s), k2 = kart(sku); return { t:"karton", mat:k1 ? k1.code : "", sku:s, code:s, ok:s===sku || !!(k1 && k2 && k1.code===k2.code) }; }
    var p = KQC.parse(s, "karton"); if(p.type==="mat" && (m = KQC.BY[p.mat])){ var L = KQC.skuOf(p.mat), kk = kart(sku), ok = L.indexOf(sku)>=0 || !!(kk && kk.code===p.mat); return { t:"karton", mat:p.mat, sku:ok ? sku : L[0]||"", code:s, ok:ok }; }
    return { t:"", mat:"", sku:"", code:s, ok:false };
  }

  /* ---------- scan di mesin: satu scanner untuk plastik, karton, dan QR mesin ---------- */
  function cariMesin(raw){ var n = function(v){ return String(v||"").toUpperCase().replace(/^MC-/, "").replace(/[\s-]+/g, ""); }, s = n(raw); return machines().filter(function(x){ return n(x.id)===s || n(x.label)===s; })[0] || null; }
  function scan(raw){
    var m2 = cariMesin(raw); if(m2){ bunyi(true); buka(m2.id); return; }
    var m = mc(P.mc), x = m && resolve(raw, m.sku); if(!x) return;
    var r = { kind:"qckP", id:"QCKP-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2, 6), status:"qc", seq:Date.now(), ts:Date.now(), by:QX.by(), mc:m.label, mid:m.id, run:m.sku, next:!!(m.next && x.sku===m.next.sku), t:x.t, mat:x.mat, sku:x.sku, code:x.code, res:x.ok ? "ok" : x.t ? "beda" : "asing" };
    QX.log(r, "Scan kemasan di mesin "+m.label, LB[r.res][0]); TASKS.push(r); P.res = r.id; bunyi(x.ok); saveState(); isi();
    var o = E("#st-res"); if(o && window.innerWidth<900 && !bisaCam()) o.scrollIntoView({ block:"start" });
  }
  function bunyi(ok){ try{ var X = window.AudioContext || window.webkitAudioContext, c = C.ac = C.ac || new X(); (ok ? [[1200, 0, .09]] : [[330, 0, .16], [330, .22, .22]]).forEach(function(n){ var o = c.createOscillator(), g = c.createGain(); o.frequency.value = n[0]; g.gain.value = .12; o.connect(g); g.connect(c.destination); o.start(c.currentTime+n[1]); o.stop(c.currentTime+n[1]+n[2]); }); }catch(e){} try{ if(navigator.vibrate) navigator.vibrate(ok ? 60 : [120, 80, 200]); }catch(e){} }
  var LB = { ok:["OK","ok"], beda:["Salah kemasan","crit"], asing:["Tidak dikenal","warn"] };
  function camM(){ A.openCam("Scan QR mesin", "Arahkan ke QR yang menempel di mesin.", function(c){ goM(c); }); }
  function buka(id){ P.mc = id; P.q = ""; P.res = ""; A.go("mesin"); }
  function goM(raw){ var m = cariMesin(raw); if(!m){ A.toast("crit", "Mesin <b>"+esc(raw)+"</b> tidak ada di daftar aplikasi Produksi."); return A.render(); } buka(m.id); }
  // sambungan ke cek incoming: kedatangan terakhir material ini & yang sedang ditahan
  function masuk(mat){
    var L = all("qckL").filter(function(r){ return r.mat===mat && r.vis; }).sort(function(a, b){ return b.ts-a.ts; }); if(!L.length) return "";
    var h = L.filter(function(r){ return r.disp==="hold" || r.disp==="reject"; });
    return h.length ? '<div class="msg show warn">Ada kedatangan barang ini yang berstatus <b>'+(h[0].disp==="hold" ? "Hold" : "Reject")+'</b> ('+esc(h[0].dn)+'). Pastikan yang dipakai bukan dari situ.</div>' : '<p class="sub">Kedatangan terakhir yang dicek QC: '+esc(L[0].dn)+', '+tg(L[0].vis.ts)+'.</p>';
  }

  /* ---------- halaman daftar mesin ---------- */
  function mcList(){
    var q = P.q.trim().toLowerCase().split(/\s+/).filter(Boolean), L = machines().filter(function(m){ var t = (m.id+" "+m.label+" "+m.label.replace(/\s+/g, "")+" "+m.name+" "+m.sku).toLowerCase(); return (!P.fam || m.fam===P.fam) && q.every(function(w){ return t.indexOf(w)>=0; }); });
    L.sort(function(a, b){ return (a.off-b.off) || a.label.localeCompare(b.label, "id", { numeric:true }); });
    return L.length ? '<div class="mcs">'+L.map(function(m){ return '<button type="button" class="mc-r'+(m.off ? ' off' : '')+'" data-pmc="'+esc(m.id)+'"><b>'+esc(m.label)+'</b><span>'+esc(m.name)+'<small>SKU '+esc(m.sku||"–")+(m.off ? ' &middot; mesin off' : '')+'</small></span></button>'; }).join("")+'</div>' : '<div class="empty">Mesin tidak ditemukan.</div>';
  }
  function viewProd(){
    var L = machines(), F = {}; L.forEach(function(m){ F[m.fam] = 1; }); F = Object.keys(F); if(P.fam && F.indexOf(P.fam)<0) P.fam = "";
    return '<div class="ask"><h1>Kamu di mesin mana?</h1><button type="button" class="primary big" data-pcam="m">Scan QR mesin</button></div>'+
      '<div class="card"><input type="text" class="find" id="pm-q" value="'+esc(P.q)+'" placeholder="Atau ketik nama mesinnya" autocomplete="off">'+(F.length>1 ? '<div class="fams">'+[""].concat(F).map(function(f){ return '<button type="button" data-pfam="'+esc(f)+'" class="'+(P.fam===f ? 'on' : '')+'">'+(f ? esc(f) : "Semua")+'</button>'; }).join("")+'</div>' : '')+'<div id="pm-l">'+mcList()+'</div><p class="sub">'+(J.rows ? 'Mesin dan produk mengikuti '+esc(L[0].src)+' di aplikasi Produksi.' : 'Jadwal PPIC belum diunggah di aplikasi Produksi, jadi mesin dan produknya masih contoh.')+'</p></div>';
  }

  /* ---------- layar scan satu mesin (seperti kasir): scanner tetap menyala, hanya hasilnya yang berganti ---------- */
  // semua parameter lembar spesifikasi; yang paling sering dilihat ditaruh besar di atas
  var TOP = ["sheet","len","wid","qct"];
  function isiGrup(S, sku, t, F){
    var h = F.filter(function(f){ return TOP.indexOf(f[0])<0; }).map(function(f){ var v = val(S, f[0], sku); return v || !S.nm ? '<div class="kv"><span>'+(BN[f[0]]||f[1])+'</span><b>'+(v ? esc(v)+(f[2] ? ' '+f[2] : '') : '–')+'</b></div>' : ''; }).join("");
    return h ? '<div><h3>'+t+'</h3>'+h+'</div>' : '';
  }
  function specBox(sku){
    var S = spec(sku), k = kart(sku), p = plas(sku);
    return '<div class="big4">'+TOP.map(function(f){ var v = val(S, f, sku); return '<div><span>'+BN[f]+'</span><b>'+(esc(v)||"–")+'</b><i>'+(v ? FN[f].u : "belum diisi")+'</i></div>'; }).join("")+'</div>'+(S.nm ? '<p class="sub">Spesifikasi produk ini belum diisi. Yang tampil baru dari nama produk dan master karton.</p>' : '')+
      '<div class="spx">'+isiGrup(S, sku, "Mutu produk", FQ)+isiGrup(S, sku, "Kemasan", FK)+'</div>'+(k || p ? '<div>'+(k ? '<div class="kv"><span>No material karton</span><b>'+esc(k.code)+' (box '+esc(k.box)+')</b></div>' : '')+(p ? '<div class="kv"><span>No material plastik</span><b>'+esc(p.code)+'</b></div>' : '')+'</div>' : '')+fotoSpec(S)+(S.ex && !S.nm ? '<p class="sub">Angka contoh, belum resmi.</p>' : '');
  }
  function fotoU(S, k){ var id = (S.d.foto||{})[k]; return id ? KQ.foto(id) : (S.d.fx||{})[k] || ""; }
  function fotoSpec(S){ var h = FT.map(function(f){ var u = fotoU(S, f[0]); return u ? '<figure><img src="'+u+'" alt="'+f[1]+'"><figcaption>'+f[1]+'</figcaption></figure>' : ''; }).join(""); return h ? '<div class="sfo">'+h+'</div>' : ''; }
  function hasil(r, m){
    if(!r) return '<div class="card st-w"><b>Scan plastik atau kartonnya</b><span>Produk dan spesifikasinya langsung muncul di sini.</span></div>';
    var W = r.t==="karton" ? "Karton" : "Plastik", run = nama(r.run, m.desc);
    if(r.res==="ok") return '<div class="card pr ok"><div class="vd yes"><b>&#10003; Benar</b><span>'+W+' ini untuk produk yang sedang jalan</span></div><h2>'+esc(run)+'</h2><p class="sub">SKU FG '+esc(r.run)+'</p>'+specBox(r.run)+(r.mat ? masuk(r.mat) : '')+'</div>';
    if(r.res==="beda") return '<div class="card pr no"><div class="vd no"><b>&#10007; Salah '+W.toLowerCase()+'</b><span>'+(r.next ? 'Ini untuk produk berikutnya di mesin ini' : 'Beri tahu operator sekarang')+'</span></div><div class="tw"><table class="st cmp"><thead><tr><th></th><th>Yang discan</th><th>Harusnya</th></tr></thead><tbody><tr><td>Produk</td><td class="x"><b>'+esc(r.sku ? nama(r.sku) : r.code)+'</b></td><td><b>'+esc(run)+'</b></td></tr><tr><td>SKU</td><td class="x">'+esc(r.sku||"–")+'</td><td>'+esc(r.run)+'</td></tr>'+TOP.concat(FQ.concat(FK).map(function(f){ return f[0]; }).filter(function(f){ return TOP.indexOf(f)<0; })).map(function(f){ var a = val(spec(r.run), f, r.run), b = r.sku ? val(spec(r.sku), f, r.sku) : "", u = FN[f].u ? " "+FN[f].u : ""; return a || b ? '<tr><td>'+(BN[f]||FN[f].n).replace(" (sheet)", "")+'</td><td'+(a!==b ? ' class="x"' : '')+'>'+(b ? esc(b)+u : "–")+'</td><td>'+(a ? esc(a)+u : "–")+'</td></tr>' : ""; }).join("")+'</tbody></table></div>'+(r.next ? '<p class="sub">Kalau mesinnya memang sudah ganti produk, jadwal di aplikasi Produksi perlu diperbarui.</p>' : '')+'</div>';
    var w = all("qckX").filter(function(x){ return x.dr && x.dr.d.ean===r.code; })[0];
    return '<div class="card pr"><div class="vd mid"><b>Barcode belum terdaftar</b><span>'+esc(r.code)+'</span></div><p class="sub">'+(w ? 'Ini barcode <b>'+esc(nama(w.sku))+'</b>, tetapi spesifikasinya masih menunggu persetujuan.' : 'Cocokkan plastiknya dengan produk yang harusnya jalan:')+'</p><h2>'+esc(run)+'</h2>'+specBox(r.run)+'</div>';
  }
  function qr(t){ try{ var q = window.qrcode(0, "M"); q.addData(t); q.make(); return q.createSvgTag({ cellSize:4, margin:8, scalable:true }).replace("<svg", '<svg class="qr"'); }catch(e){ return ""; } }
  // tiga kode yang bisa discan di mesin: kiri produk yang sedang jalan, kanan produk lain
  function contoh(sku, lain){
    var S = [sku, lain], G = [["Barcode di plastik", S.map(function(s){ var c = eanOf(s).c; return [c, ean(c)]; })], ["QR SKU FG di karton", S.map(function(s){ return kart(s) ? [s, qr(s)] : null; })], ["QR no material karton", S.map(function(s){ var k = kart(s); return k ? [k.code, qr(k.code)] : null; })]];
    return G.map(function(g){ var h = g[1].map(function(x, i){ return x && x[0] ? '<button type="button" data-psim="'+esc(x[0])+'">'+x[1]+(/^\d{13}$/.test(x[0]) ? '' : '<b>'+esc(x[0])+'</b>')+'<span>'+esc(nama(S[i]))+'</span></button>' : ''; }).join(""); return h ? '<h4>'+g[0]+'</h4><div class="sim">'+h+'</div>' : ''; }).join("");
  }
  function bisaCam(){ return !IN_FRAME && !!window.Html5Qrcode; }
  function pasang(){
    var o = E("#station"), m = mc(P.mc); if(!m){ A.go("prod"); return; } o.hidden = false;
    if(C.mount!==m.id){
      stop(); C.mount = m.id; var e = eanOf(m.sku), b = kart(m.sku), beda = skus().filter(function(s){ return s!==m.sku && nama(s)!==m.name && kart(s)!==b; }), lain = beda.filter(function(s){ var k = kart(s); return EX[s] && k && b && k.cat===b.cat; })[0] || beda.filter(function(s){ return EX[s]; })[0] || beda[0];
      o.innerHTML = '<div class="st-h"><div><b>'+esc(m.label)+'</b><span>'+(m.off ? 'Mesin off. Terakhir: ' : 'Sedang jalan: ')+'<strong>'+esc(m.name)+'</strong></span>'+(m.next ? '<span>Berikutnya: '+esc(nama(m.next.sku, m.next.desc))+'</span>' : '')+'</div><button type="button" data-goto="prod">Ganti mesin</button></div>'+
        '<div class="st-g'+(bisaCam() ? ' cam' : '')+'"><div class="st-l">'+(bisaCam() ? '<div class="st-cam"><div id="st-cam"></div></div><p class="st-msg" id="st-msg">Arahkan kamera ke barcode di plastik atau QR di karton</p>' : '<div class="st-no"><b>Kamera tidak aktif di sini</b><span>Tekan salah satu contoh di bawah, atau ketik kodenya.</span></div>')+
        '<div class="scanr"><input type="text" id="p-code" inputmode="numeric" placeholder="Ketik kodenya" autocomplete="off" aria-label="Barcode"><button type="button" data-pcek="1">Cek</button></div>'+
        '<details class="mini"'+(bisaCam() ? '' : ' open')+'><summary>Contoh untuk dicoba</summary>'+contoh(m.sku, lain)+'</details></div><div class="st-r" id="st-res" aria-live="polite"></div></div>';
      nyala(); if(window.matchMedia && window.matchMedia("(pointer:fine)").matches) E("#p-code").focus();
    }
    isi();
  }
  function isi(){ var o = E("#st-res"), m = mc(P.mc), r = byId(P.res); if(!o || !m) return; if(r && r.run!==m.sku) r = null; o.innerHTML = hasil(r, m); if(E("#st-msg") && C.on) E("#st-msg").textContent = r ? "Siap scan berikutnya, atau scan QR mesin lain" : "Arahkan kamera ke barcode di plastik atau QR di karton"; }
  function nyala(){
    if(!bisaCam()) return; var my = C.mount;
    try{
      var i = C.inst = new window.Html5Qrcode("st-cam", { formatsToSupport:A.camFormats(), verbose:false });
      i.start({ facingMode:"environment" }, { fps:12, aspectRatio:1.6, qrbox:function(w, h){ return { width:Math.floor(w*.86), height:Math.floor(h*.7) }; } }, function(t){
        var n = Date.now(), same = t===C.lc && n-C.lt<2500; C.lc = t; C.lt = n; if(same) return; scan(t);
      }, function(){}).then(function(){ C.on = true; if(C.mount!==my) stop(); }).catch(function(){ if(E("#st-msg")){ E("#st-msg").textContent = "Kamera tidak bisa dibuka. Izinkan kamera di browser, atau ketik kodenya."; E(".st-cam").hidden = true; } });
    }catch(e){ C.inst = null; }
  }
  function stop(){ var i = C.inst; C.inst = null; C.mount = ""; if(i && C.on){ C.on = false; try{ i.stop().then(function(){ try{ i.clear(); }catch(e){} }).catch(function(){}); }catch(e){} } }
  function after(v){ sambung(); var o = E("#station"); if(v==="mesin") pasang(); else if(!o.hidden){ stop(); o.hidden = true; o.innerHTML = ""; } }

  /* ---------- spesifikasi produk ---------- */
  var FQ = [["gsm","Basis weight","gsm"],["thick","Thickness","mm"],["tdmd","Dry tensile MD","N/15mm"],["tdcd","Dry tensile CD","N/15mm"],["elmd","Elongation MD","%"],["elcd","Elongation CD","%"],["elw","ELW","second"],["wet","Wet tensile","N/15mm"],["soft","Softness",""],["len","Length","mm"],["wid","Width","mm"],["sheet","Sheet count","sheet"],["ply","Ply",""],["dia","Diameter roll","mm"]];
  var FK = [["qct","Qty / carton","pack"],["qbale","Qty / bale","pack"],["qbun","Qty / bundle","pack"],["csize","Carton size","mm"],["wct","Weight / carton","kg"],["wbun","Weight / bundle","kg"],["hpack","Height / pack","mm"]];
  var FN = {}; FQ.concat(FK).forEach(function(f){ FN[f[0]] = { n:f[1], u:f[2] }; });
  var BN = { qbale:"Isi per bale", wbun:"Berat per bundle", sheet:"Isi (sheet)", len:"Length", wid:"Width", qct:"Isi per karton", gsm:"Basis weight", ply:"Ply", thick:"Thickness", qbun:"Isi per bundle", hpack:"Tinggi per pack", csize:"Ukuran karton", wct:"Berat per karton" }, ROLE = ["Product Development","QA/QC Manager","Produksi","Converting Head"], RV = ["Dibuat","Direview","Disetujui","Disetujui"], FT = [["produk","Foto produk"],["kemasan","Foto kemasan"],["emboss","Pola emboss"]];
  // CONTOH. 69920121 disalin utuh dari halaman Attachment di PPT Digitalization of Product Specification (angka, foto); lainnya angka karangan untuk memperlihatkan tampilannya
  var DIR = (KQC.REF["21183109"]||"").replace("21183109.jpg", "");
  var EX = {
    "69920121":{ nama:"Soft Choice", kat:"Roll", gsm:"16", thick:"0,12", tdmd:"120", tdcd:"50", elmd:"2,0", elcd:"4,0", elw:"10", wet:"12", soft:"120", len:"240", wid:"90", sheet:"400", dia:"235", qct:"48", qbale:"4", qbun:"4", csize:"600 × 400 × 250", wct:"6,5", wbun:"1,5", hpack:"100", fx:{ produk:DIR+"contoh-produk.jpg", kemasan:DIR+"contoh-kemasan.jpg", emboss:DIR+"contoh-emboss.jpg" } },
    "69920671":{ gsm:"13", thick:"0,09", tdmd:"3,2", tdcd:"1,1", elmd:"14", elcd:"5", elw:"8", wet:"0,4", soft:"80", len:"190", wid:"175", sheet:"540", ply:"2", qct:"48", qbale:"8", qbun:"4", wct:"9,4", wbun:"0,8", hpack:"70" },
    "69918418":{ gsm:"13,5", thick:"0,10", tdmd:"3,4", tdcd:"1,2", elmd:"14", elcd:"5", elw:"8", wet:"0,4", soft:"78", len:"200", wid:"180", sheet:"200", ply:"2", qct:"60", qbale:"10", qbun:"5", wct:"7,1", wbun:"0,6", hpack:"55" },
    "69919043":{ gsm:"15", thick:"0,12", tdmd:"4,1", tdcd:"1,6", elmd:"18", elcd:"6", elw:"6", wet:"0,3", soft:"72", len:"110", wid:"100", sheet:"150", ply:"2", dia:"98", qct:"100", qbale:"20", qbun:"10", wct:"8,0", wbun:"0,8", hpack:"100" },
    "69920521":{ gsm:"15", thick:"0,12", tdmd:"4,1", tdcd:"1,6", elmd:"18", elcd:"6", elw:"6", wet:"0,3", soft:"72", len:"110", wid:"100", sheet:"150", ply:"2", dia:"98", qct:"24", qbale:"8", qbun:"4", wct:"7,8", wbun:"1,3", hpack:"200" },
    "69919510":{ gsm:"17", thick:"0,13", tdmd:"5,0", tdcd:"2,2", elmd:"12", elcd:"5", elw:"7", wet:"0,6", soft:"65", len:"210", wid:"200", sheet:"200", ply:"1", qct:"36", qbale:"6", qbun:"6", wct:"8,6", wbun:"1,4", hpack:"60" }
  };
  function xrec(sku){ return TASKS.filter(function(t){ return t.kind==="qckX" && t.sku===sku; })[0] || null; }
  // yang dipakai di mesin selalu versi yang sudah disetujui
  // belum ada spesifikasi: ambil yang memang tertulis di nama produk (isi sheet, ply, pack per karton)
  function dariNama(sku){ if(RX[sku]) return RX[sku]; var n = nama(sku), d = {}, m; if((m = /(\d+)\s*'s/i.exec(n) || /(\d+)\s*(?:sheets|helai)/i.exec(n))) d.sheet = m[1]; if((m = /(\d+)\s*(?:packs?\b|boxes\b)/i.exec(n))) d.qct = m[1]; if((m = /(\d+)\s*ply/i.exec(n)) && +m[1]<=5) d.ply = m[1]; return RX[sku] = d; }
  function spec(sku){ var r = xrec(sku); if(r && r.act) return r.act; return EX[sku] ? { v:0, d:EX[sku], ap:[], ex:true } : { v:0, d:dariNama(sku), ap:[], ex:true, nm:true }; }
  function stat(S){ return S.nm ? "Belum diisi. Yang tampil baru dari nama produk dan master karton" : S.ex ? "Contoh, belum disetujui" : "Versi "+S.v+", disetujui "+tg(S.ts); }
  function val(S, f, sku){ var v = S && S.d[f]; if(!v && f==="csize"){ var k = kart(sku); v = S && S.d.kp && S.d.kl && S.d.kt ? S.d.kp+" × "+S.d.kl+" × "+S.d.kt : k ? k.p+" × "+k.l+" × "+k.t : ""; } return v||""; }
  function grup(s){ var r = xrec(s); return r && r.dr ? "tunggu" : r && r.act ? "ok" : EX[s] ? "contoh" : "belum"; }
  function spList(){
    var q = P.sq.trim().toLowerCase().split(/\s+/).filter(Boolean), O = { tunggu:0, contoh:1, ok:2, belum:3 }, L = skus().filter(function(s){ var r = xrec(s), t = (s+" "+nama(s)+" "+((r && (r.dr || r.act).d.ean)||"")).toLowerCase(); return (!P.sf || grup(s)===P.sf) && q.every(function(w){ return t.indexOf(w)>=0; }); }), n;
    L.sort(function(a, b){ return O[grup(a)]-O[grup(b)] || (EX[b] && EX[b].fx ? 1 : 0)-(EX[a] && EX[a].fx ? 1 : 0); }); n = L.length;
    return n ? '<div class="hz-n">'+n+' produk'+(n>60 ? ', tampil 60. Ketik nama atau SKU untuk mempersempit' : '')+'</div><div class="hz">'+L.slice(0, 60).map(function(s){ var g = grup(s), r = xrec(s); return '<button type="button" class="sp-r" data-psku="'+esc(s)+'"><span><b>'+esc(nama(s))+'</b><small>SKU FG '+esc(s)+'</small></span><span class="tag '+{ tunggu:"warn", contoh:"info", ok:"ok", belum:"dim" }[g]+'">'+(g==="tunggu" ? "Menunggu persetujuan" : g==="ok" ? "Berlaku, versi "+r.act.v : g==="contoh" ? "Contoh" : "Belum diisi")+'</span></button>'; }).join("")+'</div>' : '<div class="empty">Tidak ada produk yang cocok.</div>';
  }
  function viewSpec(){
    var c = { tunggu:0, contoh:0, ok:0, belum:0 }; skus().forEach(function(s){ c[grup(s)]++; });
    return QX.head("Spesifikasi produk", "Diisi sekali di sini. Setelah disetujui, produknya langsung dikenali di Produksi dan Incoming.", '<button type="button" class="primary big" data-pnew="1">+ Produk baru</button>')+'<div class="card"><input type="text" class="find" id="sp-q" value="'+esc(P.sq)+'" placeholder="Cari nama produk, SKU, atau barcode" autocomplete="off"><div class="fams">'+[["","Semua"],["tunggu","Menunggu persetujuan ("+c.tunggu+")"],["contoh","Contoh ("+c.contoh+")"],["ok","Berlaku ("+c.ok+")"],["belum","Belum diisi ("+c.belum+")"]].map(function(x){ return '<button type="button" data-psf="'+x[0]+'" class="'+(P.sf===x[0] ? 'on' : '')+'">'+x[1]+'</button>'; }).join("")+'</div><div id="sp-l">'+spList()+'</div></div>';
  }

  // gambar barcode EAN-13 dari angkanya, bisa discan dari layar
  function ean(c){
    if(!/^\d{13}$/.test(c)) return ""; var Lc = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"], par = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"][+c[0]], inv = function(s){ return s.replace(/./g, function(x){ return x==="0" ? "1" : "0"; }); }, b = "101", i;
    for(i=1;i<7;i++){ var l = Lc[+c[i]]; b += par[i-1]==="L" ? l : inv(l).split("").reverse().join(""); } b += "01010"; for(i=7;i<13;i++) b += inv(Lc[+c[i]]); b += "101";
    var h = ""; for(i=0;i<95;i++) if(b[i]==="1"){ var n = i; while(b[n+1]==="1") n++; h += '<rect x="'+(11+i)+'" y="4" width="'+(n-i+1)+'" height="44"/>'; i = n; }
    return '<svg class="ean" viewBox="0 0 117 62" role="img" aria-label="Barcode '+c+'"><rect width="117" height="62" fill="#fff"/>'+h+'<text x="58.5" y="58" font-size="9" text-anchor="middle">'+c+'</text></svg>';
  }
  function sheet(sku, S, no){
    var pl = S.d.plt ? { code:S.d.plt, asli:1 } : plas(sku), en = S.d.ean ? { c:S.d.ean, ex:false } : eanOf(sku), tb = function(t, F){ return '<table class="bt"><thead><tr><th>'+t+'</th><th>Satuan</th><th>Nilai</th></tr></thead><tbody>'+F.map(function(f){ return '<tr><td>'+f[1]+'</td><td>'+(f[2]||"-")+'</td><td><b>'+(esc(val(S, f[0], sku))||"–")+'</b></td></tr>'; }).join("")+'</tbody></table>'; }, fo = S.d.foto || {}, k = S.d.ktn ? { code:S.d.ktn, box:S.d.box||'–' } : kart(sku);
    return '<article class="ba spec">'+(S.ex ? '<div class="ba-d">'+(S.nm ? 'BELUM DIISI: yang tampil hanya dari nama produk dan master karton' : (S.d.fx ? 'CONTOH: disalin dari PPT Digitalization of Product Specification' : 'CONTOH: angkanya belum resmi'))+'</div>' : no ? '<div class="ba-d">BELUM BERLAKU: menunggu persetujuan</div>' : '')+'<header><div><b>PRODUCT SPECIFICATION SHEET</b><span>'+esc(nama(sku))+'</span></div><div class="r"><span>SKU FG</span><b>'+esc(sku)+'</b></div></header><table class="kvt"><tr><th>Kategori</th><td>'+esc(S.d.kat || (kart(sku)||{}).cat || "–")+'</td></tr><tr><th>Versi</th><td>'+(S.ex ? "belum ada" : S.v)+'</td></tr><tr><th>No material karton</th><td>'+(k ? esc(k.code)+' (box '+esc(k.box)+')' : "–")+'</td></tr><tr><th>No material plastik</th><td>'+(pl ? esc(pl.code)+(pl.asli ? '' : ' <small>(contoh)</small>') : "–")+'</td></tr></table><div class="sp2">'+tb("Mutu produk", FQ)+tb("Kemasan", FK)+'</div>'+
      '<div class="sp4"><figure>'+(ean(en.c) || '<i>'+(esc(en.c)||'belum ada')+'</i>')+'<figcaption>Barcode produk'+(en.ex && en.c ? ' (contoh)' : '')+'</figcaption></figure>'+FT.map(function(f){ var u = fotoU(S, f[0]); return '<figure>'+(u ? '<img src="'+u+'" alt="'+f[1]+'">' : '<i>'+(fo[f[0]] ? 'memuat' : 'belum ada')+'</i>')+'<figcaption>'+f[1]+'</figcaption></figure>'; }).join("")+'</div>'+
      '<div class="sg">'+ROLE.map(function(n, i){ var a = S.ap[i]; return '<div><span>'+RV[i]+'</span><u>'+(a ? '<em>'+tg(a.ts)+'</em>' : '')+'</u><b>'+(a ? esc(a.by||"–") : "&nbsp;")+'</b><small>'+n+'</small></div>'; }).join("")+'</div></article>';
  }
  function viewSpecV(){
    if(P.ed) return '<button type="button" class="back" data-pback="1">&larr; Batal</button>'+form();
    var s = P.sku, r = xrec(s), dr = r && r.dr, S = P.ver==="dr" && dr ? dr : r && r.act ? r.act : dr || spec(s), isD = !!S && S===dr, back = '<button type="button" class="back" data-goto="spec">&larr; Semua produk</button>';
    var h = back; if(dr && r.act) h += '<div class="seg ft"><button type="button" data-pver="" class="'+(isD ? '' : 'on')+'">Berlaku, versi '+r.act.v+'</button><button type="button" data-pver="dr" class="'+(isD ? 'on' : '')+'">Usulan versi '+dr.v+'</button></div>';
    if(isD) h += '<div class="card"><h3>Persetujuan versi '+dr.v+'</h3><div>'+ROLE.map(function(n, i){ var a = dr.ap[i]; return '<div class="kv"><span><b class="ty">'+(i+1)+'. '+n+'</b></span><b>'+(a ? '<span class="tag ok">'+RV[i]+'</span> <small>'+esc(a.by||"–")+', '+tg(a.ts)+'</small>' : '<span class="tag dim">Menunggu</span>')+'</b></div>'; }).join("")+'</div><button type="button" class="primary wide" data-pap="1">'+(dr.ap.length===1 ? 'Setujui review' : 'Setujui')+' sebagai '+ROLE[dr.ap.length]+'</button><button type="button" class="plain" data-pdel="1">'+(P.del ? 'Yakin? Tekan lagi untuk membuang usulan ini' : 'Buang usulan ini')+'</button><p class="sub">Prototipe belum memakai login, jadi siapa pun bisa menekan tombol ini.</p></div>';
    h += '<div class="ba-bar"><button type="button" class="big" data-pprint="1">Print / simpan PDF</button><button type="button" class="big" data-ped="1">'+(isD ? 'Ubah usulan' : S.ex ? 'Isi spesifikasi' : 'Buat versi baru')+'</button></div>'+sheet(s, S, isD);
    if(r && r.hist && r.hist.length) h += '<div class="card" style="margin-top:14px"><h3>Versi sebelumnya</h3>'+r.hist.slice().reverse().map(function(x){ return '<div class="kv"><span>Versi '+x.v+'</span><b><small>berlaku '+tg(x.ts)+' sampai '+tg(x.end)+'</small></b></div>'; }).join("")+'</div>'; return h;
  }
  // isi awal dari yang sudah diketahui, supaya admin tidak mengetik ulang
  function awal(sku){ var S = spec(sku), k = kart(sku), d = JSON.parse(JSON.stringify(S.d)); if(!S.nm && S.ex) d = {}; if(S.ex) d = JSON.parse(JSON.stringify(dariNama(sku))); d.nama = d.nama || nama(sku); if(k){ d.kat = d.kat || k.cat; if(!d.ktn){ d.ktn = k.code; d.box = k.box; d.kp = String(k.p); d.kl = String(k.l); d.kt = String(k.t); } } return d; }
  function form(){
    var e = P.ed, er = P.err, inp = function(f, opt){ opt = opt || {}; return '<label class="fld'+(opt.w ? ' w' : '')+(er[f[0]] ? ' bad' : '')+'"><span>'+f[1]+(f[2] ? ' <i>'+f[2]+'</i>' : '')+(opt.req ? ' <em>wajib</em>' : '')+'</span><input type="text" data-pf="'+f[0]+'"'+(opt.txt ? '' : ' inputmode="decimal"')+(opt.list ? ' list="'+opt.list+'"' : '')+(opt.ro ? ' readonly' : '')+' value="'+esc(e.d[f[0]]||"")+'" placeholder="'+esc(opt.ph||"")+'" autocomplete="off">'+(er[f[0]] ? '<small>'+er[f[0]]+'</small>' : '')+'</label>'; };
    var sec = function(n, t, sub, h){ return '<div class="card fs"><div class="fs-h"><b>'+n+'</b><div><h3>'+t+'</h3><p class="sub">'+sub+'</p></div></div>'+h+'</div>'; };
    return '<div class="pg"><div><h1>'+(e.baru ? 'Produk baru' : esc(nama(P.sku)))+'</h1><p class="lede">'+(e.baru ? 'Isi yang wajib dulu. Yang lain bisa menyusul.' : 'SKU FG '+esc(P.sku))+'</p></div></div>'+(Object.keys(er).length ? '<div class="msg show crit">Masih ada '+Object.keys(er).length+' isian yang perlu dibetulkan, ditandai merah.</div>' : '')+
      sec(1, "Produk", "Nama dan nomor yang dipakai di jadwal PPIC.", '<div class="fg">'+inp(["sku","SKU FG",""], { req:1, ph:"8 angka", ro:!e.baru })+inp(["nama","Nama produk",""], { req:1, txt:1, w:1, ph:"mis. Paseo Smart 540's x 48 Pack" })+'<label class="fld"><span>Kategori</span><select data-pf="kat">'+["Facial","Toilet","Napkin"].map(function(k){ return '<option'+(e.d.kat===k ? ' selected' : '')+'>'+k+'</option>'; }).join("")+'</select></label></div>')+
      sec(2, "Plastik", "Barcode ini yang discan QC di mesin.", '<div class="fg"><div class="w scanf">'+inp(["ean","Barcode di plastik",""], { req:1, ph:"13 angka" })+'<button type="button" data-pscanf="1">Scan</button></div>'+inp(["plt","No material plastik",""], { list:"dl-p" })+inp(["plw","Lebar film","mm"])+inp(["plc","Panjang potong","mm"])+inp(["plm","Tebal","mikron"])+'</div><datalist id="dl-p">'+KQC.PLASTIK.map(function(x){ return '<option value="'+x[0]+'">'+esc(x[1])+'</option>'; }).join("")+'</datalist>')+
      sec(3, "Karton", "Pilih no material yang sudah ada, ukurannya terisi sendiri.", '<div class="fg">'+inp(["ktn","No material karton",""], { list:"dl-k" })+inp(["box","Kode box",""], { txt:1 })+inp(["kp","Panjang","mm"])+inp(["kl","Lebar","mm"])+inp(["kt","Tinggi","mm"])+'</div><datalist id="dl-k">'+KQC.MASTER.map(function(x){ return '<option value="'+x[0]+'">'+esc(x[7])+'</option>'; }).join("")+'</datalist>')+
      sec(4, "Isi dan ukuran", "Ini yang tampil di layar QC setelah scan.", '<div class="fg">'+["sheet","ply","len","wid","dia","hpack","qct","qbun","qbale","wct","wbun"].map(function(k){ return inp([k, BN[k]||FN[k].n, FN[k].u]); }).join("")+'</div>')+
      sec(5, "Mutu tisu", "Dipakai lab. Kosongkan yang tidak dites.", '<div class="fg">'+["gsm","thick","tdmd","tdcd","elmd","elcd","elw","wet","soft"].map(function(k){ return inp([k, FN[k].n, FN[k].u]); }).join("")+'</div>')+
      sec(6, "Foto", "Membantu QC membandingkan dengan barang di mesin.", '<div class="ev-g">'+FT.map(function(f){ var u = e.d.foto && e.d.foto[f[0]] && KQ.foto(e.d.foto[f[0]]); return '<button type="button" class="'+(u ? 'ev-t' : 'ev-add')+'" data-pfoto="'+f[0]+'" aria-label="'+f[1]+'">'+(u ? '<img src="'+u+'" alt="">' : '<b>+</b>'+f[1])+'</button>'; }).join("")+'</div>')+
      '<div class="savebar"><button type="button" class="primary big" data-psave="1">Simpan dan minta persetujuan</button></div>';
  }
  function cekForm(){
    var e = P.ed, d = e.d, er = {}, s = e.baru ? d.sku||"" : P.sku, num = ["plw","plc","plm","kp","kl","kt"].concat(FQ.concat(FK).map(function(f){ return f[0]; })).filter(function(k){ return k!=="csize"; });
    if(e.baru){ if(!/^\d{8}$/.test(s)) er.sku = "SKU FG harus 8 angka."; else if(skus().indexOf(s)>=0) er.sku = "SKU ini sudah ada: "+esc(nama(s))+"."; }
    if(!d.nama) er.nama = "Nama produk belum diisi."; if(!/^\d{8,14}$/.test(d.ean||"")) er.ean = d.ean ? "Barcode hanya angka, 8 sampai 14 digit." : "Barcode belum diisi."; else { var x = all("qckX").filter(function(r){ return r.sku!==s && ((r.act && r.act.d.ean===d.ean) || (r.dr && r.dr.d.ean===d.ean)); })[0]; if(x) er.ean = "Sudah dipakai "+esc(nama(x.sku))+"."; }
    ["plt","ktn"].forEach(function(k){ if(d[k] && !/^\d{8}$/.test(d[k])) er[k] = "No material harus 8 angka."; }); if(d.plt && !er.plt && KQC.BY[d.plt] && KQC.BY[d.plt].jenis!=="plastik") er.plt = "Ini no material karton."; if(d.ktn && !er.ktn && KQC.BY[d.ktn] && KQC.BY[d.ktn].jenis!=="karton") er.ktn = "Ini no material plastik.";
    if(d.ktn && !er.ktn && !KQC.BY[d.ktn]) ["kp","kl","kt"].forEach(function(k){ if(!d[k]) er[k] = "Wajib untuk karton baru."; }); if(d.plt && !er.plt && !KQC.BY[d.plt]) ["plw","plc","plm"].forEach(function(k){ if(!d[k]) er[k] = "Wajib untuk plastik baru."; });
    num.forEach(function(k){ if(d[k] && !/^\d+([.,]\d+)?$/.test(d[k])) er[k] = "Isi angka saja."; }); return er;
  }
  function keep(){ if(P.ed) document.querySelectorAll("[data-pf]").forEach(function(i){ P.ed.d[i.getAttribute("data-pf")] = i.value.trim(); }); }

  /* ---------- untuk riwayat & dashboard ---------- */
  function item(r){ var b = !r.sku && r.mat && KQC.BY[r.mat]; return { r:r, id:r.id, jenis:"prod", dn:r.mc, a:{ supplier:nama(r.run) }, kode:r.code, mat:r.mat||"", nama:b ? b.name : r.sku ? nama(r.sku) : "Barcode "+r.code, sku:r.sku||"", qty:"", finds:r.res==="ok" ? [] : [r.res==="beda" ? "Bukan untuk "+nama(r.run) : "Barcode belum terdaftar"], open:false, done:true, hasil:LB[r.res][0], cls:LB[r.res][1], ts:r.ts, by:r.by||"", fotos:r.fotos||[] }; }
  function items(){ return all("qckP").map(item); }
  function viewItem(r){ var i = item(r); return '<button type="button" class="back" data-goto="riwayat">&larr; Riwayat</button><div class="two-c"><div class="card"><div><span class="tag '+i.cls+'">'+i.hasil+'</span><h3 class="it-h">'+esc(i.nama)+'</h3></div><div>'+[["Mesin", r.mc], ["Produk yang jalan", nama(r.run)+" ("+r.run+")"], ["Barcode discan", r.code], ["SKU dari barcode", r.sku||"–"], ["Waktu", tg(r.ts)+", "+jam(r.ts)], ["Pengecek", r.by||"–"]].map(function(x){ return '<div class="kv"><span>'+x[0]+'</span><b>'+esc(x[1])+'</b></div>'; }).join("")+'</div><button type="button" class="wide" data-pmc="'+esc(r.mid||r.mc)+'">Buka '+esc(r.mc)+'</button></div>'+(r.res==="ok" ? '' : '<div class="card"><h3>Temuan</h3><div class="why">'+esc(i.finds[0])+'</div>'+'</div>')+'</div>'; }
  function demo(add, N){ var now = Date.now(), M = machines().filter(function(m){ return !m.off; }); [0,3,8,15,21].forEach(function(n, i){ var m = M[n%M.length], c = eanOf(i===2 ? M.filter(function(x){ return x.sku!==m.sku; })[0].sku : m.sku).c, x = resolve(c, m.sku), ts = now-(30+i*55)*6e4, w = N[i%N.length]; add({ kind:"qckP", id:"QCKP-CTH"+i, seq:ts, ts:ts, by:w, mc:m.label, mid:m.id, run:m.sku, t:x.t, mat:x.mat, sku:x.sku, code:x.code, res:x.ok ? "ok" : x.t ? "beda" : "asing", log:[{ ts:ts, by:w, a:"Scan kemasan di mesin "+m.label, d:x.ok ? "OK" : "Salah kemasan" }] }); }); }

  /* ---------- aksi ---------- */
  function view(v){ return v==="prod" ? viewProd() : v==="mesin" ? "<!-- station -->" : v==="spec" ? viewSpec() : v==="specv" ? viewSpecV() : ""; }
  document.addEventListener("click", function(e){
    var t = e.target.closest && e.target.closest("button"); if(!t || !A) return; var g = function(a){ return t.getAttribute(a); }, v, r;
    if((v = g("data-goto"))==="prod" || v==="spec"){ P.ed = null; P.del = false; load(); return; }
    if(g("data-pcam")) return camM(); if((v = g("data-pmc"))) return buka(cariMesin(v) ? cariMesin(v).id : v);
    if(g("data-pcek")){ v = E("#p-code").value; if(v.trim()){ E("#p-code").value = ""; scan(v); } else E("#p-code").focus(); return; } if((v = g("data-psim"))) return scan(v);
    if(t.hasAttribute("data-pfam")){ P.fam = g("data-pfam"); return A.render(); } if(t.hasAttribute("data-psf")){ P.sf = g("data-psf"); return A.render(); }
    if(g("data-pnew")){ P.sku = ""; P.err = {}; P.ed = { baru:true, d:{ kat:"Facial" } }; return A.go("specv"); }
    if((v = g("data-psku"))){ P.sku = v; P.ver = ""; P.ed = null; P.err = {}; P.del = false; if(grup(v)==="belum") P.ed = { d:awal(v) }; return A.go("specv"); }
    if(g("data-pback")){ r = P.ed; P.ed = null; if(r.baru || grup(P.sku)==="belum") return A.go("spec"); return A.render(); }
    if(t.hasAttribute("data-pver")){ P.ver = g("data-pver"); return A.render(); } if(g("data-pprint")){ v = document.title; document.title = "Spesifikasi "+P.sku; try{ window.print(); }catch(x){} document.title = v; return; }
    if(g("data-ped")){ r = xrec(P.sku); v = r && ((P.ver==="dr" && r.dr) || r.act || r.dr); P.err = {}; P.ed = { d:v ? JSON.parse(JSON.stringify(v.d)) : awal(P.sku) }; P.ed.d.nama = P.ed.d.nama || nama(P.sku); A.render(); return A.toTop(); }
    if(g("data-pscanf")){ keep(); return A.openCam("Scan barcode plastik", "Arahkan ke barcode produk di plastik.", function(c){ if(P.ed){ P.ed.d.ean = String(c).replace(/\D/g, ""); delete P.err.ean; A.render(); } }); }
    if((v = g("data-pfoto"))){ keep(); KQ.pickFile(function(f){ KQ.shrink(f, function(u){ if(!u || !P.ed) return; var id = "qcspec-"+(P.sku||"baru")+"-"+v+"-"+Date.now().toString(36); KQ.fotoSet(id, u); P.ed.d.foto = P.ed.d.foto || {}; P.ed.d.foto[v] = id; keep(); A.render(); }, 900); }); return; }
    if(g("data-psave")){
      keep(); P.err = cekForm(); if(Object.keys(P.err).length){ A.render(); v = E(".fld.bad input"); if(v){ v.focus({ preventScroll:true }); v.scrollIntoView({ block:"center" }); } return; }
      if(P.ed.baru) P.sku = P.ed.d.sku; delete P.ed.d.sku; r = xrec(P.sku); if(!r){ r = { kind:"qckX", id:"QCKX-"+P.sku, status:"qc", seq:Date.now(), sku:P.sku, act:null, dr:null, hist:[], fotos:[] }; TASKS.push(r); }
      r.dr = { v:(r.act ? r.act.v : 0)+1, d:P.ed.d, ap:[{ by:QX.by(), ts:Date.now() }], ts:Date.now() }; r.ts = Date.now(); Object.keys(P.ed.d.foto||{}).forEach(function(k){ var f = P.ed.d.foto[k]; if(r.fotos.indexOf(f)<0) r.fotos.push(f); });
      P.ed = null; P.ver = "dr"; saveState(); A.toast("ok", "Tersimpan. Setelah disetujui, produk ini langsung dikenali di Produksi dan Incoming."); A.render(); return A.toTop(); }
    if(g("data-pap")){ r = xrec(P.sku); if(!r || !r.dr) return A.render(); r.dr.ap.push({ by:QX.by(), ts:Date.now() }); if(r.dr.ap.length>=ROLE.length){ if(r.act) r.hist = (r.hist||[]).concat([{ v:r.act.v, ts:r.act.ts, end:Date.now(), d:r.act.d }]); r.act = r.dr; r.act.ts = Date.now(); r.dr = null; P.ver = ""; A.toast("ok", "Versi "+r.act.v+" berlaku. Barcodenya sudah bisa discan di Produksi."); } r.ts = Date.now(); saveState(); A.render(); return A.toTop(); }
    if(g("data-pdel")){ if(!P.del){ P.del = true; return A.render(); } P.del = false; r = xrec(P.sku); r.dr = null; P.ver = ""; if(!r.act){ TASKS = TASKS.filter(function(x){ return x!==r; }); saveState(); return A.go("spec"); } saveState(); return A.render(); }
  }, true);
  document.addEventListener("input", function(e){ if(e.target.id==="pm-q"){ P.q = e.target.value; E("#pm-l").innerHTML = mcList(); } if(e.target.id==="sp-q"){ P.sq = e.target.value; E("#sp-l").innerHTML = spList(); } });
  // pilih no material yang sudah ada: ukurannya terisi sendiri
  document.addEventListener("change", function(e){ var k = e.target.getAttribute && e.target.getAttribute("data-pf"), b = (k==="ktn" || k==="plt") && KQC.BY[e.target.value.trim()], o; if(!b || !P.ed) return; o = k==="ktn" && b.jenis==="karton" ? { box:b.box, kp:b.p, kl:b.l, kt:b.t } : k==="plt" && b.jenis==="plastik" ? { plw:b.lebar, plc:b.pot, plm:b.mic } : {}; Object.keys(o).forEach(function(n){ var i = E('[data-pf="'+n+'"]'); if(i) i.value = String(o[n]).replace(".", ","); }); });
  document.addEventListener("keydown", function(e){ if(e.key!=="Enter") return; var t = e.target; if(t.id==="p-code" && t.value.trim()){ var v = t.value; t.value = ""; scan(v); } if(t.id==="pm-q" && cariMesin(t.value)) goM(t.value); });
  return { init:function(a){ A = a; load(); sambung(); }, load:load, view:view, after:after, items:items, viewItem:viewItem, demo:demo };
})();
