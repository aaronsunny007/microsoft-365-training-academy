import { Link } from "react-router-dom";
import { useTitle } from "@/components/ui/layout";

export function NotFoundPage() {
  useTitle("Page not found");
  return (
    <main id="main" className="grid min-h-screen place-items-center p-6 text-center">
      <div><p className="font-display text-8xl italic text-terracotta">404</p><h1 className="mt-1 text-3xl">We could not find that page</h1>
        <p className="mt-2 text-ink-soft">It may have moved, or you may not have access to it.</p><Link to="/" className="mt-4 inline-block font-medium">Go to the home page</Link></div>
    </main>
  );
}
