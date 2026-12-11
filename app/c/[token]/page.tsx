import { CheckoutShell } from '@/components/checkout/checkout-shell';
import { PaymentLinkGiving } from '@/components/checkout/payment-link-giving';

/** A church's shareable payment link, and the address its QR code opens. */
export default async function PaymentLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  return (
    <CheckoutShell>
      <PaymentLinkGiving token={token} />
    </CheckoutShell>
  );
}
