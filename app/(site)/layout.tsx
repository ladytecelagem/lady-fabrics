import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { getNavItems } from "@/lib/content/queries";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const messages = await getMessages();
  const navItems = await getNavItems();
  return (
    <NextIntlClientProvider messages={messages}>
      <SmoothScroll />
      <Navbar items={navItems} />
      <main className="pt-20">{children}</main>
      <Footer items={navItems} />
    </NextIntlClientProvider>
  );
}
