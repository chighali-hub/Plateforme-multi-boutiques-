import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeAll, describe, expect, it } from "vitest";

import type { ShopLock } from "@/shared/auth";
import { axe } from "@/test/axe";
import { apiErrorBody, makePlatformInfo } from "@/test/factories";
import { PRELOAD_TIMEOUT, preloadLazyModules } from "@/test/preload";
import { renderRoute } from "@/test/render";
import { server } from "@/test/server";

const PLATFORM_INFO = "*/api/v1/public/platform-info/";
const SHOP_LOCK_KEY = "pmb:shop-lock";
/** Numéro isolé de gauche à droite (LRI … PDI), pour le texte arabe. */
const phone = (shown: string) => `⁦${shown}⁩`;

/** `Intl` place une marque droite-à-gauche (U+200F) après le jour et le mois en arabe. */
const AR_DATE = "20\u200f/12\u200f/2026";

const expiredLock: ShopLock = {
  code: "SHOP_EXPIRED",
  details: {
    expired_at: "2026-12-20T10:00:00+00:00",
    admin_whatsapp: "36123456",
    whatsapp_url: "https://wa.me/22236123456?text=Recharge",
  },
};

function storeLock(lock: ShopLock) {
  window.sessionStorage.setItem(SHOP_LOCK_KEY, JSON.stringify(lock));
}

/** Compte les appels à platform-info pendant le test. */
function countPlatformInfoCalls(info = makePlatformInfo()) {
  const calls = { count: 0 };
  server.use(
    http.get(PLATFORM_INFO, () => {
      calls.count += 1;
      return HttpResponse.json(info);
    }),
  );
  return calls;
}

async function heading(name: string) {
  return screen.findByRole("heading", { level: 1, name });
}

beforeAll(preloadLazyModules, PRELOAD_TIMEOUT);

