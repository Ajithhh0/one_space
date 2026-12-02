import { Banknote, CreditCard, Landmark } from "lucide-react";
import type { PaymentSource } from "@/lib/validations/expense";

const paymentSourceIcons: Record<PaymentSource, typeof CreditCard> = {
  BANK_ACCOUNT: Landmark,
  CREDIT_CARD: CreditCard,
  CASH: Banknote,
};

export function PaymentMethodIcon({
  method,
  className,
}: {
  method: PaymentSource;
  className?: string;
}) {
  const Icon = paymentSourceIcons[method];
  return <Icon className={className} />;
}
