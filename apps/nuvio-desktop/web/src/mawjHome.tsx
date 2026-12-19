// Home sections and order taken from Mawj (`features/luxo/MawjHome.kt`, `LuxoTonightPicker.kt` and
// `HomeScreen.kt` of halhudhli/mawj, GPL-3.0): «بوصلة المزاج», «ماذا يُشاهَد الليلة؟», «الجزر» and
// the next-episode card. Each one has its own switch (Settings → Início), kept on this computer.
// They use this app's own look; only the arrangement comes from Mawj.

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { api, dataEpoch } from "./api";
import { CollectionFolderCard } from "./components/CollectionRow";
import { PosterCard } from "./components/PosterCard";
import { loadContinueWatching } from "./components/ContinueWatching";
import { airDate } from "./player/episodes";
import { episodeCode, useLibraryVersion } from "./library";
import { t } from "./i18n";
import type { CollectionView, FolderView, HistoryEntry, HomeRow, MetaPreview } from "./types";

// ---- Switches ----

export interface MawjHomeFeatures {
  moodCompass: boolean;
  tonightCard: boolean;
  islands: boolean;
  nextEpisodeCard: boolean;
}
const FEATURES_KEY = "mawj.home.features.v1";
const DEFAULTS: MawjHomeFeatures = { moodCompass: true, tonightCard: true, islands: true, nextEpisodeCard: true };

function readFeatures(): MawjHomeFeatures {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(FEATURES_KEY) ?? "{}") };
  } catch {
    return DEFAULTS;
  }
}
let features = readFeatures();
const featureListeners = new Set<() => void>();

export function setMawjHomeFeature(key: keyof MawjHomeFeatures, on: boolean) {
  features = { ...features, [key]: on };
  try {
    localStorage.setItem(FEATURES_KEY, JSON.stringify(features));
  } catch {
    /* kept for this run only */
  }
  featureListeners.forEach((l) => l());
}

export function useMawjHomeFeatures(): MawjHomeFeatures {
  return useSyncExternalStore(
    (l) => {
      featureListeners.add(l);
      return () => featureListeners.delete(l);
    },
    () => features,
  );
}

// ---- Genres ----

/** Genre names as the addons send them (English, and Arabic from Arabic catalogs). */
const G = {
  drama: ["drama", "دراما"],
  romance: ["romance", "رومانس", "رومانسي"],
  family: ["family", "عائلي", "عائلة"],
  documentary: ["documentary", "وثائقي"],
  thriller: ["thriller", "إثارة"],
  action: ["action", "أكشن", "حركة"],
  adventure: ["adventure", "مغامرة"],
  mystery: ["mystery", "غموض"],
  crime: ["crime", "جريمة"],
  comedy: ["comedy", "كوميدي"],
  animation: ["animation", "رسوم"],
  war: ["war", "حرب"],
  scifi: ["science fiction", "sci-fi", "خيال علمي"],
  history: ["history", "تاريخ"],
  horror: ["horror", "رعب"],
};
const has = (item: MetaPreview, words: string[]) =>
  item.genres.some((g) => words.some((w) => g.toLowerCase().includes(w)));
const keyOf = (i: MetaPreview) => `${i.contentType}:${i.id}`;
function distinct(items: MetaPreview[]): MetaPreview[] {
  const seen = new Set<string>();
  return items.filter((i) => !seen.has(keyOf(i)) && seen.add(keyOf(i)));
}

/** The first page of every catalog row (already requested ones come from the session cache). */
async function homeItems(rows: HomeRow[]): Promise<MetaPreview[]> {
  const pages = await Promise.allSettled(rows.filter((r) => !r.collection).map((r) => api.catalogPage(r.key, null)));
  return distinct(pages.flatMap((p) => (p.status === "fulfilled" ? p.value.items : [])));
}

// ---- «بوصلة المزاج» (MawjMoodCompass) ----

const MOODS: { id: string; label: () => string; words: string[] }[] = [
  { id: "calm", label: () => t("Calmo"), words: [...G.drama, ...G.romance, ...G.family, ...G.documentary] },
  { id: "thrilling", label: () => t("Emocionante"), words: [...G.thriller, ...G.action, ...G.mystery, ...G.crime] },
  { id: "funny", label: () => t("Engraçado"), words: [...G.comedy, ...G.animation] },
  { id: "moving", label: () => t("Comovente"), words: [...G.drama, ...G.romance, ...G.war] },
  { id: "thoughtful", label: () => t("Faz pensar"), words: [...G.scifi, ...G.mystery, ...G.history, ...G.documentary] },
];

/** A row of moods under Continue watching. Choosing one gathers the Home titles whose genres fit it
 *  (at most 24) in one row; choosing it again closes it. */
