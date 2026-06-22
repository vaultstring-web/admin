"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function GlobalSearch() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (UUID_RE.test(q)) {
      router.push(`/transactions?q=${encodeURIComponent(q)}`);
      return;
    }
    if (q.includes("@")) {
      router.push(`/users?q=${encodeURIComponent(q)}`);
      return;
    }
    router.push(`/transactions?q=${encodeURIComponent(q)}`);
  };

  return (
    <form onSubmit={onSubmit} className="relative hidden md:block">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search user email or tx ref…"
        className="h-9 w-56 pl-8 text-xs"
        aria-label="Global search"
      />
    </form>
  );
}