describe("/compte-expire", () => {
  it("avec les details : date, numéro, WhatsApp de l'erreur, sans appel à l'API", async () => {
    storeLock(expiredLock);
    const calls = countPlatformInfoCalls();
    const { container } = await renderRoute("/compte-expire", { session: null });

    const title = await heading("Votre compte a expiré");
    expect(title.closest("[data-space]")).toHaveAttribute("data-space", "public");
    // Illustration account-expired (sablier écoulé), décorative.
    expect(title.closest("section")?.querySelector("[aria-hidden='true'] > svg")).not.toBeNull();
    expect(
      screen.getByText(
        `Ce compte a expiré le 20/12/2026. Pour le recharger, contactez le ${phone("+222 36 12 34 56")}.`,
      ),
    ).toBeInTheDocument();
    const whatsapp = screen.getByRole("link", { name: /Contacter sur WhatsApp/ });
    expect(whatsapp).toHaveAttribute("href", "https://wa.me/22236123456?text=Recharge");
    expect(whatsapp).toHaveAttribute("target", "_blank");
    expect(whatsapp).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "Aller à la connexion" })).toHaveAttribute(
      "href",
      "/connexion",
    );
    expect(screen.queryByText("E-mail de l'administration")).not.toBeInTheDocument();
    expect(calls.count).toBe(0);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("en arabe, chiffres latins et numéro isolé", async () => {
    storeLock(expiredLock);
    await renderRoute("/compte-expire", { session: null, lang: "ar" });
    await heading("انتهت صلاحية حسابك");
    expect(
      screen.getByText(
        `انتهت صلاحية هذا الحساب في ${AR_DATE}. لتجديده، تواصل مع الرقم ${phone("+222 36 12 34 56")}.`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /التواصل عبر واتساب/ })).toBeInTheDocument();
  });

  it("sans details (ouverte directement) : platform-info, sans date, WhatsApp et e-mail", async () => {
    const calls = countPlatformInfoCalls();
    const { container } = await renderRoute("/compte-expire", { session: null });
    await heading("Votre compte a expiré");
    expect(
      await screen.findByText(
        `Ce compte a expiré. Pour le recharger, contactez le ${phone("+222 22 33 44 55")}.`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Contacter sur WhatsApp/ })).toHaveAttribute(
      "href",
      "https://wa.me/22222334455",
    );
    expect(screen.getByText("E-mail de l'administration")).toBeInTheDocument();
    expect(screen.getByText("contact@plateforme.mr")).toHaveAttribute("dir", "ltr");
    // Texte, pas de lien mailto: construit à partir des données (08 §3).
    expect(screen.queryByRole("link", { name: "contact@plateforme.mr" })).not.toBeInTheDocument();
    expect(calls.count).toBe(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("chargement : zone aria-busy pendant la requête", async () => {
    let answer: () => void = () => undefined;
    const answered = new Promise<void>((resolve) => {
      answer = resolve;
    });
    server.use(
      http.get(PLATFORM_INFO, async () => {
        await answered;
        return HttpResponse.json(makePlatformInfo());
      }),
    );
    const { container } = await renderRoute("/compte-expire", { session: null });
    await heading("Votre compte a expiré");
    expect(container.querySelector("[aria-busy='true']")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Chargement…");
    answer();
    expect(await screen.findByText("contact@plateforme.mr")).toBeInTheDocument();
    expect(container.querySelector("[aria-busy='true']")).toBeNull();
  });

  it("admin_whatsapp vide : pas de bouton WhatsApp, seulement l'e-mail", async () => {
    countPlatformInfoCalls(makePlatformInfo({ admin_whatsapp: "", admin_whatsapp_url: "" }));
    await renderRoute("/compte-expire", { session: null });
    expect(
      await screen.findByText("Ce compte a expiré. Pour le recharger, contactez l'administrateur."),
    ).toBeInTheDocument();
    expect(screen.getByText("contact@plateforme.mr")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /WhatsApp/ })).not.toBeInTheDocument();
  });

  it("details avec date mais sans WhatsApp : la date reste, l'e-mail vient de platform-info", async () => {
    storeLock({ code: "SHOP_EXPIRED", details: { expired_at: "2026-12-20T10:00:00+00:00" } });
    countPlatformInfoCalls(makePlatformInfo({ admin_whatsapp: "", admin_whatsapp_url: "" }));
    await renderRoute("/compte-expire", { session: null });
    expect(
      await screen.findByText(
        "Ce compte a expiré le 20/12/2026. Pour le recharger, contactez l'administrateur.",
      ),
    ).toBeInTheDocument();
    expect(await screen.findByText("contact@plateforme.mr")).toBeInTheDocument();
  });

  it("details d'un autre verrou ou date illisible : ignorés", async () => {
    storeLock({ code: "SHOP_BLOCKED", details: expiredLock.details });
    const calls = countPlatformInfoCalls();
    const { unmount } = await renderRoute("/compte-expire", { session: null });
    expect(
      await screen.findByText(
        `Ce compte a expiré. Pour le recharger, contactez le ${phone("+222 22 33 44 55")}.`,
      ),
    ).toBeInTheDocument();
    expect(calls.count).toBe(1);
    unmount();

    storeLock({ code: "SHOP_EXPIRED", details: { ...expiredLock.details, expired_at: "demain" } });
    await renderRoute("/compte-expire", { session: null });
    expect(
      await screen.findByText(
        `Ce compte a expiré. Pour le recharger, contactez le ${phone("+222 36 12 34 56")}.`,
      ),
    ).toBeInTheDocument();
  });

  it("platform-info en échec : texte sans contact, lien de connexion", async () => {
    server.use(
      http.get(PLATFORM_INFO, () =>
        HttpResponse.json(apiErrorBody("SERVER_ERROR"), { status: 500 }),
      ),
    );
    await renderRoute("/compte-expire", { session: null });
    expect(
      await screen.findByText(
        "Ce compte a expiré. Pour le recharger, contactez l'administrateur.",
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /WhatsApp/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aller à la connexion" })).toBeInTheDocument();
  });
});

describe("/compte-bloque", () => {
  it("avec les details : texte de 03 §3.3 et WhatsApp de l'erreur", async () => {
    storeLock({
      code: "SHOP_BLOCKED",
      details: { admin_whatsapp: "36123456", whatsapp_url: "https://wa.me/22236123456" },
    });
    const calls = countPlatformInfoCalls();
    const { container } = await renderRoute("/compte-bloque", { session: null });
    const title = await heading("Votre compte est bloqué");
    expect(title.closest("section")?.querySelector("[aria-hidden='true'] > svg")).not.toBeNull();
    expect(
      screen.getByText("Votre compte a été bloqué. Contactez l'administration."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Contacter sur WhatsApp/ })).toHaveAttribute(
      "href",
      "https://wa.me/22236123456",
    );
    expect(calls.count).toBe(0);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("sans details : WhatsApp et e-mail de platform-info ; en arabe", async () => {
    await renderRoute("/compte-bloque", { session: null, lang: "ar" });
    await heading("حسابك محظور");
    expect(screen.getByText("تم حظر حسابك. تواصل مع الإدارة.")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /التواصل عبر واتساب/ })).toHaveAttribute(
      "href",
      "https://wa.me/22222334455",
    );
    expect(screen.getByText("البريد الإلكتروني للإدارة")).toBeInTheDocument();
  });
});
