import { requireAuthenticatedUser } from "@/lib/auth-session";
import { getMyRepository } from "@/db/session";
import { ViewHeading } from "@/components/navigation/view";
import { CategoryManager } from "@/components/categories/category-manager";
export default async function CategoriesPage(){
  await requireAuthenticatedUser();
  const repo=process.env.DATABASE_URL?await getMyRepository():null;
  const categories=repo?await repo.listCategories():[];
  return <><ViewHeading title="Categorías"/><CategoryManager categories={categories}/></>;
}
