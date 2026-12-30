import { House,Dumbbell,Briefcase,User,Heart,ShoppingCart,Book,Car,Star,Leaf,Folder } from "lucide-react";
const icons={house:House,dumbbell:Dumbbell,briefcase:Briefcase,user:User,heart:Heart,"shopping-cart":ShoppingCart,book:Book,car:Car,star:Star,leaf:Leaf};
export function CategoryIcon({icon,color,size=20}:{icon:string;color:string;size?:number}){
  const Icon=icons[icon as keyof typeof icons]??Folder;
  return <Icon size={size} style={{color}} aria-hidden="true"/>;
}
