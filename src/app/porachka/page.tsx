import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { buildMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const generateMetadata = () =>
  buildMeta({ title: "Завършване на поръчката | LoveZone", description: "Поръчка на LoveZone с наложен платеж или карта.", path: "/porachka", noindex: true });

export default function CheckoutPage() {
  return <CheckoutForm />;
}