export function MoodCompass({ rows, onOpen }: { rows: HomeRow[]; onOpen(item: MetaPreview): void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [items, setItems] = useState<MetaPreview[] | null>(null);
  const mood = MOODS.find((m) => m.id === picked) ?? null;

  useEffect(() => {
    if (!mood) return;
    let cancelled = false;
    const epoch = dataEpoch();
    setItems(null);
    homeItems(rows).then((all) => {
      if (!cancelled && epoch === dataEpoch()) setItems(all.filter((i) => has(i, mood.words)).slice(0, 24));
    });
    return () => {
      cancelled = true;
    };
  }, [mood, rows]);

  return (
    <section className="row-section mawj-mood" data-testid="mawj-mood">
      <header className="row-header mawj-mood-head">
        <h2>{t("Bússola do humor")}</h2>
        <div className="chips" role="group" aria-label={t("Bússola do humor")}>
          {MOODS.map((m) => (
            <button key={m.id} className={`chip ${m.id === picked ? "active" : ""}`} aria-pressed={m.id === picked} onClick={() => setPicked(m.id === picked ? null : m.id)}>
              {m.label()}
            </button>
          ))}
        </div>
      </header>
      {mood && (
        items === null ? (
          <div className="row-track">{Array.from({ length: 8 }, (_, i) => <div key={i} className="card skeleton" />)}</div>
        ) : items.length ? (
          <div className="row-track">{items.map((item) => <PosterCard key={keyOf(item)} item={item} onOpen={onOpen} />)}</div>
        ) : (
          <p className="muted small mawj-note">{t("Não há títulos com este humor nas fileiras atuais.")}</p>
        )
      )}
    </section>
  );
}

// ---- «ماذا يُشاهَد الليلة؟» (LuxoTonightCard / LuxoTonightSheet) ----

const TONIGHT_MOODS: { id: string; label: () => string; words: string[] }[] = [
  { id: "light", label: () => t("Leve e engraçado"), words: [...G.comedy, ...G.animation, ...G.family] },
  { id: "action", label: () => t("Ação e adrenalina"), words: [...G.action, ...G.adventure, ...G.thriller] },
  { id: "scary", label: () => t("Terror e suspense"), words: [...G.horror, ...G.thriller, ...G.mystery] },
  { id: "romance", label: () => t("Romântico"), words: [...G.romance, ...G.drama] },
  { id: "deep", label: () => t("Drama profundo"), words: [...G.drama, ...G.history, ...G.war, ...G.crime] },
  { id: "family", label: () => t("Para a família"), words: [...G.family, ...G.animation, ...G.adventure] },
];
const TONIGHT_TYPES: { id: string; label: () => string; type: string | null }[] = [
  { id: "movie", label: () => t("Um filme hoje"), type: "movie" },
  { id: "series", label: () => t("Uma série para começar"), type: "series" },
  { id: "any", label: () => t("Tanto faz"), type: null },
];

/** Five titles from the Home catalogs for a mood and a type: the most matching genres first, then the
 *  best rated (the original's fallback without its assistant key). */
function pickTonight(all: MetaPreview[], words: string[], type: string | null): MetaPreview[] {
  const score = (i: MetaPreview) => i.genres.filter((g) => words.some((w) => g.toLowerCase().includes(w))).length;
  return all
    .filter((i) => type === null || i.contentType === type)
    .map((i) => ({ i, s: score(i), r: Number.parseFloat(i.imdbRating ?? "") || 0 }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.r - a.r)
    .slice(0, 5)
    .map((x) => x.i);
}

export function TonightCard({ rows, onOpen }: { rows: HomeRow[]; onOpen(item: MetaPreview): void }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="row-section mawj-tonight-wrap">
      <button className="mawj-tonight" onClick={() => setOpen(true)} data-testid="mawj-tonight">
        <span className="mawj-tonight-icon" aria-hidden>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></svg>
        </span>
        <span className="mawj-tonight-text">
          <b>{t("O que assistir hoje?")}</b>
          <span className="muted small">{t("Escolher o humor dá sugestões dos catálogos.")}</span>
        </span>
      </button>
      {open && <TonightDialog rows={rows} onClose={() => setOpen(false)} onOpen={(item) => { setOpen(false); onOpen(item); }} />}
    </section>
  );
}

function TonightDialog({ rows, onClose, onOpen }: { rows: HomeRow[]; onClose(): void; onOpen(item: MetaPreview): void }) {
  const [mood, setMood] = useState(TONIGHT_MOODS[0].id);
  const [type, setType] = useState("any");
  const [busy, setBusy] = useState(false);
  const [picks, setPicks] = useState<MetaPreview[] | null>(null);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const run = async () => {
    setBusy(true);
    setPicks(null);
    const all = await homeItems(rows);
    const m = TONIGHT_MOODS.find((x) => x.id === mood)!;
    setPicks(pickTonight(all, m.words, TONIGHT_TYPES.find((x) => x.id === type)!.type));
    setBusy(false);
  };

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal mawj-tonight-modal" role="dialog" aria-modal="true" aria-label={t("O que assistir hoje?")}>
        <header className="modal-header">
          <h2>{t("O que assistir hoje?")}</h2>
          <button className="icon-btn" aria-label={t("Fechar")} onClick={onClose}>✕</button>
        </header>
        <div className="muted small">{t("Humor")}</div>
        <div className="chips">
          {TONIGHT_MOODS.map((m) => <button key={m.id} className={`chip ${mood === m.id ? "active" : ""}`} aria-pressed={mood === m.id} onClick={() => setMood(m.id)}>{m.label()}</button>)}
        </div>
        <div className="muted small">{t("O que procurar")}</div>
        <div className="chips">
          {TONIGHT_TYPES.map((x) => <button key={x.id} className={`chip ${type === x.id ? "active" : ""}`} aria-pressed={type === x.id} onClick={() => setType(x.id)}>{x.label()}</button>)}
        </div>
        <button className="primary" disabled={busy} onClick={() => void run()}>{busy ? t("Procurando…") : t("Sugerir")}</button>
        {picks && !picks.length && <p className="muted">{t("Nada combina com este pedido nos catálogos atuais. Outro humor pode ajudar.")}</p>}
        {picks && picks.length > 0 && (
          <div className="mawj-picks">
            {picks.map((item) => (
              <button key={keyOf(item)} className="mawj-pick" onClick={() => onOpen(item)}>
                {item.poster ? <img src={item.poster} alt="" loading="lazy" decoding="async" /> : <span className="mawj-pick-art" />}
                <span className="mawj-pick-text">
                  <b>{item.name}</b>
                  <span className="muted small">{[item.releaseInfo, item.imdbRating && `★ ${item.imdbRating}`].filter(Boolean).join(" · ")}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---- «الجزر» (MawjIslands) ----

/** Every Home collection in one section: the collections are tabs, the chosen one shows its folders. */
export function Islands({ collections, onOpenFolder }: { collections: CollectionView[]; onOpenFolder(c: CollectionView, f: FolderView): void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const current = collections.find((c) => c.id === chosen) ?? collections[0];
  if (!current) return null;
  return (
    <section className="row-section mawj-islands" data-testid="mawj-islands">
      <header className="row-header mawj-mood-head">
        <h2>{t("As ilhas")}</h2>
        <div className="chips" role="tablist" aria-label={t("As ilhas")}>
          {collections.map((c) => (
            <button key={c.id} role="tab" aria-selected={c.id === current.id} className={`chip ${c.id === current.id ? "active" : ""}`} onClick={() => setChosen(c.id)}>
              {c.title}
            </button>
          ))}
        </div>
      </header>
      <div className="row-track">
        {current.folders.map((folder) => (
          <CollectionFolderCard key={`${current.id}:${folder.id}`} folder={folder} onOpen={(f) => onOpenFolder(current, f)} />
        ))}
      </div>
    </section>
  );
}

// ---- The next episode of the series being followed (last on Home) ----

function daysUntil(day: string): number | null {
  const d = day.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  const today = new Date();
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const [y, m, dd] = d.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, dd) - start) / 86_400_000);
}

export function NextEpisodeCard({ onOpenEntry }: { onOpenEntry(entry: HistoryEntry): void }) {
  const version = useLibraryVersion();
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  useEffect(() => loadContinueWatching(setEntries), [version]);
  const next = useMemo(() => {
    return entries
      .filter((e) => e.nextUp && e.airs)
      .map((e) => ({ e, days: daysUntil(e.airs!) }))
      .filter((x): x is { e: HistoryEntry; days: number } => x.days !== null && x.days >= 0)
      .sort((a, b) => a.days - b.days)[0] ?? null;
  }, [entries]);
  if (!next) return null;
  const { e, days } = next;
  const code = episodeCode(e);
  return (
    <section className="row-section" data-testid="mawj-next-episode">
      <div className="mawj-next">
        <span className="mawj-next-days" aria-hidden>
          <b>{days}</b>
          <span>{days === 0 ? t("hoje") : t("dias")}</span>
        </span>
        <span className="mawj-next-text">
          <span className="mawj-next-label">{t("Próximo episódio das séries acompanhadas")}</span>
          <b>{[e.title, code].filter(Boolean).join(" — ")}</b>
          <span className="muted small">{t("Estreia em {date}", { date: airDate(e.airs) })}</span>
        </span>
        <button className="ghost" onClick={() => onOpenEntry(e)}>{t("Ver detalhes")}</button>
      </div>
    </section>
  );
}
