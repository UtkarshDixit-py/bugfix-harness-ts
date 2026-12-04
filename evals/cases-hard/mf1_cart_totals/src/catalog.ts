import type { Product } from "./types.ts";

const PRODUCTS: Product[] = [
  { sku: "LAMP", name: "Desk Lamp", price: 19.99 },
  { sku: "NOTE", name: "Notebook", price: 4.35 },
  { sku: "PEN", name: "Gel Pen", price: 1.5 },
  { sku: "MUG", name: "Ceramic Mug", price: 8.2 },
  { sku: "TAPE", name: "Washi Tape", price: 2.0 },
];

export function findProduct(sku: string): Product {
  const product = PRODUCTS.find((p) => p.sku === sku);
  if (!product) throw new Error(`Unknown SKU: ${sku}`);
  return product;
}

export function allProducts(): Product[] {
  return [...PRODUCTS];
}
