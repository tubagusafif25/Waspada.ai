import type { OjkStatus, Recognised } from "../engine/flags.ts";
import type { Flag, SourceId, SourceResult, Verdict } from "../engine/types.ts";
import type { LookalikeKind } from "../engine/url.ts";

/** The result for one tab, kept in session storage and gone when the browser closes. */
export interface Report {
  run: string;
  url: string;
  host: string;
  domain: string;
  /** False while network checks are still running. */
  done: boolean;
  verdict: Verdict;
  flags: Flag[];
  ojk: OjkStatus;
  ojkDate: string | null;
  failed: string[];
  recognised?: Recognised;
  /** Anyone can publish on this site, so the address alone says nothing about the page. */
  openPlatform?: boolean;
  official?: { name: string; domain: string; kind: LookalikeKind };
  sources: Partial<Record<SourceId, SourceResult>>;
}

export const tabKey = (id: number) => "tab:" + id;

/** Says how we know the site, so "aman" never rests on our word alone. */
export function known(r: Report): string {
  const { trust, name } = r.recognised!;
  if (trust === "institution") return `Alamat berakhiran .${name.split(".").slice(-2).join(".")} hanya diberikan kepada ${OWNER[name.split(".").at(-2)!]}.`;
  if (trust === "lender") return `${name} terdaftar di OJK (data per ${r.ojkDate}). Tetap baca bunga dan dendanya sebelum meminjam.`;
  return `Ini alamat resmi ${name}.`;
}
const OWNER: Record<string, string> = { go: "instansi pemerintah", mil: "TNI", ac: "perguruan tinggi", sch: "sekolah", desa: "pemerintah desa" };

/** One sentence: what could go wrong and what to do. */
export function headline(r: Report): string {
  const has = (...ids: string[]) => r.flags.some((f) => ids.includes(f.id) && f.weight !== "weak");
  if (r.verdict === "aman") return known(r);
  if (r.verdict === "belum-dikenal" && r.openPlatform) return "Siapa saja bisa membuat halaman di sini. Pastikan kamu kenal pembuatnya sebelum bayar, login, atau isi data.";
  if (r.verdict === "belum-dikenal") return "Kami belum mengenal situs ini. Tidak ada tanda bahaya yang kami temukan, tapi tetap periksa sebelum bayar atau login.";
  if (r.verdict === "hati-hati") return "Ada yang perlu dicek. Jangan buru-buru bayar atau isi data.";
  if (has("8") || (has("2", "3", "10") && !has("12"))) return "Data dan uangmu bisa dicuri. Jangan isi apa pun di sini.";
  if (has("18")) return "Pemberi pinjaman ini tidak terdaftar di OJK. Jangan kirim datamu.";
  if (has("11")) return "Jangan pasang aplikasi dari situs ini.";
  if (r.flags[0]?.credit) return "Situs ini kemungkinan berbahaya. Sebaiknya tinggalkan.";
  return "Banyak tanda penipuan. Jangan bayar di sini.";
}

export const LABEL: Record<Verdict, string> = {
  bahaya: "BAHAYA",
  "hati-hati": "HATI-HATI",
  aman: "AMAN",
  "belum-dikenal": "BELUM DIKENAL",
};

/** What a person sends us about a wrong result. Site name only: a full address or a quote could hold personal data. */
export function wrongResultText(r: Report, opinion: "aman" | "penipuan", version: string): string {
  return [
    `Situs: ${r.host}`,
    `Hasil JanganAsalKlik: ${LABEL[r.verdict]}`,
    `Menurut saya: ${opinion}`,
    `Tanda yang ditemukan: ${r.flags.map((f) => `${f.id} (${f.title})`).join(", ") || "tidak ada"}`,
    `Versi: ${version}, data OJK ${r.ojkDate}`,
  ].join("\n");
}
