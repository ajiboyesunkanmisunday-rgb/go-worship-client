import { CheckoutShell } from '@/components/checkout/checkout-shell';
import { PaymentOutcome } from '@/components/checkout/payment-status';

/** The API sends donors here when they leave the payment provider's page without paying. */
export default function PaymentCanceledPage() {
  return (
    <CheckoutShell>
      <PaymentOutcome
        tone="failure"
        title="Payment canceled"
        detail="Your gift was not completed."
      />
    </CheckoutShell>
  );
}
