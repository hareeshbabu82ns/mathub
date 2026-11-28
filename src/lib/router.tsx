"use client";

/**
 * Small react-router-compatible surface on top of the Next.js App Router.
 * The screens were written against react-router; this keeps their call
 * sites (`<Link to>`, `useNavigate`, `useSearchParams` tuple, …) unchanged.
 */
import NextLink from "next/link";
import {
  useParams as useNextParams,
  usePathname,
  useRouter,
  useSearchParams as useNextSearchParams,
} from "next/navigation";
import { useEffect, type ComponentProps, type ReactNode } from "react";

type AnchorProps = Omit<ComponentProps<typeof NextLink>, "href">;

export function Link({ to, ...rest }: AnchorProps & { to: string }) {
  return <NextLink href={to} {...rest} />;
}

interface NavLinkProps extends Omit<AnchorProps, "className" | "children"> {
  to: string;
  end?: boolean;
  className?: string | ((s: { isActive: boolean }) => string);
  children?: ReactNode | ((s: { isActive: boolean }) => ReactNode);
}

export function NavLink({ to, end, className, children, ...rest }: NavLinkProps) {
  const pathname = usePathname() ?? "/";
  const isActive = end ? pathname === to : pathname === to || pathname.startsWith(to.endsWith("/") ? to : to + "/");
  return (
    <NextLink
      href={to}
      aria-current={isActive ? "page" : undefined}
      className={typeof className === "function" ? className({ isActive }) : className}
      {...rest}
    >
      {typeof children === "function" ? children({ isActive }) : children}
    </NextLink>
  );
}

export function useNavigate() {
  const router = useRouter();
  return (to: string | number, opts?: { replace?: boolean }) => {
    if (typeof to === "number") {
      if (to < 0) router.back();
      else router.forward();
      return;
    }
    if (opts?.replace) router.replace(to);
    else router.push(to);
  };
}

export function Navigate({ to, replace }: { to: string; replace?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (replace) router.replace(to);
    else router.push(to);
  }, [router, to, replace]);
  return null;
}

export function useParams<T extends Record<string, string> = Record<string, string>>(): Partial<T> {
  const p = useNextParams() ?? {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(p)) out[k] = Array.isArray(v) ? v.join("/") : String(v);
  return out as Partial<T>;
}

export function useLocation() {
  const pathname = usePathname() ?? "/";
  const sp = useNextSearchParams();
  const search = sp?.toString() ? `?${sp.toString()}` : "";
  return { pathname, search };
}

type ParamsInit = URLSearchParams | Record<string, string> | ((prev: URLSearchParams) => URLSearchParams | Record<string, string>);

export function useSearchParams(): [URLSearchParams, (next: ParamsInit, opts?: { replace?: boolean }) => void] {
  const router = useRouter();
  const pathname = usePathname() ?? "/";
  const current = new URLSearchParams(useNextSearchParams()?.toString() ?? "");
  const set = (next: ParamsInit, opts?: { replace?: boolean }) => {
    const value = typeof next === "function" ? next(new URLSearchParams(current)) : next;
    const qs = new URLSearchParams(value as Record<string, string>).toString();
    const url = qs ? `${pathname}?${qs}` : pathname;
    // react-router defaults to push; tab switches feel better as replace.
    if (opts?.replace === false) router.push(url, { scroll: false });
    else router.replace(url, { scroll: false });
  };
  return [current, set];
}
