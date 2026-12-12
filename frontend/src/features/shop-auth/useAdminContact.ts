import { useState } from "react";

import { readShopLock, type ShopLockCode } from "@/shared/auth";

import { usePlatformInfo } from "./api";

export interface AdminContact {
  /** Date d'expiration (ISO 8601), connue seulement par les `details` de l'erreur. */
  expiredAt?: string;
  /** Numéro WhatsApp de l'administrateur, tel que l'API le donne. */
  phone?: string;
  /** Lien `https://wa.me/…` prêt à l'emploi. */
  whatsappUrl?: string;
  /** E-mail de l'administration, montré quand on n'a pas le WhatsApp des `details`. */
  email?: string;
  /** Contacts en cours de chargement. */
  isPending: boolean;
}

/**
 * Contacts de l'administration pour `/compte-expire` et `/compte-bloque` (03 §3.3, Q11) :
 * - d'abord les `details` de l'erreur, gardés dans `sessionStorage` par la session ;
 * - sinon (page ouverte directement, rechargée, ou `details` sans WhatsApp) :
 *   `GET /public/platform-info/`, sans date, avec le WhatsApp et l'e-mail de l'administrateur.
 * Un champ vide (`""`) de l'API est traité comme absent.
 */
export function useAdminContact(code: ShopLockCode): AdminContact {
  const [lock] = useState(readShopLock);
  const details = lock?.code === code ? lock.details : undefined;
  const fromDetails = Boolean(details?.whatsapp_url);
  const info = usePlatformInfo({ enabled: !fromDetails });

  if (fromDetails) {
    return {
      expiredAt: details?.expired_at,
      phone: details?.admin_whatsapp || undefined,
      whatsappUrl: details?.whatsapp_url,
      isPending: false,
    };
  }
  return {
    expiredAt: details?.expired_at,
    phone: info.data?.admin_whatsapp || undefined,
    whatsappUrl: info.data?.admin_whatsapp_url || undefined,
    email: info.data?.admin_contact_email || undefined,
    isPending: info.isPending,
  };
}
