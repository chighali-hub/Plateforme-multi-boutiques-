import { describe, expect, it } from "vitest";

import { buildWhatsAppUrl, encodeQueryValue } from "./whatsapp";

describe("lien WhatsApp", () => {
  it("lien WhatsApp sans texte, comme build_whatsapp_url", () => {
    expect(buildWhatsAppUrl("36123456")).toBe("https://wa.me/22236123456");
    expect(buildWhatsAppUrl("36123456", "")).toBe("https://wa.me/22236123456");
  });

  it("texte encodé comme quote(text, safe='') de Python", () => {
    // Valeurs obtenues avec urllib.parse.quote(text, safe="").
    expect(buildWhatsAppUrl("22334455", "Bonjour, je veux recharger (12 mois) !")).toBe(
      "https://wa.me/22222334455?text=Bonjour%2C%20je%20veux%20recharger%20%2812%20mois%29%20%21",
    );
    expect(encodeQueryValue("a/b?c=d&e#f*'~-_.")).toBe("a%2Fb%3Fc%3Dd%26e%23f%2A%27~-_.");
    expect(encodeQueryValue("مرحبا")).toBe("%D9%85%D8%B1%D8%AD%D8%A8%D8%A7");
    expect(encodeQueryValue("Café é")).toBe("Caf%C3%A9%20%C3%A9");
  });
});
