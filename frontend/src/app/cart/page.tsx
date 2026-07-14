import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Cart } from "@/lib/types";
import { CartCheckoutButton } from "@/components/checkout/cart-checkout-button";
import { RemoveCartItemButton } from "@/components/checkout/remove-cart-item-button";
import { CartIcon } from "@/components/ui/icons";

export default async function CartPage() {
  await requireRole("ADMIN", "STUDENT");
  const cart = await apiFetch<Cart>("/api/cart");

  return (
    <main className="flex-1 bg-background">
      <div className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-6 py-12">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Your cart</h1>
          <p className="max-w-2xl text-muted">
            {cart.item_count === 0
              ? "Your cart is empty."
              : `${cart.item_count} item${cart.item_count === 1 ? "" : "s"} ready to check out.`}
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-4xl px-6 py-10">
        {cart.item_count === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/10 text-accent">
              <CartIcon className="h-6 w-6" />
            </span>
            <p className="text-muted">Nothing here yet.</p>
            <Link
              href="/courses"
              className="rounded-md bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
            >
              Browse courses
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="flex flex-col gap-3 lg:col-span-2">
              {cart.items.map((item) => {
                if (item.plan) {
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4"
                    >
                      <Link
                        href="/pricing"
                        className="flex-1 font-medium text-foreground hover:text-accent"
                      >
                        {item.plan.name} plan
                        <span className="ml-2 rounded-full bg-background px-2 py-0.5 text-xs text-muted">
                          Subscription
                        </span>
                      </Link>
                      <span className="text-sm font-semibold text-foreground">
                        {item.plan.currency} {item.plan.price}
                        <span className="font-normal text-muted"> / mo</span>
                      </span>
                      <RemoveCartItemButton itemId={item.id} />
                    </div>
                  );
                }

                const target = item.course ?? item.classroom!;
                const href = item.course ? `/courses/${target.slug}` : `/classrooms/${target.slug}`;
                const isFree = Number(target.price) === 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-4 rounded-xl border border-border bg-surface p-4"
                  >
                    <Link
                      href={href}
                      className="flex-1 font-medium text-foreground hover:text-accent"
                    >
                      {target.title}
                      <span className="ml-2 rounded-full bg-background px-2 py-0.5 text-xs text-muted">
                        {item.course ? "Course" : "Classroom"}
                      </span>
                    </Link>
                    <span className="text-sm font-semibold text-foreground">
                      {isFree ? "Free" : `${target.currency} ${target.price}`}
                    </span>
                    <RemoveCartItemButton itemId={item.id} />
                  </div>
                );
              })}
            </div>

            <aside className="h-fit rounded-xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-sm text-muted">Total</span>
                <span className="text-xl font-bold text-foreground">
                  {cart.currency} {cart.total_amount}
                </span>
              </div>
              <div className="pt-4">
                <CartCheckoutButton itemCount={cart.item_count} />
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
