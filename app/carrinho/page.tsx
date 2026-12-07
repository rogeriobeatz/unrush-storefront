import CartPageClient from "@/components/cart-page";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Sua Garagem — UNRUSH",
  description: "Confira suas peças UNRUSH antes de finalizar o pedido.",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return <CartPageClient />;
}
