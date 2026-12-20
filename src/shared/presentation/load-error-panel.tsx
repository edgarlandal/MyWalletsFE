import Link from 'next/link';
import { RefreshCw } from 'lucide-react';

/** A failed load must never pass for real data ($0.00, "no accounts"); say so and offer a retry. */
export function LoadErrorPanel({ title, retryHref }: { title: string; retryHref: string }) {
  return <section className="panel error-state" role="alert">
    <div><h2>{title}</h2><p>No pudimos conectar con el servicio. Tus datos no se modificaron.</p></div>
    <Link className="button secondary" href={retryHref} prefetch={false}><RefreshCw size={15} aria-hidden="true" />Reintentar</Link>
  </section>;
}
