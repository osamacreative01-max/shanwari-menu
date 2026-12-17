"use client";

import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import CartDrawer from "@/components/site/CartDrawer";
import ItemDialog from "@/components/site/ItemDialog";
import TableMode from "@/components/site/TableMode";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TableMode />
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <CartDrawer />
      <ItemDialog />
    </>
  );
}
