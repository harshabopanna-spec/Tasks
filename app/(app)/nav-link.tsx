"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

type Props = { href: string; children: React.ReactNode };

const base = "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-ink";
const idle = `${base} hover:bg-active/60`;
const active = `${base} bg-active font-medium`;

/**
 * Sidebar link that highlights when it's the current page. The current URL
 * is only known at request time, so the highlight streams in behind
 * Suspense; until then the plain link is shown.
 */
export function NavLink(props: Props) {
  return (
    <Suspense
      fallback={
        <Link href={props.href} className={idle}>
          {props.children}
        </Link>
      }
    >
      <ActiveAwareLink {...props} />
    </Suspense>
  );
}

function ActiveAwareLink({ href, children }: Props) {
  const isActive = usePathname() === href;
  return (
    <Link
      href={href}
      className={isActive ? active : idle}
      aria-current={isActive ? "page" : undefined}
    >
      {children}
    </Link>
  );
}
