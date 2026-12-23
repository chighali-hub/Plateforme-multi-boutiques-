/**
 * Soumettre le paiement (phase 7) : `POST /public/shops/{slug}/orders/`, en multipart (la capture
 * du paiement est un fichier). Le serveur recalcule tout depuis la base — total, acompte, prix — ;
 * le client n'envoie que les produits, les quantités et le montant payé. Les erreurs métier
 * (panier changé, limite atteinte, fichier trop lourd) remontent en `ApiError` typée.
 */
import { useMutation } from "@tanstack/react-query";

import type { CartItemRequest } from "@/features/cart";
import { apiPost } from "@/shared/api/http";
import { useLanguage } from "@/shared/i18n";

import type { OrderCreated } from "./types";

export interface CreateOrderInput {
  items: CartItemRequest[];
  customerName: string;
  customerPhone: string;
  amountPaid: number;
  paymentProof: File;
  bankAccountId?: number | null;
  deliveryAddress?: string;
}

/** Mutation de soumission d'une commande ; renvoie la commande créée. */
export function useCreateOrder(slug: string) {
  const lang = useLanguage();
  return useMutation<OrderCreated, Error, CreateOrderInput>({
    mutationFn: (input) => {
      const form = new FormData();
      form.append("items", JSON.stringify(input.items));
      form.append("customer_name", input.customerName);
      form.append("customer_phone", input.customerPhone);
      form.append("amount_paid", String(input.amountPaid));
      form.append("payment_proof", input.paymentProof);
      if (input.bankAccountId != null) form.append("bank_account_id", String(input.bankAccountId));
      if (input.deliveryAddress) form.append("delivery_address", input.deliveryAddress);
      return apiPost("/public/shops/{slug}/orders/", form, { path: { slug }, query: { lang } });
    },
  });
}
