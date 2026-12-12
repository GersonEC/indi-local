import { MilanoAssistant } from "@/components/milano/assistant";

export default function MilanoLayout({ children }: LayoutProps<"/milano">) {
  return <MilanoAssistant>{children}</MilanoAssistant>;
}
