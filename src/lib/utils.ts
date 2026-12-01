import { tilSesong } from './sesong';
import { energikrav } from './energikrav';
import { KOMP, TFM_KODER, AV_LUKKET, TYPE_TAGGER, NS_TAGG } from './catalog';
import { S, ARKIV } from './store';
import { lokale, sprak, utSprak } from './i18n';

export type Rec = { id: string; [k: string]: any };
/** Løst objekt uten krav om id – brukes for delvise endringer («patch») og skjemadata. */
export type Obj = { [k: string]: any };

export const iso = (d: Date) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); };
export const today = () => iso(new Date());
export const YEAR = new Date().getFullYear();
export function addInt(s: string, i?: { n?: number; enhet?: string }) {
  if (!s) return '';
  const d = new Date(s + 'T12:00:00'); const n = +(i?.n || 1); const e = i?.enhet || 'år';
  if (e === 'uke') d.setDate(d.getDate() + 7 * n); else if (e === 'mnd') d.setMonth(d.getMonth() + n); else d.setFullYear(d.getFullYear() + n);
  return iso(d);
}
export function addDays(s: string, n: number) { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); }
export function dUntil(s?: string): number | null { if (!s) return null; return Math.round((new Date(s + 'T12:00:00').getTime() - new Date(today() + 'T12:00:00').getTime()) / 864e5); }
export function fd(s?: string) { if (!s) return '–'; const [y, m, d] = s.slice(0, 10).split('-'); const sp = sprak(); return sp === 'nb' || sp === 'da' ? `${d}.${m}.${y}` : sp === 'sv' ? `${y}-${m}-${d}` : `${d}/${m}/${y}`; }
/** Dato på dokumentets språk (se medUtSprak) */
export function fdU(s?: string) { if (!s) return '–'; const [y, m, d] = s.slice(0, 10).split('-'); const sp = utSprak(); return sp === 'nb' || sp === 'da' ? `${d}.${m}.${y}` : sp === 'sv' ? `${y}-${m}-${d}` : `${d}/${m}/${y}`; }
export function fdt(s?: string) { if (!s) return '–'; return new Date(s).toLocaleString(lokale(), { dateStyle: 'short', timeStyle: 'short' }); }
/** Neste frist for en kontroll etter at den er utført «fra»: intervallet lagt til, og flyttet inn i sesongen når kontrollen er sesongavhengig. */
export const nesteFrist = (o: any, fra: string) => tilSesong(addInt(fra, o.intervall), o.sesong);
export function intTxt(i?: { n?: number; enhet?: string }) {
  if (!i) return '–'; const n = +(i.n || 1);
  if (i.enhet === 'uke') return n === 1 ? 'Ukentlig' : `Hver ${n}. uke`;
  if (i.enhet === 'mnd') return n === 1 ? 'Månedlig' : n === 12 ? 'Årlig' : `Hver ${n}. mnd`;
  return n === 1 ? 'Årlig' : `Hvert ${n}. år`;
}
export const nok = (n: any) => (n || n === 0) && n !== '' ? new Intl.NumberFormat(lokale()).format(Math.round(+n)) + ' kr' : '–';
export const knok = (v: any) => { const n = +v || 0; if (n >= 1e6) return (n / 1e6).toLocaleString(lokale(), { maximumFractionDigits: 1 }) + ' mill'; if (n >= 1e3) return Math.round(n / 1e3) + ' k'; return String(Math.round(n)); };
export const uid = () => crypto.randomUUID();
export const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o ?? null));
export const pad = (n: any, l = 3) => (n === '' || n == null ? '' : String(n).padStart(l, '0'));
export const sortBy = <T,>(arr: T[], f: (x: T) => any) => arr.slice().sort((a, b) => { const x = f(a), y = f(b); return x < y ? -1 : x > y ? 1 : 0; });
export const m2 = (v: any) => v == null || isNaN(v) ? '–' : (+v).toLocaleString(lokale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' m²';

// ---- oppslag
export const byId = (col: keyof typeof S, id?: string): Rec | undefined => id ? ((S[col] as Rec[]).find(x => x.id === id) || ((ARKIV as any)[col] as Rec[] | undefined)?.find(x => x.id === id)) : undefined;
export const eNavn = (id?: string) => byId('eiendommer', id)?.navn || '–';
export const lNavn = (id?: string) => byId('leietakere', id)?.navn || '';
export function tfmSys(a?: Rec, full?: boolean) {
  if (!a || !a.tfmSys) return '';
  const e = full ? byId('eiendommer', a.eiendomId) : undefined;
  return `${e?.tfmBygg ? '+' + e.tfmBygg : ''}=${a.tfmSys}.${pad(a.tfmLop || 1)}`;
}
export function tfmKomp(k: Rec, full?: boolean) {
  const a = byId('anlegg', k.anleggId);
  return `${a ? tfmSys(a, full) : ''}-${(k.kode || '').toUpperCase()}${pad(k.lop || 1)}${k.typekode ? '%' + k.typekode : ''}`;
}
export const aNavn = (id?: string) => { const a = byId('anlegg', id); if (!a) return ''; const t = tfmSys(a); return (t ? t + ' ' : '') + (a.navn || KOMP[a.type]?.n || 'System'); };
export const kNavn = (id?: string) => { const k = byId('komponenter', id); if (!k) return ''; return tfmKomp(k) + ' ' + (k.navn || TFM_KODER.find(c => c[0] === (k.kode || '').toUpperCase())?.[1] || ''); };
export function nextSysLop(eid: string, sys: string, skip?: string) { const l = S.anlegg.filter(a => a.eiendomId === eid && a.tfmSys === sys && a.id !== skip).map(a => +a.tfmLop || 0); return pad(Math.max(0, ...l) + 1); }
export function nextKompLop(aid: string, kode: string, skip?: string) { const l = S.komponenter.filter(k => k.anleggId === aid && (k.kode || '').toUpperCase() === (kode || '').toUpperCase() && k.id !== skip).map(k => +k.lop || 0); return pad(Math.max(0, ...l) + 1); }

export const activeTasks = () => S.oppgaver.filter(o => o.aktiv !== false);
export const openAvvik = () => S.avvik.filter(a => !AV_LUKKET.includes(a.status));
export function compYear(a: Rec): number | null { if (a.planAar) return +a.planAar; const b = +a.aar || 0; const l = +a.levetid || KOMP[a.type]?.l || 0; return b && l ? b + l : null; }
// ---- KPI / prisjustering (innstilling «kpi»: { modus: 'fast' | 'aar', fast: 3, aar: { '2027': 2.8, ... } })
export const KPI_STANDARD = 3;
export function kpiInnst() { const k = S.innst?.kpi || {}; return { modus: k.modus === 'aar' ? 'aar' : 'fast', fast: k.fast === '' || k.fast == null || isNaN(+k.fast) ? KPI_STANDARD : +k.fast, aar: (k.aar || {}) as Record<string, number> }; }
export function kpiFor(y: number) { const k = kpiInnst(); if (k.modus === 'aar') { const v = k.aar[String(y)]; if (v !== undefined && v !== null && String(v) !== '' && !isNaN(+v)) return +v; } return k.fast; }
/** Faktor for å prisjustere fra prisnivå i år «fra» til år «til» */
export function kpiFaktor(fra: number, til: number) { let f = 1; for (let y = fra + 1; y <= til; y++) f *= 1 + kpiFor(y) / 100; return f; }
export const kostAarFor = (a: Rec) => +a.kostAar || YEAR;
/** Prisjustert kostnad i utskiftingsåret (etterslep regnes til inneværende år) */
export function kostJustert(a: Rec, aar?: number | null) { const k = +a.kost || 0; if (!k) return 0; const y = Math.max(aar ?? compYear(a) ?? YEAR, YEAR); return k * kpiFaktor(kostAarFor(a), y); }
/** Kostnad indeksregulert fra prisnivååret til inneværende år */
export function kostNaa(a: Rec) { const k = +a.kost || 0; if (!k) return 0; const f = kostAarFor(a); return f < YEAR ? k * kpiFaktor(f, YEAR) : k; }
export function kostTip(a: Rec) { const f = kostAarFor(a); const m = a.kostMetode === 'm2' && a.mengde && a.m2pris ? `${(+a.mengde).toLocaleString(lokale())} m² × ${nok(a.m2pris)}/m²${+a.faktor && +a.faktor !== 1 ? ' × ' + String(a.faktor).replace('.', ',') : ''} = ${nok(a.kost)}. ` : ''; return m + (f < YEAR ? `Anslått ${nok(a.kost)} i ${f}-kroner, indeksregulert til ${YEAR}` : `Anslått i ${f}-kroner`); }
// ---- System = sentralkost (på systemet) + sum av komponentenes kostnader
export const sysKomp = (a: Rec) => S.komponenter.filter(k => k.anleggId === a.id);
/** Komponenten har egen levetid/utskiftingsår (ellers følger den systemet) */
export const egetAar = (k: Rec) => !!(+k.planAar || (+k.aar && +k.levetid));
export function kompAar(k: Rec): number | null { if (egetAar(k)) return compYear(k); const a = byId('anlegg', k.anleggId); return a ? compYear(a) : null; }
/** Kostnad i dag for hele systemet: sentralkost + alle komponenter */
export function sysKostNaa(a: Rec) { const ks = sysKomp(a).filter(k => +k.kost > 0); const sentral = kostNaa(a); const komp = ks.reduce((s, k) => s + kostNaa(k), 0); return { sentral, komp, n: ks.length, tot: sentral + komp }; }
/** Prisjustert kostnad for hele systemet i utskiftingsåret (alle komponenter skiftes sammen med systemet) */
export function sysKostUtskift(a: Rec, aar?: number | null) { const y = aar ?? compYear(a); if (!y) return 0; return kostJustert(a, y) + sysKomp(a).reduce((s, k) => s + kostJustert(k, y), 0); }
// ---- Nåverdi: fremtidig (KPI-justert, nominell) kostnad diskontert til i dag med kalkulasjonsrenten
export const RENTE_STANDARD = 6;
export function renteInnst() { const r = S.innst?.rente || {}; return r.sats === '' || r.sats == null || isNaN(+r.sats) ? RENTE_STANDARD : +r.sats; }
export function naaverdi(belop: number, aar: number | null) { if (!belop || !aar) return 0; return belop / Math.pow(1 + renteInnst() / 100, Math.max(aar - YEAR, 0)); }
export function sysNaaverdi(a: Rec) { const y = compYear(a); return y ? naaverdi(sysKostUtskift(a, y), Math.max(y, YEAR)) : 0; }
export function kompNaaverdi(k: Rec) { const y = kompAar(k); return y && +k.kost ? naaverdi(kostJustert(k, y), Math.max(y, YEAR)) : 0; }
export const nvTip = (y: number | null) => `Nåverdi: kostnaden i ${Math.max(y || YEAR, YEAR)} diskontert til ${YEAR} med ${renteInnst().toLocaleString(lokale())} % kalkulasjonsrente`;
export function sysKostTip(a: Rec) { const c = sysKostNaa(a); return c.n ? `Sentralkost ${nok(c.sentral)} + ${c.n} komponenter ${nok(c.komp)} (${YEAR}-kroner)` : kostTip(a); }
export function beregnetAar(a: Rec) { const b = +a.aar || 0; const l = +a.levetid || KOMP[a.type]?.l || 0; return b && l ? b + l : null; }
export function compRest(a: Rec) { const y = compYear(a); return y === null ? null : y - YEAR; }
export function pliktStatus(p: Rec): { c: string; t: string; o: number; nx?: string } {
  if (p.ikkeRelevant) return { c: '', t: 'Ikke relevant', o: 0 };
  if (!p.sist) return { c: 'red', t: 'Ikke bekreftet', o: 3 };
  const nx = addInt(p.sist, p.frekvens || { n: 1, enhet: 'år' }); const d = dUntil(nx)!;
  if (d < 0) return { c: 'red', t: 'Forfalt', o: 2, nx }; if (d <= 30) return { c: 'amber', t: 'Fornyes snart', o: 1, nx }; return { c: 'green', t: 'OK', o: 0, nx };
}
/** Gjelder lovkravet om energivurdering for dette systemet? null når systemet ikke finnes. */
export function energikravFor(anleggId: string) { const a = S.anlegg.find(x => x.id === anleggId); if (!a) return null;
  return energikrav(S.eiendommer.find(e => e.id === a.eiendomId), S.anlegg.filter(x => x.eiendomId === a.eiendomId), a); }
export function taskFromMal(k: string, MALER: any, eiendomId: string, anleggId: string, frist: string) {
  const m = MALER[k];
  // 25-årsvurdering av sprinkler (NS-EN 12845 tillegg K): fristen er installert år + 25, ikke «om 25 år fra i dag»
  if (k === 'sprinkler_25') { const ar = +String(S.anlegg.find(x => x.id === anleggId)?.aar || ''); if (ar > 1900) frist = `${ar + 25}-01-01`; }
  const alto = k === 'mx_simulacro' && S.eiendommer.find(e => e.id === eiendomId)?.grado === 'alto';
  // Energivurdering: lovkrav bare over effekt-/arealgrensene, og hvert 2. år for store varmeanlegg
  const ek = k === 'energivurdering' && anleggId ? energikravFor(anleggId) : null;
  if (ek) return { malKey: k, eiendomId, anleggId, navn: m.n, kategori: m.k, type: ek.krav === 'nei' ? 'Anbefalt' : m.t, hjemmel: m.h, intervall: { n: ek.aar, enhet: 'år' }, utfores: m.u, ansvar: 'Eier', nesteFrist: frist, aktiv: true, historikk: [] };
  return { malKey: k, eiendomId, anleggId: anleggId || '', navn: m.n, kategori: m.k, type: m.t, hjemmel: m.h, intervall: alto ? { n: 6, enhet: 'mnd' } : { n: m.i[0], enhet: m.i[1] }, utfores: m.u, ansvar: 'Eier', nesteFrist: tilSesong(frist, m.s ? { fra: m.s[0], til: m.s[1] } : null), aktiv: true, historikk: [], ...(m.s ? { sesong: { fra: m.s[0], til: m.s[1] } } : {}) };
}

// ---- arealer
export const AREAL_KAT: [string, string][] = [['leie', 'Leieareal (leietaker)'], ['ledig', 'Ledig / utleibart'], ['felles_etg', 'Fellesareal – fordeles i etasjen'], ['felles_bygg', 'Fellesareal – fordeles på hele bygget'], ['ikke', 'Ikke utleibart (teknisk, sjakt, eier)']];
export const KAT_FARGE: Record<string, string> = { ledig: '#2457a6', felles_etg: '#b07a00', felles_bygg: '#b54708', ikke: '#6b736d' };
const LT_FARGE = ['#1f6f5c', '#7b3fa0', '#0e7490', '#a2456b', '#5b6b00', '#9a5b00', '#3d5a99', '#b42318'];
export function polyArea(p: number[][]) { let s = 0; for (let i = 0; i < p.length; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % p.length]; s += a * d - c * b; } return Math.abs(s) / 2; }
export function mpp(t?: Rec) { const k = t?.skala; if (!k || !k.m || !k.a || !k.b) return null; const d = Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1]); return d ? k.m / d : null; }
export function zoneArea(t: Rec, z: Rec) { const r = mpp(t); return r && z.pts && z.pts.length > 2 ? polyArea(z.pts) * r * r : null; }
export function centroid(p: number[][]) { let a = 0, cx = 0, cy = 0; for (let i = 0; i < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length]; const f = x0 * y1 - x1 * y0; a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f; } if (Math.abs(a) < 1e-9) return p[0]; a /= 2; return [cx / (6 * a), cy / (6 * a)]; }
export function ltColor(eid: string, lid: string) { const L = sortBy(S.leietakere.filter(l => l.eiendomId === eid), l => l.navn).map(l => l.id); const i = L.indexOf(lid); return i < 0 ? '#1f6f5c' : LT_FARGE[i % LT_FARGE.length]; }
export function zoneColor(t: Rec, z: Rec) { return z.kat === 'leie' ? ltColor(t.eiendomId, z.leietakerId) : KAT_FARGE[z.kat] || '#6b736d'; }
export const FELLES_AVTALE: [string, string][] = [['', 'Ingen avtale – målt andel fra tegning'], ['m2', 'Fast antall m² fellesareal'], ['pst_felles', '% av byggets totale fellesareal'], ['paslag', '% påslag på eksklusivt areal']];
/** Kontraktfestet fellesareal (m²) for en leietaker, eller null hvis ingen avtale */
export function kontraktFelles(l: Rec | null | undefined, eks: number, F: number): number | null {
  if (!l || !l.fellesAvtale) return null; const v = +String(l.fellesAvtaleVerdi ?? '').replace(',', '.'); if (isNaN(v) || String(l.fellesAvtaleVerdi ?? '') === '') return null;
  return l.fellesAvtale === 'm2' ? v : l.fellesAvtale === 'pst_felles' ? F * v / 100 : l.fellesAvtale === 'paslag' ? eks * v / 100 : null;
}
export const avtaleTekst = (l: Rec) => !l?.fellesAvtale ? '' : l.fellesAvtale === 'm2' ? `${String(l.fellesAvtaleVerdi).replace('.', ',')} m² avtalt` : l.fellesAvtale === 'pst_felles' ? `${String(l.fellesAvtaleVerdi).replace('.', ',')} % av fellesarealet` : `${String(l.fellesAvtaleVerdi).replace('.', ',')} % påslag`;
export function arealCalc(eid: string, over?: Rec) {
  const T = S.tegninger.filter(t => t.eiendomId === eid); const per: Record<string, any> = {}; const etg: any[] = [];
  let unscaled = 0, fellesBygg = 0, ikkeFordelt = 0;
  sortBy(T, t => +t.etasje || 0).forEach(t => {
    const sum: Record<string, number> = { leie: 0, ledig: 0, felles_etg: 0, felles_bygg: 0, ikke: 0 }; const own: Record<string, number> = {};
    if (!mpp(t)) { if ((t.soner || []).length) unscaled++; etg.push({ t, sum, ok: false }); return; }
    (t.soner || []).forEach((z: Rec) => { const a = zoneArea(t, z) || 0; sum[z.kat] = (sum[z.kat] || 0) + a; if (z.kat === 'leie' || z.kat === 'ledig') { const k = z.kat === 'ledig' ? '_ledig' : (z.leietakerId || '_ukjent'); own[k] = (own[k] || 0) + a; } });
    fellesBygg += sum.felles_bygg; const base = Object.values(own).reduce((a, b) => a + b, 0); if (!base) ikkeFordelt += sum.felles_etg;
    Object.entries(own).forEach(([k, a]) => { const p = per[k] = per[k] || { eks: 0, fe: 0, fb: 0, etg: [] }; p.eks += a; p.fe += base ? sum.felles_etg * a / base : 0; if (!p.etg.includes(t.navn)) p.etg.push(t.navn); });
    etg.push({ t, sum, ok: true });
  });
  const totEks = Object.values(per).reduce((s: number, p: any) => s + p.eks, 0); if (!totEks) ikkeFordelt += fellesBygg;
  const F = etg.reduce((s: number, x: any) => s + (x.ok ? (x.sum.felles_etg || 0) + (x.sum.felles_bygg || 0) : 0), 0);
  Object.entries(per).forEach(([k, p]: [string, any]) => { p.fb = totEks ? fellesBygg * p.eks / totEks : 0; p.fellesBer = p.fe + p.fb;
    const l = k.startsWith('_') ? null : (over && over.id === k ? over : byId('leietakere', k)); const kf = kontraktFelles(l, p.eks, F);
    p.avtale = kf !== null ? l!.fellesAvtale : ''; p.felles = kf !== null ? kf : p.fellesBer; p.diff = p.felles - p.fellesBer; p.tot = p.eks + p.felles; });
  const totLeie = Object.values(per).reduce((s: number, p: any) => s + p.tot, 0);
  // Dekning av fellesareal: hvor mye av fellesarealet som faktisk faktureres leietakerne
  const leiet = Object.entries(per).filter(([k]) => !k.startsWith('_')).map(([, p]) => p as any);
  const fakturert = leiet.reduce((s, p) => s + p.felles, 0); const avvik = leiet.reduce((s, p) => s + p.diff, 0);
  const ledigF = per._ledig ? per._ledig.fellesBer : 0; const ukjentF = per._ukjent ? per._ukjent.fellesBer : 0;
  const dekning = { F, fakturert, avvik, ledig: ledigF, ukjent: ukjentF, ikkeFordelt, netto: fakturert - F, grad: F ? fakturert / F : 0, harAvtale: leiet.some(p => p.avtale) };
  return { per, etg, unscaled, fellesBygg, totEks, totLeie, ikkeFordelt, dekning };
}
export type LeieArealInfo = { verdi: number | null; kilde: 'overstyrt' | 'maalt' | 'manuell' | null; p: { eks: number; fe: number; fb: number; tot: number; etg?: string[] } | null; adv: string[] };
/** Gjeldende leieareal for en leietaker: overstyrt > oppmålt fra tegninger (inkl. andel fellesareal) > eldre manuell verdi */
export function leieAreal(l: Rec): LeieArealInfo {
  const C = arealCalc(l.eiendomId, l.id ? l : undefined); let p: any = C.per[l.id] || null;
  if (!p && l.arealBeregnet?.tot && !S.tegninger.some(t => t.eiendomId === l.eiendomId)) p = l.arealBeregnet; // leietakere ser ikke tegningene
  const ovRaw = l.arealOverstyrt; const ov = ovRaw !== '' && ovRaw != null && !isNaN(+ovRaw) ? +ovRaw : null;
  const adv: string[] = [];
  if (p && (p.fe || 0) + (p.fb || 0) < 0.05) adv.push('Andel fellesareal er ikke med – det er ikke tegnet fellesarealer for eiendommen');
  if (p && C.unscaled) adv.push(`${C.unscaled} tegning(er) på eiendommen mangler målestokk og er ikke regnet med`);
  if (ov !== null) return { verdi: ov, kilde: 'overstyrt', p, adv: [] };
  if (p) return { verdi: p.tot, kilde: 'maalt', p, adv };
  if (+l.areal) return { verdi: +l.areal, kilde: 'manuell', p: null, adv: [] };
  return { verdi: null, kilde: null, p: null, adv: [] };
}
/** Serviceavtale-status for et system: dokument av typen «Serviceavtale» koblet til systemet */
export function saStatus(a: Rec, krav?: { n: string } | null) {
  if (a.saIkkeRelevant) return { s: 'na' as const, d: null as Rec | null };
  const ds = S.dokumenter.filter(d => d.type === 'Serviceavtale' && (d.anleggId === a.id || (d.anleggIds || []).includes(a.id)));
  if (!ds.length) return { s: (krav?.n === 'lov' ? 'no' : 'anb') as 'no' | 'anb', d: null };
  const best = ds.slice().sort((x, y) => (y.gyldigTil || '9999').localeCompare(x.gyldigTil || '9999'))[0];
  const g = best.gyldigTil ? dUntil(best.gyldigTil)! : null;
  return { s: (g === null ? 'ok' : g < 0 ? 'exp' : g <= 90 ? 'soon' : 'ok') as 'ok' | 'exp' | 'soon', d: best };
}
/** Gjeldende tagger for system/komponent (komponent arver systemets hvis ikke egne er satt) */
export function standardTagger(a: Rec): string[] { return TYPE_TAGGER[a?.type] || (NS_TAGG[String(a?.tfmSys || '')[0]] ? [NS_TAGG[String(a.tfmSys)[0]]] : []); }
export function taggerFor(o: Rec | null | undefined, kind?: 'a' | 'k'): string[] {
  if (!o) return [];
  const erK = kind ? kind === 'k' : !!o.anleggId && !o.type;
  if (Array.isArray(o.tagger)) return o.tagger;
  if (erK) return taggerFor(byId('anlegg', o.anleggId), 'a');
  return standardTagger(o);
}
/** Kontroller som ender i et dokument eier skal kunne legge fram: malnøkkel → dokumenttype */
export const MAL_DOK: Record<string, string> = { energiattest: 'Energiattest', tilstand: 'Tilstandsrapport' };
export function docCoverage(e: Rec, PAAKREVD: string[]) {
  const docs = S.dokumenter.filter(d => d.eiendomId === e.id); const na = e.dokNA || [];
  return PAAKREVD.map(t => {
    if (na.includes(t)) return { t, s: 'na' };
    // Teller også rapporter som er lagt ved når den tilhørende kontrollen ble kvittert (f.eks. «Energiattest – fornyelse»)
    const ds = docs.filter(d => d.type === t || (d.oppgaveId && MAL_DOK[S.oppgaver.find(o => o.id === d.oppgaveId)?.malKey] === t)); if (!ds.length) return { t, s: 'no' };
    // FDV er dokumentasjon for hvert system, ikke ett dokument: dekningen telles per system (og én generell for selve bygget)
    if (t === 'FDV-dokumentasjon') { const sys = S.anlegg.filter(x => x.eiendomId === e.id && !x.arkivert); const har = (x: Rec) => ds.some(d => d.anleggId === x.id || (d.anleggIds || []).includes(x.id));
      const mangler = sys.filter(x => !har(x)); const generell = ds.some(d => !d.anleggId && !(d.anleggIds || []).length); const dekket = sys.length - mangler.length;
      if (sys.length && mangler.length) return { t, s: 'part', d: ds[0], ds, fdv: { dekket, totalt: sys.length, mangler: mangler.map(x => x.id), generell } }; return { t, s: 'ok', d: ds[0], ds, fdv: { dekket, totalt: sys.length, mangler: [] as string[], generell } }; }
    const valid = ds.filter(d => !d.gyldigTil || (dUntil(d.gyldigTil) as number) >= 0);
    if (!valid.length) return { t, s: 'exp', d: ds[0], ds };
    const soon = valid.every(d => d.gyldigTil && (dUntil(d.gyldigTil) as number) <= 90);
    // Det kan finnes flere gyldige dokumenter av samme type, f.eks. én energiattest per bygningsdel
    return { t, s: soon ? 'soon' : 'ok', d: valid[0], ds: valid };
  });
}
export function csvCell(v: any) { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
export function toCsv(rows: any[][]) { return rows.map(r => r.map(csvCell).join(';')).join('\n'); }

// Kostnad satt fra nettsøk (forslag) og ikke endret siden
export const erForslag = (o?: any) => !!(o && o.kostKilde?.type === 'forslag' && +o.kost > 0 && +o.kost === +o.kostKilde.belop);
export const harForslag = (a: any) => erForslag(a) || sysKomp(a).some(erForslag);

// ---- Leietakernes dokumentasjon knyttet til en eierkontroll (f.eks. «Innhente bekreftelse på leietakers internkontroll»)
// Hver aktiv leietaker på eiendommen er et underpunkt. Et underpunkt er OK når alle relevante plikter er bekreftet i perioden.
export type IkRad = { l: Rec; pl: { p: any; idx: number; ok: boolean; s: ReturnType<typeof pliktStatus> }[]; ok: boolean };
export function ikDekning(o: Rec, MALER: Record<string, any>): { rader: IkRad[]; n: number; nOk: number; fra: string } | null {
  const koblet = MALER[o.malKey]?.pl; if (!koblet) return null;
  const iv = o.intervall || { n: 1, enhet: 'år' };
  const periodeStart = o.nesteFrist ? addInt(o.nesteFrist, { n: -(+iv.n || 1), enhet: iv.enhet }) : '';
  const etterSist = o.sistUtfort ? addDays(o.sistUtfort, 1) : '';
  const fra = [periodeStart, etterSist].filter(Boolean).sort().pop() || '';
  const lt = S.leietakere.filter(l => l.eiendomId === o.eiendomId && (!l.slutt || l.slutt >= today()));
  const rader: IkRad[] = sortBy(lt, l => l.navn || '').map(l => {
    const pl = (l.plikter || []).map((p: any, idx: number) => ({ p, idx })).filter(({ p }: any) => !p.ikkeRelevant && (koblet === 'alle' || koblet.includes(p.key)))
      .map(({ p, idx }: any) => { const s = pliktStatus(p); return { p, idx, s, ok: !!p.sist && s.o === 0 && (!fra || p.sist >= fra) }; });
    return { l, pl, ok: pl.length > 0 && pl.every((x: any) => x.ok) };
  });
  return { rader, n: rader.length, nOk: rader.filter(r => r.ok).length, fra };
}

// Visningsstatus for en plikt, inkl. innsending fra leietaker som venter på godkjenning / er sendt tilbake
export function pliktVis(p: Rec): { c: string; t: string } {
  if (p.status === 'til_godkjenning' && p.innsendt) return { c: 'blue', t: 'Til godkjenning' };
  if (p.status === 'avvist') return { c: 'red', t: 'Sendt tilbake' };
  const s = pliktStatus(p); return { c: s.c, t: s.t };
}

// Samme krav som Supabase Auth: minst 10 tegn, små og store bokstaver og tall
export const svaktPassord = (pw: string) => pw.length < 10 || !/[a-z]/.test(pw) || !/[A-Z]/.test(pw) || !/\d/.test(pw);
export const PASSORDKRAV = 'Passordet må ha minst 10 tegn, med store og små bokstaver og tall';
