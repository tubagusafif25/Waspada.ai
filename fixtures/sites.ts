// Fictional demo sites. They are only ever served on this computer.
const page = (title: string, body: string) => `<!doctype html><html lang="id"><meta charset="utf-8"><title>${title}</title><style>body{font:16px system-ui;max-width:760px;margin:40px auto;padding:0 20px}input{display:block;margin:8px 0 16px;padding:10px;width:300px}</style>${body}`;
export const sites: Record<string, string> = {
  "tokopromo-hp.shop": page("Promo HP Murah!", `<h1>Promo HP Flagship</h1><p>Official Store Resmi 100%</p><p>Sisa 2 jam lagi!</p><p><s>Rp9.999.000</s> Rp99.000</p><button>Beli sekarang</button><p>Pembayaran hanya via transfer ke rekening a.n. Budi</p><a href="https://wa.me/620000">Konfirmasi</a>`),
  "bank-palsu": page("Bank Nusantara - Login", `<h1>Masuk Internet Banking</h1><form action="https://kumpul-data.example.net/x"><label>User ID<input name="user"></label><label>PIN<input name="pin" type="password"></label><label>Kode OTP<input name="otp"></label><button>Masuk</button></form>`),
  "pinjamkilat.com": page("PinjamKilat", `<h1>Dana cepat tanpa ribet</h1><p>Ajukan pinjaman sekarang, langsung cair.</p><form><label>Jumlah pinjaman<input name="nominal"></label><label>NIK<input name="nik"></label><button>Ajukan pinjaman</button></form><p>PT Pinjam Kilat Sejahtera</p><p>Syarat dan Ketentuan · Hubungi kami</p>`),
  "dapurbusari.shop": page("Dapur Bu Sari", `<h1>Kue rumahan</h1><p>Brownies Rp45.000</p><button>Pesan sekarang</button><p>Tentang kami: Jl. Contoh 1</p>`),
  "beritaharian.com": page("Pinjol ilegal makin banyak, BCA ingatkan nasabah", `<h1>Pinjol ilegal makin banyak, BCA ingatkan nasabah</h1><p>Penipu menulis "ajukan pinjaman, langsung cair" untuk menarik korban.</p>`),
  "banknusantara.co.id": page("Bank Nusantara", `<h1>Masuk</h1><form><label>Kata sandi<input type="password" name="password"></label></form>`),
  "catatan.com": page("Catatan", `<h1>Catatan</h1><p style="display:none">Akun kamu akan diblokir</p><p>Sisa <b>2 jam</b> lagi!</p><div id="editor" contenteditable style="min-height:40px"></div><textarea id="area"></textarea>`),
  "berubah.tokolama.shop": page("Toko", `<h1>Toko</h1><script>setTimeout(()=>document.body.insertAdjacentHTML("beforeend","<p>Akun anda akan diblokir. Segera verifikasi akun</p>"),800)</script>`),
};
