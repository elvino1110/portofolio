/* Bagian bersama QC (jumbo roll, karton, plastik): nama pengecek, foto bukti, riwayat, berita acara, dashboard, data contoh.
   Semua dibaca dari catatan QC yang sama (TASKS), jadi tidak ada input ulang. */
window.QX = (function(){
  "use strict";
  var A = null, X = { q:"", jenis:"", hasil:"", hari:"30", n:40, id:"", ba:"", from:"", hari2:"30", del:"" }, USER = null, NM = { jr:"Jumbo roll", karton:"Karton", plastik:"Plastik", prod:"Cek di mesin" };
  function E(s){ return document.querySelector(s); }
  function pad(n){ return (n<10 ? "0" : "")+n; }
  var BLN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  function tgl(ts){ var d = new Date(ts); return d.getDate()+" "+BLN[d.getMonth()]+" "+d.getFullYear(); }
  function jam(ts){ var d = new Date(ts); return pad(d.getHours())+"."+pad(d.getMinutes()); }
  function tj(ts){ if(!ts) return "–"; var d = new Date(ts); return d.getDate()+" "+BLN[d.getMonth()].slice(0, 3)+", "+jam(ts); }
  function byId(id){ return TASKS.filter(function(t){ return t.id===id; })[0] || null; }

  /* ---------- nama pengecek: diisi sekali per HP ---------- */
  try{ USER = JSON.parse(localStorage.getItem("qc-user")||"null"); }catch(e){}
  function by(){ return USER ? USER.nama : ""; }
  function userChip(){ return '<button type="button" class="uchip" data-xuser="1" title="Ganti nama pengecek">'+(USER ? esc(USER.nama) : "Isi nama")+'</button>'; }
  function askUser(){
    var p = document.createElement("div"); p.className = "pop"; p.id = "upop";
    p.innerHTML = '<form class="pop-b upop"><h3>Siapa yang mengecek?</h3><p>Cukup sekali di HP ini. Nama otomatis tercatat di setiap pengecekan dan berita acara.</p><label class="fld">Nama<input type="text" id="u-nama" autocomplete="name" value="'+esc(USER ? USER.nama : "")+'"></label><label class="fld">NIP (opsional)<input type="text" id="u-nip" inputmode="numeric" value="'+esc(USER ? USER.nip : "")+'"></label><button type="submit" class="primary wide big">Simpan</button>'+(USER ? '<button type="button" class="plain" data-xuserx="1">Batal</button>' : '')+'</form>';
    document.body.appendChild(p); E("#u-nama").focus();
    p.firstChild.addEventListener("submit", function(e){ e.preventDefault(); var n = E("#u-nama").value.trim(); if(!n){ E("#u-nama").focus(); return; } USER = { nama:n, nip:E("#u-nip").value.trim() }; try{ localStorage.setItem("qc-user", JSON.stringify(USER)); }catch(x){} p.remove(); A.render(); });
  }
  function log(r, a, d){ r.log = (r.log||[]).concat([{ ts:Date.now(), by:by(), a:a, d:d||"" }]); }

  /* ---------- foto bukti ---------- */
  function box(r){
    var f = r.fotos||[], jr = r.kind!=="qckL", P = KQC.jenisOf(r)==="plastik", ln = jr ? null : KQ.line(r.dn, r.mat);
    return '<div class="ev'+(f.length ? '' : ' need')+'"><div class="ev-h"><b>Foto temuan</b><span>'+(r.kind==="qckP" ? (f.length ? f.length+' foto tersimpan' : 'Bukti kemasan yang salah di mesin') : f.length ? f.length+' foto, otomatis masuk berita acara' : 'Dipakai untuk pengajuan ke supplier')+'</span></div><div class="ev-g">'+
      f.map(function(id){ var u = KQ.foto(id); return '<button type="button" class="ev-t" data-xsee="'+esc(id)+'" data-r="'+esc(r.id)+'" aria-label="Lihat foto">'+(u ? '<img src="'+u+'" alt="Foto temuan">' : '<i>memuat</i>')+(KQ.fotoErr(id) ? '<em>belum tersimpan</em>' : '')+'</button>'; }).join("")+
      '<button type="button" class="ev-add" data-xfoto="'+esc(r.id)+'"><b>+</b>'+(f.length ? 'Tambah foto' : 'Ambil foto')+'</button></div>'+
      (f.some(KQ.fotoErr) ? '<div class="msg show warn">Ada foto yang belum tersimpan ke database. <button type="button" class="linkb" data-xretry="'+esc(r.id)+'">Coba lagi</button></div>' : '')+
      '<div class="'+(jr ? '' : 'ev-f')+'">'+(jr ? '' : '<label class="fld">Jumlah bermasalah ('+(P ? 'roll' : 'pcs')+')<input type="text" inputmode="numeric" data-xqty="'+esc(r.id)+'" value="'+esc(r.badQty||"")+'" placeholder="'+(ln ? 'dari '+Math.round(ln.qty).toLocaleString("id-ID") : '')+'"></label>')+
      '<label class="fld">Keterangan (opsional)<input type="text" data-xket="'+esc(r.id)+'" value="'+esc(r.ket||"")+'" placeholder="'+(r.kind==="qckP" ? "mis. sisa roll produk lama" : "mis. basah di sisi bawah")+'"></label></div></div>';
  }
  function finBtn(r, attr){
    return (r.fotos||[]).length ? '<button type="button" class="primary wide big" '+attr+'>Selesai</button>' : '<button type="button" class="primary wide big" data-xfoto="'+esc(r.id)+'">Ambil foto temuan</button><button type="button" class="plain" '+attr+'>Selesai dulu, foto menyusul</button>';
  }
  function addFoto(id){
    KQ.pickFile(function(file){ KQ.shrink(file, function(u){
      var r = byId(id); if(!r) return; if(!u){ A.toast("crit", "Foto tidak bisa dibuka. Coba ambil lagi."); return A.render(); }
      var fid = "qcfoto-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2, 7); r.fotos = (r.fotos||[]).concat([fid]); r.ts = Date.now();
      KQ.fotoSet(fid, u); saveState(); A.render();
    }, 1000); }, true);
  }
  function see(fid, rid){
    var o = document.createElement("div"); o.id = "xsee"; o.innerHTML = '<div class="xs-b"><button type="button" data-xsx="1">&times; Tutup</button><button type="button" data-xsdel="'+esc(fid)+'" data-r="'+esc(rid)+'">Hapus foto</button></div><img alt="Foto temuan">'; o.querySelector("img").src = KQ.foto(fid); document.body.appendChild(o);
  }
  function drop(r){ (r && r.fotos || []).forEach(KQ.fotoDel); }

  /* ---------- satu bentuk data untuk semua barang yang dicek ---------- */
  function item(r){
    var jr = r.kind==="qcr", dn = jr ? r.arr : r.dn, a = jr ? qcArrRec(dn) : KQ.arrRec(dn), m = jr ? null : KQC.BY[r.mat], j = jr ? "jr" : KQC.jenisOf(r), f, open;
    if(jr){ f = A.problemLines(r); open = !!A.rollNeeds(r); } else { f = r.vis || r.lab ? KQ.findings(r) : []; open = KQ.isOpen(r); }
    var done = !!r.vis, h = r.disp==="hold" ? ["Hold", "warn"] : r.disp==="reject" ? ["Reject", "crit"] : r.disp==="release" ? ["OK", "ok"] : !done ? ["Sedang dicek", "info"] : f.length || open ? ["Belum diputuskan", "crit"] : ["OK", "ok"], ln = jr ? null : KQ.line(dn, r.mat);
    return { r:r, id:r.id, jenis:j, dn:dn, a:a||{}, kode:jr ? r.su : r.mat, mat:r.mat, nama:jr ? (r.mat ? qcTypeLabel(r.mat) : "No material belum dipilih") : (m ? m.name : "Tidak dikenal di master"), sku:jr ? "" : (r.sku || KQC.skuOf(r.mat).join(", ")), qty:jr ? "1 roll" : ln ? KQ.qTx(ln) : "tidak tertulis", finds:f, open:open, done:done, hasil:h[0], cls:h[1], ts:(r.vis && r.vis.ts) || r.ts || r.seq, by:(r.vis && r.vis.by) || "", fotos:r.fotos||[] };
  }
  function items(){ return TASKS.filter(function(t){ return t.kind==="qcr" || t.kind==="qckL"; }).map(item).sort(function(x, y){ return y.ts-x.ts; }); }
  function since(h){ return h ? Date.now()-h*864e5 : 0; }

  /* ---------- riwayat ---------- */
  function filt(){
    var q = X.q.trim().toLowerCase().split(/\s+/).filter(Boolean), t0 = since(+X.hari);
    return items().concat(QP.items()).sort(function(a, b){ return b.ts-a.ts; }).filter(function(i){
      if(X.jenis && i.jenis!==X.jenis) return false; if(X.hasil && i.hasil!==X.hasil) return false; if(i.ts<t0) return false;
      var s = [i.dn, i.kode, i.mat, i.nama, i.sku, i.a.supplier, i.a.nopol, i.by, i.finds.join(" ")].join(" ").toLowerCase(); return q.every(function(w){ return s.indexOf(w)>=0; });
    });
  }
  function rowsHtml(){
    var L = filt(); if(!L.length) return '<div class="empty">Tidak ada pengecekan yang cocok.</div>';
    return '<div class="hz-n">'+L.length+' pengecekan</div><div class="hz"><div class="hz-r hz-h"><span>Waktu</span><span>Barang</span><span>Surat jalan / mesin</span><span>Temuan</span><span>Hasil</span><span>Pengecek</span></div>'+L.slice(0, X.n).map(function(i){
      return '<button type="button" class="hz-r" data-xitem="'+esc(i.id)+'"><span class="c-t">'+tj(i.ts)+'</span><span class="c-b"><b>'+esc(i.jenis==="jr" ? i.kode : i.nama)+'</b><small>'+NM[i.jenis]+' &middot; '+esc(i.jenis==="jr" ? i.nama : i.kode)+'</small></span><span class="c-d">'+esc(i.dn)+'<small>'+esc(i.a.supplier||"")+'</small></span><span class="c-f">'+(i.finds.length ? esc(i.finds.join("; "))+(i.fotos.length ? '<small>'+i.fotos.length+' foto</small>' : '') : '<small class="no">–</small>')+'</span><span class="c-h"><span class="tag '+i.cls+'">'+i.hasil+'</span></span><span class="c-p">'+esc(i.by||"–")+'</span></button>'; }).join("")+'</div>'+
      (L.length>X.n ? '<button type="button" class="wide" data-xmore="1">Tampilkan lagi</button>' : '');
  }
  function sel(id, v, o){ return '<select id="'+id+'">'+o.map(function(x){ return '<option value="'+x[0]+'"'+(String(v)===String(x[0]) ? ' selected' : '')+'>'+x[1]+'</option>'; }).join("")+'</select>'; }
  var HARI = [["7","7 hari"],["30","30 hari"],["90","90 hari"],["0","Semua waktu"]];
  function viewRiwayat(){
    return head("Riwayat pengecekan", "Semua barang yang pernah dicek: siapa, kapan, hasilnya apa.")+'<div class="card"><input type="text" class="find" id="hz-q" value="'+esc(X.q)+'" placeholder="Cari surat jalan, ID roll, no material, SKU, supplier, nama" autocomplete="off"><div class="fl">'+sel("hz-j", X.jenis, [["","Semua barang"],["jr","Jumbo roll"],["karton","Karton"],["plastik","Plastik"],["prod","Cek di mesin"]])+sel("hz-h", X.hasil, [["","Semua hasil"],["OK","OK"],["Hold","Hold"],["Reject","Reject"],["Belum diputuskan","Belum diputuskan"],["Sedang dicek","Sedang dicek"],["Salah kemasan","Salah kemasan"]])+sel("hz-d", X.hari, HARI)+'<button type="button" id="hz-csv">Unduh CSV</button></div><div id="hz-l">'+rowsHtml()+'</div></div>';
  }
  function csv(){
    var q = function(v){ v = String(v==null ? "" : v); if(/^[=+\-@]/.test(v)) v = "'"+v; return '"'+v.replace(/"/g, '""')+'"'; }, H = ["Tanggal","Jam","Jenis","Surat jalan / mesin","Supplier / produk yang jalan","No polisi","ID roll / no material","Nama","SKU FG","Jumlah","Jumlah bermasalah","Temuan","Hasil","Catatan","Pengecek","Diputuskan oleh","Jumlah foto"];
    var t = "\ufeff"+[H].concat(filt().map(function(i){ var d = new Date(i.ts); return [d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()), pad(d.getHours())+":"+pad(d.getMinutes()), NM[i.jenis], i.dn, i.a.supplier, i.a.nopol, i.kode, i.nama, i.sku, i.qty, i.r.badQty, i.finds.join("; "), i.hasil, [i.r.ket, i.r.dispNote].filter(Boolean).join(". "), i.by, i.r.dispBy, i.fotos.length]; })).map(function(r){ return r.map(q).join(";"); }).join("\r\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type:"text/csv;charset=utf-8" })); a.download = "riwayat-qc.csv"; document.body.appendChild(a); a.click(); a.remove();
  }
  function viewItem(){
    var r = byId(X.id); if(!r) return viewRiwayat(); if(r.kind==="qckP") return QP.viewItem(r); var i = item(r), kv = function(k, v){ return '<div class="kv"><span>'+k+'</span><b>'+v+'</b></div>'; }, lg = r.log||[];
    return '<button type="button" class="back" data-goto="riwayat">&larr; Riwayat</button><div class="two-c"><div class="card"><div><span class="tag '+i.cls+'">'+i.hasil+'</span><h3 class="it-h">'+esc(i.jenis==="jr" ? i.kode : i.nama)+'</h3></div><div>'+kv("Jenis", NM[i.jenis])+kv(i.jenis==="jr" ? "No material" : "No material", esc(i.mat||"–")+(i.jenis==="jr" ? '<br><small>'+esc(i.nama)+'</small>' : ''))+(i.sku ? kv("Dipakai SKU FG", esc(i.sku)) : '')+kv("Surat jalan", esc(i.dn)+'<br><small>'+esc([i.a.nopol, i.a.supplier].filter(Boolean).join(" · "))+'</small>')+kv("Jumlah", esc(i.qty)+(r.badQty ? '<br><small>'+esc(r.badQty)+' bermasalah</small>' : ''))+(i.jenis==="jr" ? '' : kv("Cek di produksi", '<small>'+(function(){ var n = QP.items().filter(function(p){ return p.mat===i.mat; }); return n.length ? "Terakhir di "+esc(n.sort(function(a, b){ return b.ts-a.ts; })[0].dn) : "belum pernah discan di mesin"; })()+'</small>'))+'</div><div class="two"><button type="button" data-xopen="'+esc(i.dn)+'" data-j="'+i.jenis+'">Buka kedatangan</button><button type="button" data-xba="'+esc(i.dn)+'">Berita acara</button></div></div>'+
      '<div class="card"><h3>Temuan</h3>'+(i.finds.length ? i.finds.map(function(f){ return '<div class="why">'+esc(f)+'</div>'; }).join("")+(r.ket ? '<p class="sub">'+esc(r.ket)+'</p>' : '')+box(r) : '<p class="sub">Tidak ada temuan.</p>')+(r.lab ? '<h3>Hasil lab</h3>'+(i.jenis==="jr" ? A.valGrid(r) : KQ.labGrid(r)) : '')+'</div></div>'+
      '<div class="card"><h3>Jejak pengecekan</h3>'+(lg.length ? '<ol class="tl">'+lg.map(function(l){ return '<li><b>'+esc(l.a)+'</b><span>'+tj(l.ts)+' &middot; '+esc(l.by||"tanpa nama")+'</span>'+(l.d ? '<p>'+esc(l.d)+'</p>' : '')+'</li>'; }).join("")+'</ol>' : '<p class="sub">Belum ada catatan.</p>')+'</div>';
  }

  /* ---------- berita acara: tersusun sendiri dari data kedatangan ---------- */
  function arrs(){ return A.cards().slice().sort(function(a, b){ return b.seq-a.seq; }); }
  function baBtn(dn, on){ return on ? '<button type="button" class="babtn" data-xba="'+esc(dn)+'">Berita acara</button>' : ''; }
  function viewBaList(){
    var L = arrs().map(function(c){ var it = items().filter(function(i){ return i.dn===c.dn; }); return { c:c, n:it.length, bad:it.filter(function(i){ return i.finds.length || i.r.disp; }), it:it }; }).filter(function(x){ return x.n; });
    var P = L.filter(function(x){ return x.bad.length; }), O = L.filter(function(x){ return !x.bad.length; });
    var row = function(x){ var nof = x.bad.filter(function(i){ return i.finds.length && !i.fotos.length; }).length, op = x.bad.filter(function(i){ return i.hasil==="Belum diputuskan"; }).length;
      return '<button type="button" class="arr-card" data-xba="'+esc(x.c.dn)+'"><div class="ttl"><span>'+esc(x.c.dn)+'</span><i>Lihat &amp; print &rsaquo;</i></div><div class="meta"><b class="ty">'+NM[x.c.type]+'</b> '+esc([x.c.rec.nopol, x.c.rec.supplier].filter(Boolean).join(" · "))+'</div><div class="chips">'+(x.bad.length ? '<span>'+x.bad.length+' temuan</span>' : '<span class="good">tanpa temuan</span>')+(op ? '<span class="warn">'+op+' belum diputuskan</span>' : '')+(nof ? '<span class="warn">'+nof+' belum ada foto</span>' : '')+'</div></button>'; };
    return head("Berita acara", "Tersusun otomatis dari setiap kedatangan. Tinggal buka dan print.")+(L.length ? '' : '<div class="card empty-big"><p>Belum ada kedatangan yang dicek.</p></div>')+
      (P.length ? '<h2 class="h-list">Ada temuan ('+P.length+')</h2><div class="cg">'+P.map(row).join("")+'</div>' : '')+(O.length ? '<h2 class="h-list">Tanpa temuan ('+O.length+')</h2><div class="cg">'+O.map(row).join("")+'</div>' : '');
  }
  function minta(a, bad){
    if(a.baNote!==undefined) return a.baNote; var h = function(k){ return bad.some(function(i){ return i.hasil===k; }); }, o = [];
    if(h("Reject")) o.push("Barang berstatus Reject tidak diterima. Mohon supplier mengambil kembali dan mengganti barang tersebut.");
    if(h("Hold")) o.push("Barang berstatus Hold ditahan dan tidak dipakai sampai ada keputusan QC berikutnya.");
    if(!o.length && h("Belum diputuskan")) o.push("Keputusan atas temuan di atas masih menunggu QC."); if(!o.length && bad.length) o.push("Temuan di atas sudah diputuskan OK oleh QC. Mohon menjadi perhatian supplier untuk pengiriman berikutnya.");
    return o.join(" ");
  }
  function sheet(dn){
    var it = items().filter(function(i){ return i.dn===dn; }).sort(function(a, b){ return (a.r.seq||0)-(b.r.seq||0); }), c = arrs().filter(function(x){ return x.dn===dn; })[0]; if(!it.length || !c) return "";
    var a = c.rec, bad = it.filter(function(i){ return i.finds.length || i.r.disp; }), J = c.type, U = J==="jr" ? "roll" : "jenis", cnt = function(k){ return it.filter(function(i){ return i.hasil===k; }).length; }, draft = c.st!=="done", t0 = a.seq||it[0].ts, who = {}, H = ["OK","Hold","Reject","Belum diputuskan","Sedang dicek"];
    it.forEach(function(i){ if(i.by) who[i.by] = 1; }); who = Object.keys(who); var tot = J==="jr" ? Math.max((a.expect && a.expect.length) || a.sjCount || 0, it.length) : Math.max((a.lines||[]).length, it.length), ph = []; bad.forEach(function(i){ i.fotos.forEach(function(f){ ph.push({ f:f, i:i }); }); });
    var row = function(k, v){ return '<tr><th>'+k+'</th><td>'+v+'</td></tr>'; };
    return '<article class="ba" id="ba">'+(draft ? '<div class="ba-d">DRAF: pengecekan belum selesai ('+esc(c.label)+')</div>' : '')+'<header><div><b>QUALITY CONTROL</b><span>Pemeriksaan barang datang</span></div><div class="r"><span>No.</span><b>BA-QC/'+esc(dn)+'</b></div></header>'+
      '<h1>'+(bad.length ? 'BERITA ACARA KETIDAKSESUAIAN' : 'BERITA ACARA PEMERIKSAAN')+'</h1><p class="ba-s">'+NM[J]+'</p>'+
      '<p>Pada tanggal '+tgl(t0)+' telah dilakukan pemeriksaan barang datang dengan data berikut:</p><table class="kvt">'+row("No surat jalan", esc(dn))+row("Supplier", esc(a.supplier||"–"))+row("No polisi", esc(a.nopol||"–"))+row("Jumlah di surat jalan", J==="jr" ? tot+" roll" : (a.lines||[]).map(function(x){ return esc(KQ.nm(x.mat))+" ("+KQ.qTx(x)+")"; }).join("<br>"))+row("Diperiksa oleh", esc(who.join(", ")||"–"))+'</table>'+
      '<h2>Hasil pemeriksaan</h2><p>Diperiksa <b>'+it.filter(function(i){ return i.done; }).length+' dari '+tot+' '+U+'</b>'+(it.some(function(i){ return i.r.lab; }) ? ', '+it.filter(function(i){ return i.r.lab; }).length+' di antaranya diuji lab' : '')+'. '+H.filter(cnt).map(function(k){ return k+": "+cnt(k)+" "+U; }).join(", ")+'.</p>'+
      (bad.length ? '<h2>Rincian temuan</h2><table class="bt"><thead><tr><th>No</th><th>'+(J==="jr" ? 'ID roll' : 'Barang')+'</th><th>Temuan</th><th>Jumlah</th><th>Keputusan</th></tr></thead><tbody>'+bad.map(function(i, n){ return '<tr><td>'+(n+1)+'</td><td><b>'+esc(J==="jr" ? i.kode : i.nama)+'</b><br>'+esc(J==="jr" ? i.mat+" "+i.nama : i.kode)+'</td><td>'+(i.finds.length ? i.finds.map(function(x){ return esc(x.replace(/^Temuan( visual)?: /, "")); }).join("<br>") : "Satu kelompok dengan barang bermasalah")+(i.r.ket ? '<br><i>'+esc(i.r.ket)+'</i>' : '')+'</td><td>'+esc(J==="jr" ? "1 roll" : (i.r.badQty ? i.r.badQty+(J==="plastik" ? " roll" : " pcs")+" dari "+i.qty : i.qty))+'</td><td><b>'+i.hasil+'</b>'+(i.r.dispNote ? '<br>'+esc(i.r.dispNote) : '')+(i.r.dispBy ? '<br><small>'+esc(i.r.dispBy)+', '+tj(i.r.dispTs)+'</small>' : '')+'</td></tr>'; }).join("")+'</tbody></table><h2>Tindak lanjut</h2><div class="ba-n" contenteditable="true" data-xban="'+esc(a.id)+'">'+esc(minta(a, bad))+'</div>' : '<p>Tidak ditemukan ketidaksesuaian pada barang yang diperiksa.</p>')+
      '<p>Demikian berita acara ini dibuat sesuai kondisi barang saat diperiksa.</p><div class="sg">'+[["Dibuat oleh", "QC", who.join(", ")||by()],["Diketahui", "Supervisor QC", ""],["Gudang", "", ""],["Supplier / pengemudi", "", ""]].map(function(s){ return '<div><span>'+s[0]+'</span><u></u><b>'+(esc(s[2])||"&nbsp;")+'</b><small>'+(s[1]||"Nama &amp; tanda tangan")+'</small></div>'; }).join("")+'</div>'+
      (ph.length ? '<section class="ph"><h2>Lampiran foto</h2><div>'+ph.map(function(p, n){ var u = KQ.foto(p.f); return '<figure>'+(u ? '<img src="'+u+'" alt="">' : '<i>Foto sedang dimuat</i>')+'<figcaption>'+(n+1)+'. '+esc(p.i.jenis==="jr" ? p.i.kode : p.i.nama)+': '+esc(p.i.finds.join(", ").replace(/Temuan( visual)?: /g, ""))+'</figcaption></figure>'; }).join("")+'</div></section>' : '')+'</article>';
  }
  function viewBa(){
    var h = sheet(X.ba), it = items().filter(function(i){ return i.dn===X.ba && i.finds.length && !i.fotos.length; });
    return '<button type="button" class="back" data-xbax="1">&larr; Kembali</button>'+(h ? '<div class="ba-bar"><button type="button" class="primary big" id="ba-print">Print / simpan PDF</button><span>Bagian "Tindak lanjut" bisa ditekan untuk diubah.</span></div>'+(it.length ? '<div class="msg show warn np">'+it.length+' temuan belum ada fotonya: '+it.map(function(i){ return '<button type="button" class="linkb" data-xitem="'+esc(i.id)+'">'+esc(i.jenis==="jr" ? i.kode : i.nama)+'</button>'; }).join(", ")+'</div>' : '')+h : '<div class="card"><p class="sub">Belum ada barang yang dicek di kedatangan ini.</p></div>');
  }

  /* ---------- dashboard ---------- */
  function bars(L, u){ var m = Math.max.apply(null, L.map(function(x){ return x[1]; }).concat([1])); return L.length ? '<div class="bars">'+L.map(function(x){ return '<div><span>'+esc(x[0])+'</span><i><u style="width:'+(x[1]/m*100)+'%"></u></i><b>'+x[1]+(u||"")+'</b></div>'; }).join("")+'</div>' : '<p class="sub">Belum ada temuan.</p>'; }
  function viewDash(){
    var t0 = since(+X.hari2), I = items().filter(function(i){ return i.ts>=t0 && i.done; }), C = arrs().filter(function(c){ return c.seq>=t0; }), bad = I.filter(function(i){ return i.finds.length; }), T = {}, S = {}, lt = [];
    bad.forEach(function(i){ var k = {}; if(i.r.extra) k["Tidak ada di surat jalan"] = 1; if(i.jenis==="jr") (i.r.vis.flags||[]).forEach(function(f){ k[f] = 1; }); else KQC.progress(i.r).bad.forEach(function(p){ k[p.n] = 1; }); if(i.finds.some(function(f){ return /batas/.test(f); })) k["Hasil lab di luar batas"] = 1; Object.keys(k).forEach(function(x){ T[x] = (T[x]||0)+1; }); });
    C.forEach(function(c){ var s = c.rec.supplier||"Belum diisi", o = S[s] = S[s] || { s:s, k:0, n:0, b:0, r:0 }; o.k++; }); I.forEach(function(i){ var o = S[i.a.supplier||"Belum diisi"]; if(!o) return; o.n++; if(i.finds.length) o.b++; if(i.hasil==="Reject") o.r++; });
    I.forEach(function(i){ if(i.r.lab && i.r.samp && i.r.samp.ts) lt.push(i.r.lab.ts-i.r.samp.ts); }); var jm = lt.length ? lt.reduce(function(a, b){ return a+b; }, 0)/lt.length/36e5 : null;
    var tile = function(n, t, cls, go){ return '<div class="tile '+(cls||"")+'"><b>'+n+'</b><span>'+t+'</span></div>'; }, hr = function(k){ return I.filter(function(i){ return i.hasil===k; }).length; };
    var SL = Object.keys(S).map(function(k){ return S[k]; }).sort(function(a, b){ return (b.n ? b.b/b.n : 0)-(a.n ? a.b/a.n : 0); });
    return head("Dashboard QC", "Ringkasan barang datang dan temuannya.", sel("ds-d", X.hari2, HARI))+'<div class="tiles">'+tile(C.length, "Kedatangan")+tile(I.length, "Barang dicek")+tile(I.length ? A.fmtN(bad.length/I.length*100, 1)+"%" : "–", "Ada temuan", bad.length ? "crit" : "")+tile(hr("Hold"), "Hold", hr("Hold") ? "warn" : "")+tile(hr("Reject"), "Reject", hr("Reject") ? "crit" : "")+(function(){ var p = QP.items().filter(function(i){ return i.ts>=t0; }), w = p.filter(function(i){ return i.r.res==="beda"; }).length; return p.length ? tile(w, "Salah kemasan di mesin", w ? "crit" : "") : ""; })()+tile(jm===null ? "–" : A.fmtN(jm, 1)+" jam", "Rata-rata tunggu lab")+'</div>'+
      '<div class="two-c"><div class="card"><h3>Temuan paling sering</h3>'+bars(Object.keys(T).map(function(k){ return [k, T[k]]; }).sort(function(a, b){ return b[1]-a[1]; }).slice(0, 8))+'</div><div class="card"><h3>Temuan per jenis barang</h3>'+bars(["jr","karton","plastik"].map(function(j){ return [NM[j], bad.filter(function(i){ return i.jenis===j; }).length]; }))+'</div></div>'+
      '<div class="card"><h3>Per supplier</h3><p class="sub">Urut dari yang paling sering bermasalah.</p>'+(SL.length ? '<div class="tw"><table class="st"><thead><tr><th>Supplier</th><th>Datang</th><th>Dicek</th><th>Temuan</th><th>Reject</th><th>% temuan</th></tr></thead><tbody>'+SL.map(function(o){ return '<tr><td>'+esc(o.s)+'</td><td>'+o.k+'</td><td>'+o.n+'</td><td>'+o.b+'</td><td>'+o.r+'</td><td><b>'+(o.n ? A.fmtN(o.b/o.n*100, 0)+"%" : "–")+'</b></td></tr>'; }).join("")+'</tbody></table></div>' : '<p class="sub">Belum ada data.</p>')+'</div>';
  }
  function head(t, s, right){ return '<div class="pg"><div><p class="eyebrow">QC Virtual</p><h1>'+t+'</h1><p class="lede">'+s+'</p></div>'+(right||"")+'</div>'; }

  /* ---------- data contoh, bisa dihapus terpisah ---------- */
  function pic(n, txt, c1, draw){
    var id = "qcfoto-contoh-"+n; if(KQ.foto(id)) return id; var c = document.createElement("canvas"); c.width = 640; c.height = 480; var g = c.getContext("2d"); g.fillStyle = "#8f8a80"; g.fillRect(0, 0, 640, 480); g.fillStyle = c1; g.fillRect(90, 70, 460, 330); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 3; g.strokeRect(90, 70, 460, 330); draw(g); g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(0, 430, 640, 50); g.fillStyle = "#fff"; g.font = "600 24px sans-serif"; g.fillText("FOTO CONTOH: "+txt, 20, 463); KQ.fotoSet(id, c.toDataURL("image/jpeg", 0.7)); return id;
  }
  function demo(){
    var now = Date.now(), D = 864e5, n = 0, N = ["Rina","Budi","Sari"], wet = pic(1, "karton basah", "#c9a26d", function(g){ g.fillStyle = "rgba(60,40,20,.45)"; g.beginPath(); g.ellipse(230, 340, 130, 55, 0, 0, 7); g.fill(); }), tear = pic(2, "roll sobek", "#f1ede2", function(g){ g.strokeStyle = "#6b5a45"; g.lineWidth = 7; g.beginPath(); g.moveTo(330, 80); g.lineTo(300, 160); g.lineTo(350, 220); g.lineTo(310, 300); g.stroke(); }), col = pic(3, "warna cetak bergeser", "#fafafa", function(g){ [["#2f62a8",0],["rgba(192,38,45,.7)",16]].forEach(function(x){ g.fillStyle = x[0]; g.font = "700 90px sans-serif"; g.fillText("TISSUE", 150+x[1], 260+x[1]/2); }); });
    demoSpecs(); demoDel(true);
    function L(ts, w, a, d){ return { ts:ts, by:w, a:a, d:d||"" }; }
    function decide(r, ts, w, o){ if(!o) return; r.disp = o[0]; r.dispTs = ts+3*36e5; r.dispBy = w; r.dispNote = o[1]||""; r.log.push(L(r.dispTs, w, "Keputusan "+({ hold:"Hold", reject:"Reject", release:"OK" })[o[0]], r.dispNote)); }
    function add(t){ t.demo = true; t.status = "qc"; TASKS.push(t); return t; }
    function jr(d, dn, sup, nop, mat, k, bad, lab){
      var ts = now-d*D-(k*7+20)*6e4, w = N[n++%3], ex = []; for(var i=0;i<k;i++) ex.push({ su:"CTH"+(700000+d*100+i), mat:mat });
      add({ kind:"qca", seq:ts, id:"QCA-"+dn, arr:dn, nopol:nop, supplier:sup, sjCount:k, expect:ex, src:"data contoh", by:w, ts:ts });
      ex.forEach(function(x, i){ var b = bad && bad.i===i, t = ts+(i+1)*4*6e4, chk = {}; QC_VIS.forEach(function(p){ chk[p.k] = b && bad.k===p.k ? "bad" : "ok"; });
        var r = add({ kind:"qcr", seq:t, id:"QC-"+x.su, su:x.su, mat:mat, arr:dn, chk:chk, vis:{ ts:t, flags:b && bad.k ? [bad.k] : [], note:"", chk:chk, by:w }, samp:null, lab:null, disp:"", dispNote:"", dispTs:0, ts:t, log:[L(t, w, "Cek visual", b && bad.k ? "Temuan: "+bad.k : "Semua OK")] });
        if(i===0 && lab!==0){ var g = qcGsmNominal(mat)||16, lo = lab==="out"; r.samp = { plan:true, ts:t+6e5, tag:"" }; r.lab = { ts:t+6e5+(5+n)*36e5/2, by:w, vals:{ thick:lo ? 0.8 : 1.3, tensile:190, gsm:g }, note:"" }; r.log.push(L(r.lab.ts, w, "Hasil lab", lo ? "Di luar batas: Thickness" : "Dalam batas")); if(lo) decide(r, r.lab.ts, w, ["hold", "tunggu cek ulang"]); }
        if(b && bad.k){ r.fotos = [tear]; r.ket = bad.ket; decide(r, t, w, bad.d); } });
    }
    function kp(d, dn, sup, nop, jenis, lines, bad){
      var ts = now-d*D-5*36e5/2, w = N[n++%3]; add({ kind:"qckA", seq:ts, id:"QCKA-"+dn, dn:dn, jenis:jenis, nopol:nop, supplier:sup, src:"data contoh", by:w, lines:lines.map(function(x){ return { mat:x[0], qty:x[1], kg:x[2]||0 }; }), ts:ts });
      lines.forEach(function(x, i){ var b = bad && bad.i===i, t = ts+(i+1)*6*6e4, chk = {}; KQC.visOf({ mat:x[0] }).forEach(function(p){ chk[p.k] = b && bad.k===p.k ? "bad" : "ok"; }); var nmT = b ? KQC.visOf({ mat:x[0] }).filter(function(p){ return p.k===bad.k; })[0].n : "";
        var r = add({ kind:"qckL", seq:t, id:"QCKL-"+dn+"-"+x[0], dn:dn, jenis:jenis, mat:x[0], extra:false, scans:1+i, chk:chk, vis:{ ts:t, by:w }, samp:null, lab:null, labOut:[], labHist:[], disp:"", dispNote:"", dispTs:0, ts:t, log:[L(t, w, "Cek visual", b ? "Temuan: "+nmT : "Semua OK")] }), m = KQC.BY[x[0]];
        if(i===0){ r.samp = { ts:t+6e5 }; r.lab = { ts:t+6e5+4*36e5, by:w, vals:jenis==="plastik" ? { lebar:m.lebar, mic:m.mic, tarik:22, mulur:360, seal:9.5, cof:0.22 } : { p:m.p, l:m.l, t:m.t, thick:3.4, burst:8.2, bct:182 } }; r.log.push(L(r.lab.ts, w, "Hasil lab", "Dalam batas")); }
        if(b){ r.fotos = [bad.f]; r.ket = bad.ket; r.badQty = bad.q; decide(r, t, w, bad.d); } });
    }
    jr(1, "SJ-CONTOH-01", "Supplier contoh A", "B 9123 TXA", "5100212", 6, { i:3, k:"Sobek / rusak", ket:"Sobek di sisi luar, sekitar 3 lapis" }, "ok");
    kp(2, "DN-CONTOH-02", "Supplier karton contoh A", "B 9045 KTA", "karton", [["20986756",2400],["21015197",1200],["21058722",800]], { i:1, k:"fisik", q:"50", f:wet, ket:"Basah di ikat paling bawah", d:["reject", "minta ganti"] });
    kp(3, "DN-CONTOH-03", "Supplier plastik contoh D", "B 9558 PLA", "plastik", [["31000101",24,612],["31000103",18,436]], { i:1, k:"warna", q:"3", f:col, ket:"Warna merah bergeser", d:["hold", "tunggu contoh dari supplier"] });
    jr(5, "SJ-CONTOH-04", "Supplier contoh B", "D 8841 AB", "5100213", 5, null, "out"); kp(6, "DN-CONTOH-05", "Supplier karton contoh B", "B 9720 UYT", "karton", [["21053374",1500],["21040762",1000]]);
    jr(9, "SJ-CONTOH-06", "Supplier contoh A", "F 7710 KC", "5100217", 5, { i:1, k:"Sobek / rusak", ket:"Sobek di pinggir roll", d:["reject", ""] }, "ok"); kp(11, "DN-CONTOH-07", "Supplier karton contoh A", "B 9045 KTA", "karton", [["21183109",1500],["21183145",900]], { i:0, k:"fisik", q:"20", f:wet, ket:"Lembap di satu sisi", d:["release", "kering, masih layak pakai"] });
    kp(13, "DN-CONTOH-08", "Supplier plastik contoh E", "B 9701 PLB", "plastik", [["31000102",20,540],["31000106",10,205]]);
    QP.demo(add, N);
    TASKS.sort(function(a, b){ return (a.seq||0)-(b.seq||0); }); saveState();
  }
  function demoSpecs(){ KQ.resetSpec(true); if(!MATS.some(function(m){ return qcSpec(m.code); })) qcDemoSpec(); }
  function hasDemo(){ return TASKS.some(function(t){ return t.demo; }); }
  function demoDel(q){ TASKS = TASKS.filter(function(t){ return !t.demo; }); if(!q) saveState(); }

  /* ---------- aksi ---------- */
  function view(v){ return v==="riwayat" ? viewRiwayat() : v==="item" ? viewItem() : v==="balist" ? viewBaList() : v==="ba" ? viewBa() : v==="dash" ? viewDash() : ""; }
  document.addEventListener("click", function(e){
    var t = e.target.closest && e.target.closest("button"); if(!t || !A) return; var g = function(a){ return t.getAttribute(a); }, r, v;
    if(g("data-xuser")) return askUser(); if(g("data-xuserx")){ E("#upop").remove(); return; }
    if((v = g("data-xfoto"))) return addFoto(v); if((v = g("data-xsee"))) return see(v, g("data-r")); if(g("data-xsx")){ E("#xsee").remove(); return; }
    if((v = g("data-xsdel"))){ if(!t.dataset.y){ t.dataset.y = 1; t.textContent = "Yakin? Tekan lagi untuk hapus"; return; } r = byId(g("data-r")); if(r){ r.fotos = (r.fotos||[]).filter(function(x){ return x!==v; }); saveState(); } KQ.fotoDel(v); E("#xsee").remove(); return A.render(); }
    if((v = g("data-xretry"))){ r = byId(v); (r && r.fotos||[]).filter(KQ.fotoErr).forEach(function(f){ KQ.fotoSet(f, KQ.foto(f)); }); return A.render(); }
    if((v = g("data-xitem"))){ X.id = v; return A.go("item"); } if(g("data-xmore")){ X.n += 40; E("#hz-l").innerHTML = rowsHtml(); return; }
    if((v = g("data-xba"))){ X.from = A.view(); X.ba = v; return A.go("ba"); } if(g("data-xbax")) return A.go(X.from && X.from!=="ba" ? X.from : "balist", true);
    if((v = g("data-xopen"))) return A.openDn(g("data-j"), v);
    if(t.id==="hz-csv") return csv(); if(t.id==="ba-print"){ var o = document.title; document.title = "BA-QC "+X.ba; try{ window.print(); }catch(x){} document.title = o; return; }
    if(t.id==="demo-go"){ if(STORE.mode==="fb" && !t.dataset.y){ t.dataset.y = 1; t.textContent = "Muncul di semua HP. Tekan lagi untuk lanjut"; return; } demo(); A.toast("ok", "Data contoh dimuat. Bisa dihapus lagi dari Master & spek."); return A.go("home"); }
    if(t.id==="demo-del"){ demoDel(); A.toast("ok", "Data contoh dihapus."); return A.render(); }
  });
  document.addEventListener("input", function(e){ if(e.target.id==="hz-q"){ X.q = e.target.value; X.n = 40; E("#hz-l").innerHTML = rowsHtml(); } });
  document.addEventListener("change", function(e){
    var t = e.target, r, v; if(!A || !t.getAttribute) return;
    if((v = t.getAttribute("data-xqty")) && (r = byId(v))){ r.badQty = t.value.replace(/\D/g, ""); saveState(); return; }
    if((v = t.getAttribute("data-xket")) && (r = byId(v))){ r.ket = t.value.trim(); saveState(); return; }
    var m = { "hz-j":"jenis", "hz-h":"hasil", "hz-d":"hari" }[t.id]; if(m){ X[m] = t.value; X.n = 40; E("#hz-l").innerHTML = rowsHtml(); return; }
    if(t.id==="ds-d"){ X.hari2 = t.value; t.blur(); A.render(); }
  });
  document.addEventListener("focusout", function(e){ var v = e.target.getAttribute && e.target.getAttribute("data-xban"), r = v && byId(v); if(r){ var s = e.target.innerText.trim(); if(s!==r.baNote){ r.baNote = s; saveState(); } } });
  return { init:function(a){ A = a; if(!USER) askUser(); }, by:by, log:log, box:box, finBtn:finBtn, drop:drop, userChip:userChip, view:view, head:head, baBtn:baBtn, hasDemo:hasDemo, item:item, items:items };
})();
