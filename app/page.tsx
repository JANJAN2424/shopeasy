import type { Metadata } from "next";
import Storefront from "../components/storefront";

export const metadata: Metadata = {
  title: "Shop",
  description: "Explore thoughtful finds for everyday life at ShopEasy.",
};

export default function Home() {
  return <Storefront />;
}
