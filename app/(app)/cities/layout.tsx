import { CityAssistant } from "@/components/milano/assistant";

export default function CitiesLayout({ children }: LayoutProps<"/cities">) {
  return <CityAssistant>{children}</CityAssistant>;
}
