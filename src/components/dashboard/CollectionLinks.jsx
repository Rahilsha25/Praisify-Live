import { useState } from "react";
import { Link2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthedApi } from "@/lib/api";
import { CopyButton } from "./QuickActions";

function collectionUrl(profileId, sourceId) {
  const url = new URL(`/submit/${profileId}`, window.location.origin);
  url.searchParams.set("source", sourceId);
  return url.toString();
}

export function CollectionLinks({ profileId, sources, onSourceCreated, onShareRecorded }) {
  const api = useAuthedApi();
  const [sourceName, setSourceName] = useState("");
  const [creating, setCreating] = useState(false);

  const createSource = async (event) => {
    event.preventDefault();
    const name = sourceName.trim();
    if (!name) return;

    setCreating(true);
    try {
      const source = await api("post", "/sources", { name });
      onSourceCreated(source);
      setSourceName("");
      toast.success("Collection link created");
    } catch (error) {
      toast.error(error?.response?.data?.detail || "Could not create collection link");
    } finally {
      setCreating(false);
    }
  };

  const recordShare = async () => {
    const progress = await api("post", "/onboarding/share-link");
    onShareRecorded?.(progress);
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" data-testid="collection-links">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-indigo-600" />
            <h2 className="font-display text-xl font-bold text-slate-950">Collection links</h2>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">Create a separate link for each channel or campaign to compare where reviews come from.</p>
        </div>
        <form onSubmit={createSource} className="flex w-full gap-2 sm:w-auto">
          <Input
            aria-label="Collection link name"
            maxLength={50}
            value={sourceName}
            onChange={(event) => setSourceName(event.target.value)}
            placeholder="e.g. Instagram"
            className="min-w-0 rounded-xl sm:w-52"
          />
          <Button
            type="submit"
            disabled={!profileId || creating || !sourceName.trim() || sources.length >= 30}
            className="shrink-0 rounded-xl bg-indigo-600 hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4 sm:mr-1" /><span className="hidden sm:inline">Create link</span>
          </Button>
        </form>
      </div>
      {sources.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
          No collection links are available.
        </p>
      ) : (
        <div className="mt-6 divide-y divide-slate-100">
          {sources.map((source) => {
            const url = collectionUrl(profileId, source.id);
            return (
              <div key={source.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800">{source.name}</p>
                  <p className="text-xs text-slate-500">
                    {source.review_count} review{source.review_count === 1 ? "" : "s"}
                    {source.average_rating !== null && source.average_rating !== undefined
                      ? ` · ${source.average_rating.toFixed(1)} average`
                      : ""}
                  </p>
                </div>
                <div className="flex max-w-full items-center gap-2">
                  <code className="max-w-[min(55vw,28rem)] truncate rounded-lg bg-slate-50 px-2.5 py-2 text-xs text-slate-600">{url}</code>
                  <CopyButton value={url} testId={`copy-collection-link-${source.id}`} onCopied={recordShare} />
                </div>
              </div>
            );
          })}
        </div>
      )}
      {sources.length >= 30 && <p className="mt-4 text-xs text-slate-500">You have reached the 30-link limit for this account.</p>}
    </section>
  );
}
