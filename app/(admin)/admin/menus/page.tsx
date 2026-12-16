import { getAllNavItems } from "@/lib/content/queries";
import { NavManager } from "@/components/admin/nav-manager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Menus — Admin" };

export default async function MenusPage() {
  const items = await getAllNavItems();

  return (
    <div className="p-10">
      <h1 className="text-display text-4xl mb-2">Menus</h1>
      <p className="text-stone text-sm mb-8 max-w-2xl">
        Habilite, desabilite e reordene os itens do menu principal do site.
      </p>
      <NavManager initial={items} />
    </div>
  );
}
