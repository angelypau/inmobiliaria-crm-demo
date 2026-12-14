"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { Search, Building2, UserCheck, UserSquare2, Loader2 } from "lucide-react";

interface SearchResult {
  id: string;
  name: string;
  sub?: string;
  type: "property" | "lead" | "owner";
  href: string;
}

interface SearchResponse {
  properties: SearchResult[];
  leads: SearchResult[];
  owners: SearchResult[];
}

const EMPTY: SearchResponse = { properties: [], leads: [], owners: [] };

const TYPE_LABELS: Record<string, string> = {
  properties: "Propiedades",
  leads: "Leads",
  owners: "Propietarios",
};

const TYPE_ICONS: Record<string, typeof Building2> = {
  properties: Building2,
  leads: UserCheck,
  owners: UserSquare2,
};

export function CommandSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResponse>(EMPTY);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  function close() {
    setOpen(false);
    setQuery("");
    setResults(EMPTY);
  }

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults(EMPTY);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (res.ok) setResults(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  function handleQueryChange(value: string) {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(value), 250);
  }

  function navigate(href: string) {
    close();
    router.push(href);
  }

  const total = results.properties.length + results.leads.length + results.owners.length;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer"
      >
        <Search className="h-4 w-4" />
        <span className="hidden sm:inline">Buscar…</span>
        <kbd className="hidden sm:inline-flex h-5 items-center gap-0.5 rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] bg-black/50" onClick={close}>
          <div
            className="fixed left-1/2 top-[20%] w-full max-w-lg -translate-x-1/2"
            onClick={(e) => e.stopPropagation()}
          >
            <Command className="rounded-xl border bg-card shadow-2xl overflow-hidden">
              <div className="flex items-center gap-2 border-b px-4 py-3">
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                ) : (
                  <Search className="h-4 w-4 text-muted-foreground" />
                )}
                <Command.Input
                  ref={inputRef}
                  value={query}
                  onValueChange={handleQueryChange}
                  placeholder="Buscar propiedades, leads, propietarios…"
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
              </div>

              <Command.List className="max-h-80 overflow-y-auto p-2">
                {query.length >= 2 && !loading && total === 0 && (
                  <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
                    Sin resultados para &ldquo;{query}&rdquo;
                  </Command.Empty>
                )}

                {(["properties", "leads", "owners"] as const).map((group) => {
                  const items = results[group];
                  if (items.length === 0) return null;
                  const Icon = TYPE_ICONS[group];
                  return (
                    <Command.Group key={group} heading={TYPE_LABELS[group]} className="mb-2">
                      {items.map((item) => (
                        <Command.Item
                          key={item.id}
                          value={item.name}
                          onSelect={() => navigate(item.href)}
                          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm cursor-pointer data-[selected=true]:bg-accent"
                        >
                          <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{item.name}</p>
                            {item.sub && (
                              <p className="truncate text-xs text-muted-foreground">{item.sub}</p>
                            )}
                          </div>
                        </Command.Item>
                      ))}
                    </Command.Group>
                  );
                })}
              </Command.List>

              <div className="border-t px-4 py-2 text-xs text-muted-foreground">
                <kbd className="rounded border bg-muted px-1">↑↓</kbd> navegar ·{" "}
                <kbd className="rounded border bg-muted px-1">↵</kbd> abrir ·{" "}
                <kbd className="rounded border bg-muted px-1">esc</kbd> cerrar
              </div>
            </Command>
          </div>
        </div>
      )}
    </>
  );
}
