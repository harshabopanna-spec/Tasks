"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

type Props = { href: string; children: React.ReactNode };

const base = "truncate rounded-md px-2 py-1";
const idle = `${base} text-stone-700 hover:bg-stone-100`;
const active = `${base} bg-stone-200 font-medium`;

/**
 * Sidebar link that highlights when it's the current page. The current URL
 * is only known at request time, so the highlight streams in behind
 * Suspense; until then the plain link is shown.
 */
export function NavLink(props: Props) {
  return (
    <Suspense fallback={<Link href={props.href} className={idle}>{props.children}</Link>}>
      <ActiveAwareLink {...props} />
    </Suspense>
  );
}

function ActiveAwareLink({ href, children }: Props) {
  const isActive = usePathname() === href;
  return (
    <Link href={href} className={isActive ? active : idle}>
      {children}
    </Link>
  );
}
