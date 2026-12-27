import type { ComponentPropsWithoutRef } from 'react';

/**
 * Uses a full document navigation for static exports.
 *
 * Vinext's client-side RSC navigation currently fails in the deployed static
 * build, so internal lab links must allow the browser to request the generated
 * HTML document directly.
 */
export function StaticLink({
  children,
  ...props
}: ComponentPropsWithoutRef<'a'>) {
  return <a aria-current={props.className === 'active' ? 'page' : undefined} {...props}>{children}</a>;
}
