import Link from "next/link";

import { CrownIcon } from "~/components/CrownIcon";

export function SiteHeader() {
  return (
    <header className="border-b border-[color:var(--border-soft)] bg-[color:var(--bg-cream)]">
      <div className="mx-auto flex max-w-3xl items-center px-6 py-3">
        <Link
          href="/"
          className="flex items-center gap-1 font-display text-xl font-bold text-[color:var(--brick)] hover:text-[color:var(--brick-deep)]"
        >
          <CrownIcon size={14} />
          clt
        </Link>
      </div>
    </header>
  );
}
