import { MilanoAssistant } from "@/components/milano/assistant";

export default function CitiesLayout({ children }: LayoutProps<"/cities">) {
  return <MilanoAssistant>{children}</MilanoAssistant>;
}
