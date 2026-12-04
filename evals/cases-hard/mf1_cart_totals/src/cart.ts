import { findProduct } from "./catalog.ts";
import { toCents } from "./money.ts";
import type { CartLine } from "./types.ts";
import { sumBy } from "./util/array.ts";

export class Cart {
  private lines: CartLine[] = [];

  add(sku: string, qty = 1): this {
    if (!Number.isInteger(qty) || qty <= 0) throw new Error("qty must be a positive integer");
    const existing = this.lines.find((l) => l.product.sku === sku);
    if (existing) existing.qty += qty;
    else this.lines.push({ product: findProduct(sku), qty });
    return this;
  }

  remove(sku: string): this {
    this.lines = this.lines.filter((l) => l.product.sku !== sku);
    return this;
  }

  items(): CartLine[] {
    return this.lines.map((l) => ({ product: l.product, qty: l.qty }));
  }

  /** Subtotal in integer cents, before discounts and tax. */
  subtotalCents(): number {
    return sumBy(this.lines, (l) => toCents(l.product.price) * l.qty);
  }
}
