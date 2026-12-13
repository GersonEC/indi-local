import { Suspense } from "react";
import { HeaderBar, RoutedHeader } from "./header-bar";

/** The site header. Over a city map it steps aside, leaving only the logo floating on the map. */
export function Header() {
  return (
    <Suspense fallback={<HeaderBar overMap={false} />}>
      <RoutedHeader />
    </Suspense>
  );
}
