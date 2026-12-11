/**
 * The menu entry a page belongs to: the longest address that is the page itself
 * or one of its parents, so `/communications-sent` does not also select
 * `/communication`.
 */
export function currentHref(pathname: string, hrefs: string[]): string | undefined {
  return hrefs
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}
