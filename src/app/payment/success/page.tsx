import { Suspense } from "react";
import PaymentSuccessView from "@/components/PaymentSuccessView";

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg px-4 py-14 text-center text-sm text-stone-500">
          Verifying your payment...
        </div>
      }
    >
      <PaymentSuccessView />
    </Suspense>
  );
}
