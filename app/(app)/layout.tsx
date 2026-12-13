import { Header } from "@/components/header";
import { CityAssistant } from "@/components/milano/assistant";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    // The assistant sits above every page, so its conversation is not lost on the way between them.
    <CityAssistant>
      <Header />
      <main className="flex flex-1 flex-col">{children}</main>
    </CityAssistant>
  );
}
