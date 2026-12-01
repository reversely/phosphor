import { OrderFlow } from "@/components/order-flow";

export const metadata = { title: "Demo order" };

export default function OrderPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-12">
      <p className="text-[11px] tracking-[0.18em] text-copper uppercase">Mock checkout</p>
      <h1 className="mt-2 font-serif text-5xl tracking-tight">Ask for a quote that will not be built</h1>
      <p className="mt-3 max-w-xl text-cream/65">
        The number is parts plus a rough fab sketch for the board currently on your bench.
        Phosphor does not take payment and does not place fab orders.
      </p>
      <div className="mt-8">
        <OrderFlow />
      </div>
    </main>
  );
}
