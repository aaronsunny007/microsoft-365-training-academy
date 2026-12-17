import { useQuery } from "@tanstack/react-query";
import { Search, SearchX } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CourseCard } from "@/components/CourseCard";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { PageHeader, Pagination } from "@/components/ui/layout";
import { SelectField, TextField, Button } from "@/components/ui/primitives";
import { api } from "@/lib/api";
import type { Category, CourseCard as Course, Paged } from "@/lib/types";

export function CatalogPage() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get("q") ?? "", category = sp.get("category") ?? "", level = sp.get("level") ?? "", sort = sp.get("sort") ?? "title", page = Number(sp.get("page") ?? 1);
  const [draft, setDraft] = useState(q);
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); if (k !== "page") n.delete("page"); setSp(n, { replace: true }); };
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => api.get<Category[]>("/categories") });
  const qs = new URLSearchParams({ q, sort, page: String(page), page_size: "9", ...(category && { category_id: category }), ...(level && { level }) }).toString();
  const { data, error, isFetching, refetch } = useQuery({ queryKey: ["courses", qs], queryFn: () => api.get<Paged<Course>>(`/courses?${qs}`), placeholderData: (p) => p });
  const filtered = Boolean(q || category || level);
  return (
    <>
      <PageHeader title="Course catalogue" subtitle="Choose a course, check what it covers, then enrol. Every course is built from short lessons, practice and an assessment." />
      <form role="search" aria-label="Search and filter courses" onSubmit={(e) => { e.preventDefault(); set("q", draft.trim()); }} className="mb-6 grid gap-3 rounded-lg border border-line bg-white p-4 shadow-card md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end">
        <TextField label="Search courses" type="search" placeholder="For example: formulas, meetings" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <SelectField label="Application" value={category} onChange={(e) => set("category", e.target.value)}><option value="">All applications</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
        <SelectField label="Level" value={level} onChange={(e) => set("level", e.target.value)}><option value="">All levels</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></SelectField>
        <SelectField label="Sort by" value={sort} onChange={(e) => set("sort", e.target.value)}><option value="title">Title (A–Z)</option><option value="duration">Shortest first</option><option value="newest">Newest</option></SelectField>
        <Button type="submit"><Search className="size-4" aria-hidden />Search</Button>
      </form>
      <p className="mb-3 text-sm text-ink-soft" role="status" aria-live="polite">{data ? `${data.total} ${data.total === 1 ? "course" : "courses"} found${filtered ? " for your filters" : ""}` : "Loading courses…"}</p>
      {error ? <ErrorState error={error} retry={refetch} /> : !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-72" />)}</div>
      ) : data.items.length === 0 ? (
        <EmptyState icon={<SearchX className="size-6" />} title="No courses match" action={filtered ? <Button variant="secondary" onClick={() => { setDraft(""); setSp({}, { replace: true }); }}>Clear filters</Button> : undefined}>{filtered ? "Try a different search term or remove a filter." : "No courses have been published yet."}</EmptyState>
      ) : (
        <div className={isFetching ? "opacity-70 transition-opacity" : ""}><div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.items.map((c) => <div key={c.id} className="relative"><CourseCard course={c} /></div>)}</div>
          <Pagination page={data.page} pageSize={data.page_size} total={data.total} onPage={(p) => set("page", String(p))} /></div>
      )}
    </>
  );
}
