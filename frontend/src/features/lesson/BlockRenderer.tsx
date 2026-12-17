import clsx from "clsx";
import { AlertTriangle, ArrowDown, ExternalLink, Info, Lightbulb, ListChecks } from "lucide-react";
import type { Block } from "@/lib/types";

const CALLOUTS = {
  info: { icon: Info, cls: "border-brand-200 bg-brand-50" }, tip: { icon: Lightbulb, cls: "border-ok/30 bg-ok-bg" }, warning: { icon: AlertTriangle, cls: "border-warn/30 bg-warn-bg" },
};
const LABEL = { info: "Note", tip: "Tip", warning: "Be careful" };

function embedUrl(url: string): string | null {
  const m = /^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/.exec(url);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

/** Renders lesson blocks as plain React elements. Text is never injected as HTML, so content cannot run scripts. */
export function BlockRenderer({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-5">
      {blocks.map((b, i) => <BlockView key={i} block={b} />)}
    </div>
  );
}

function BlockView({ block: b }: { block: Block }) {
  switch (b.type) {
    case "heading": return b.level === 3 ? <h3 className="pt-1 text-base">{b.text}</h3> : <h2 className="pt-2 text-xl">{b.text}</h2>;
    case "text": return <p className="whitespace-pre-line leading-7 text-ink-soft">{b.text}</p>;
    case "example": return (<div className="rounded-lg border-l-4 border-indigo-600 bg-indigo-50/60 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{b.title ?? "Example"}</p><p className="mt-1 text-sm leading-6">{b.text}</p></div>);
    case "callout": {
      const v = CALLOUTS[b.variant ?? "info"];
      return (<div className={clsx("flex gap-3 rounded-lg border p-4 text-sm", v.cls)}><v.icon className="mt-0.5 size-5 shrink-0" aria-hidden /><div><p className="font-semibold">{b.title ?? LABEL[b.variant ?? "info"]}</p><p className="mt-0.5 leading-6">{b.text}</p></div></div>);
    }
    case "steps": return (
      <div><h3 className="mb-2 text-base">{b.title ?? "Steps"}</h3>
        <ol className="space-y-2">{b.items?.map((s, i) => (<li key={i} className="flex gap-3 text-sm leading-6"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-white" aria-hidden>{i + 1}</span><span><span className="sr-only">Step {i + 1}: </span>{s}</span></li>))}</ol></div>
    );
    case "task": return (
      <div className="rounded-lg border border-brand-200 bg-white p-4 shadow-card"><h3 className="flex items-center gap-2 text-base"><ListChecks className="size-5 text-brand-600" aria-hidden />{b.title ?? "Practice task"}</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-ink-soft">{b.items?.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
    );
    case "diagram": return (
      <figure className="rounded-lg border border-line bg-slate-50 p-4"><figcaption className="mb-3 text-sm font-semibold">{b.title}</figcaption>
        <ol className="mx-auto max-w-md space-y-1">{b.items?.map((s, i) => (<li key={i}><div className="rounded-md border border-brand-200 bg-white px-3 py-2 text-sm shadow-card"><span className="mr-2 font-semibold text-brand-700">{i + 1}.</span>{s}</div>{i < (b.items?.length ?? 0) - 1 && <ArrowDown className="mx-auto my-0.5 size-4 text-brand-500" aria-hidden />}</li>))}</ol></figure>
    );
    case "table": return (
      <div className="overflow-x-auto rounded-lg border border-line"><table className="w-full text-left text-sm"><thead className="bg-slate-50"><tr>{b.headers?.map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{b.rows?.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="px-3 py-2 align-top">{c}</td>)}</tr>)}</tbody></table></div>
    );
    case "image": return (<figure><img src={b.url} alt={b.alt ?? ""} loading="lazy" className="max-h-[420px] rounded-lg border border-line" />{b.caption && <figcaption className="mt-1 text-xs text-ink-muted">{b.caption}</figcaption>}</figure>);
    case "video": {
      const e = b.url ? embedUrl(b.url) : null;
      return e ? (<figure><iframe src={e} title={b.title} className="aspect-video w-full rounded-lg border border-line" allowFullScreen referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-presentation" /><figcaption className="mt-1 text-xs text-ink-muted">{b.title}. Check that captions or a transcript are available.</figcaption></figure>)
        : (<a href={b.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium">{b.title} (video, opens in a new tab)<ExternalLink className="size-4" aria-hidden /></a>);
    }
    case "link": return (<p><a href={b.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium">{b.label}<span className="sr-only"> (opens in a new tab)</span><ExternalLink className="size-4" aria-hidden /></a></p>);
  }
}
