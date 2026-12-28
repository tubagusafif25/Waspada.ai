// Fictional names for the demo sites. Dates move with today so "3 hari lalu" stays true.
const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
export const testData = () => ({
  brands: [{ name: "Bank Nusantara", tokens: ["banknusantara"], domains: ["banknusantara.co.id"] }],
  ojk: { as_of: "30 November 2026", checked_on: day(1), entries: [{ name: "PT Dana Contoh Berizin", domains: ["danacontoh.co.id"] }] },
  pasti: { as_of: "30 November 2026", checked_on: day(1), entries: [{ name: "Cair Kilat Ilegal", domains: ["cairkilat-ilegal.com"] }] },
  ages: { "tokopromo-hp.shop": day(3), "dapurbusari.shop": day(12), "pinjamkilat.com": day(400), "tokolama.shop": day(1100), "beritaharian.com": day(3000) },
});
