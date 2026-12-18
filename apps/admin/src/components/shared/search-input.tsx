"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

/** Búsqueda que actualiza la URL (?search=) con una pausa de 300 ms entre teclas. */
export function SearchInput({ placeholder }: { placeholder: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const initial = params.get("search") ?? "";
  const [value, setValue] = useState(initial);

  useEffect(() => {
    if (value === initial) return;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (value) next.set("search", value);
      else next.delete("search");
      next.delete("page");
      router.replace(`?${next}`);
    }, 300);
    return () => clearTimeout(timer);
  }, [value, initial, params, router]);

  return (
    <div className="relative w-full sm:max-w-xs">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        className="pl-8"
        aria-label={placeholder}
      />
    </div>
  );
}
