import { Banknote, CreditCard, Landmark, QrCode } from "lucide-react";
import type { PaymentMethod } from "@/lib/validations/expense";

const paymentMethodIcons: Record<PaymentMethod, typeof CreditCard> = {
  UPI: QrCode,
  CREDIT_CARD: CreditCard,
  DEBIT_CARD: Landmark,
  CASH: Banknote,
};

export function PaymentMethodIcon({
  method,
  className,
}: {
  method: PaymentMethod;
  className?: string;
}) {
  const Icon = paymentMethodIcons[method];
  return <Icon className={className} />;
}
