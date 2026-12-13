export default function CitiesLayout({ children }: LayoutProps<"/cities">) {
  // The assistant for these pages lives in the app layout, so it outlives them.
  return children;
}
