import type { Metadata } from "next";
import { WishlistView } from "@/components/planner/wishlist-view";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Tudo o que você deseja, num só lugar.",
};

export default function WishlistPage() {
  return <WishlistView />;
}
