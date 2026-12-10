import { CheckoutShell } from '@/components/checkout/checkout-shell';
import { PaymentStatus } from '@/components/checkout/payment-status';
import { Suspense } from 'react';

/** The API sends donors here after the payment provider's page. */
export default function PaymentStatusPage() {
  return (
    <CheckoutShell>
      <Suspense fallback={null}>
        <PaymentStatus />
      </Suspense>
    </CheckoutShell>
  );
}
