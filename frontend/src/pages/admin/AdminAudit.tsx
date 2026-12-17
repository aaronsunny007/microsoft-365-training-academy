import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/ui/feedback";
import { DataTable, PageHeader, Pagination } from "@/components/ui/layout";
import { api } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import type { AuditEntry, Paged } from "@/lib/types";

export default function AdminAudit() {
  const [page, setPage] = useState(1);
  const log = useQuery({ queryKey: ["admin-audit", page], placeholderData: (p) => p, queryFn: () => api.get<Paged<AuditEntry>>(`/admin/audit?page=${page}&page_size=25`) });
  return (
    <>
      <PageHeader title="Audit log" subtitle="Important changes to users, courses and settings, newest first. Entries cannot be edited." />
      {log.isLoading ? <PageSkeleton /> : log.error ? <ErrorState error={log.error} retry={log.refetch} /> : log.data?.items.length ? (
        <>
          <DataTable caption="Audit log" columns={["When", "Who", "Action", "Target", "Detail"]}>{log.data.items.map((a) => (
            <tr key={a.id}><td className="whitespace-nowrap px-4 py-2.5">{fmtDateTime(a.created_at)}</td><td className="px-4 py-2.5">{a.actor}</td><td className="px-4 py-2.5"><code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{a.action}</code></td><td className="px-4 py-2.5 text-ink-soft">{a.target_type}</td>
              <td className="max-w-xs truncate px-4 py-2.5 text-xs text-ink-muted" title={JSON.stringify(a.detail)}>{Object.entries(a.detail ?? {}).map(([k, v]) => `${k}: ${String(v)}`).join(", ")}</td></tr>))}</DataTable>
          <Pagination page={page} pageSize={25} total={log.data.total} onPage={setPage} />
        </>
      ) : <EmptyState title="Nothing recorded yet">Actions such as publishing a course or creating a user will appear here.</EmptyState>}
    </>
  );
}
