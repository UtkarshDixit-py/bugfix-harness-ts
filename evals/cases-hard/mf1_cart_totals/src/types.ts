/** A product in the catalog. Prices are written in dollars, e.g. 19.99. */
export interface Product {
  sku: string;
  name: string;
  price: number;
}

/** One line in a cart. */
export interface CartLine {
  product: Product;
  qty: number;
}

/** Everything checkout() works out. All amounts are integer cents. */
export interface Totals {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}
