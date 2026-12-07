import CheckoutPageClient from "@/components/checkout-page";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Finalizar pedido — UNRUSH",
  description: "Informe a entrega e finalize seu pedido UNRUSH.",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return <CheckoutPageClient />;
}
