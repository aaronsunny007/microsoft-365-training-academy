import clsx from "clsx";
import { AlertTriangle, ArrowDown, ExternalLink, Info, Lightbulb, ListChecks } from "lucide-react";
import type { Block } from "@/lib/types";

const CALLOUTS = {
  info: { icon: Info, cls: "border-brand-200 bg-brand-50 text-ink [&_svg]:text-brand-700" }, tip: { icon: Lightbulb, cls: "border-sage bg-sage-100 text-ink [&_svg]:text-sage-700" }, warning: { icon: AlertTriangle, cls: "border-mustard bg-mustard-100 text-ink [&_svg]:text-mustard-700" },
};
const LABEL = { info: "Note", tip: "Tip", warning: "Be careful" };

function embedUrl(url: string): string | null {
  const m = /^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/.exec(url);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

/** Renders lesson blocks as plain React elements. Text is never injected as HTML, so content cannot run scripts. */
export function BlockRenderer({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-6">
      {blocks.map((b, i) => <BlockView key={i} block={b} />)}
    </div>
  );
}

function BlockView({ block: b }: { block: Block }) {
  switch (b.type) {
    case "heading": return b.level === 3 ? <h3 className="pt-1 text-xl">{b.text}</h3> : <h2 className="pt-4 text-2xl">{b.text}</h2>;
    case "text": return <p className="max-w-[68ch] whitespace-pre-line text-[1.0625rem] leading-8 text-ink-soft">{b.text}</p>;
    case "example": return (<div className="rounded-xl border-l-4 border-terracotta bg-terracotta-100/60 p-5"><p className="eyebrow">{b.title ?? "Example"}</p><p className="mt-1.5 font-display text-lg italic leading-7">{b.text}</p></div>);
    case "callout": {
      const v = CALLOUTS[b.variant ?? "info"];
      return (<div className={clsx("flex gap-3 rounded-xl border p-4 text-sm", v.cls)}><v.icon className="mt-0.5 size-5 shrink-0" aria-hidden /><div><p className="font-semibold">{b.title ?? LABEL[b.variant ?? "info"]}</p><p className="mt-0.5 leading-6">{b.text}</p></div></div>);
    }
    case "steps": return (
      <div><h3 className="mb-3 text-xl">{b.title ?? "Steps"}</h3>
        <ol className="space-y-2">{b.items?.map((s, i) => (<li key={i} className="flex gap-3 text-[0.95rem] leading-7"><span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-ink font-mono text-xs font-medium text-ivory" aria-hidden>{i + 1}</span><span><span className="sr-only">Step {i + 1}: </span>{s}</span></li>))}</ol></div>
    );
    case "task": return (
      <div className="rounded-xl border border-brand-200 bg-ivory p-5 shadow-card"><h3 className="flex items-center gap-2 text-xl"><ListChecks className="size-5 text-brand-600" aria-hidden />{b.title ?? "Practice task"}</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-ink-soft">{b.items?.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
    );
    case "diagram": return (
      <figure className="rounded-xl border border-line bg-stone/40 p-5"><figcaption className="eyebrow eyebrow-blue mb-3">{b.title}</figcaption>
        <ol className="mx-auto max-w-md space-y-1">{b.items?.map((s, i) => (<li key={i}><div className="rounded-lg border border-line-strong bg-ivory px-3 py-2 text-sm shadow-card"><span className="mr-2 font-mono font-medium text-terracotta-600">{i + 1}.</span>{s}</div>{i < (b.items?.length ?? 0) - 1 && <ArrowDown className="mx-auto my-0.5 size-4 text-line-strong" aria-hidden />}</li>))}</ol></figure>
    );
    case "table": return (
      <div className="overflow-x-auto rounded-xl border border-line bg-ivory"><table className="w-full text-left text-sm"><thead className="bg-stone/50 font-mono text-xs uppercase tracking-wider text-ink-muted"><tr>{b.headers?.map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{b.rows?.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="px-3 py-2 align-top">{c}</td>)}</tr>)}</tbody></table></div>
    );
    case "image": return (<figure><img src={b.url} alt={b.alt ?? ""} loading="lazy" className="max-h-[420px] rounded-xl border border-line" />{b.caption && <figcaption className="mt-1 text-xs text-ink-muted">{b.caption}</figcaption>}</figure>);
    case "video": {
      const e = b.url ? embedUrl(b.url) : null;
      return e ? (<figure><iframe src={e} title={b.title} className="aspect-video w-full rounded-xl border border-line" allowFullScreen referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-presentation" /><figcaption className="mt-1 text-xs text-ink-muted">{b.title}. Check that captions or a transcript are available.</figcaption></figure>)
        : (<a href={b.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium">{b.title} (video, opens in a new tab)<ExternalLink className="size-4" aria-hidden /></a>);
    }
    case "link": return (<p><a href={b.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium">{b.label}<span className="sr-only"> (opens in a new tab)</span><ExternalLink className="size-4" aria-hidden /></a></p>);
  }
}
