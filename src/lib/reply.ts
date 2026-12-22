// Automatic customer replies — deterministic templates, no LLM.
//
// A lead-gen site has nobody on the tools, so a reply never quotes a price
// or promises the work. Two modes:
//   • Referral (default): siteConfig.referral names ONE local business we
//     send customers to ("say you came from <brand>") — those referred
//     customers are the documented leads behind the free-trial pitch.
//   • Partner (PARTNER_NAME + PARTNER_PHONE and/or PARTNER_EMAIL env):
//     the lead is forwarded and the customer is told the partner will call.
// Stages: handoff (first contact) · followup (anything after).

import { siteConfig } from "@/lib/site.config";

export type Lang = "fr" | "en";
export type Stage = "handoff" | "followup";

export function partner(): { name: string; phone?: string; email?: string } | null {
  const name = process.env.PARTNER_NAME;
  const phone = process.env.PARTNER_PHONE;
  const email = process.env.PARTNER_EMAIL;
  if (!name || (!phone && !email)) return null;
  return { name, phone, email };
}

function referral(): { name: string; phone: string; url?: string } | null {
  const r = siteConfig.referral;
  if (!r || !r.name || !r.phone || r.name.startsWith("__")) return null;
  return r;
}

export function detectLang(text: string, fallback: Lang = siteConfig.primaryLang): Lang {
  const t = ` ${text.toLowerCase()} `;
  const en = (t.match(/ (the|and|please|thanks|thank you|hi|hello|i need|quote|estimate|when|address|how much) /g) || []).length;
  const fr = (t.match(/ (le|la|les|et|merci|bonjour|svp|s'il|soumission|adresse|semaine|quand|combien) /g) || []).length;
  if (en > fr) return "en";
  if (fr > en) return "fr";
  return fallback;
}

const brand = (lang: Lang) => siteConfig[lang]?.brandName || siteConfig.city;
const tip = (lang: Lang) => (siteConfig.handoffTip?.[lang] ? ` ${siteConfig.handoffTip[lang]}` : "");

export function smsReply(lang: Lang, stage: Stage): string {
  const p = partner();
  const r = referral();
  const b = brand(lang);
  const info = `info@${siteConfig.domain}`;
  if (lang === "fr") {
    if (stage === "handoff") {
      if (p) return `${b} : merci, c'est noté! Notre partenaire ${p.name} vous contacte sous peu pour confirmer les détails et le prix. Pour toute question : ${info}. – Jérôme`;
      if (r) return `${b} : merci, c'est noté! Pour une soumission rapide, appelez notre partenaire ${r.name} au ${r.phone}${r.url ? ` (${r.url})` : ""}. Dites que vous venez de ${b}.${tip("fr")} – Jérôme`;
      return `${b} : merci, c'est noté! On vous revient sous peu avec un partenaire local pour votre demande. Pour toute question : ${info}. – Jérôme`;
    }
    if (p) return `${b} : merci! ${p.name} a bien vos coordonnées et vous contacte sous peu. Pour toute autre question : ${info}. – Jérôme`;
    if (r) return `${b} : merci! Notre partenaire : ${r.name} ${r.phone}${r.url ? ` (${r.url})` : ""}. Pour toute autre question : ${info}. – Jérôme`;
    return `${b} : merci! Pour toute autre question : ${info}. – Jérôme`;
  }
  if (stage === "handoff") {
    if (p) return `${b}: thanks, got it! Our partner ${p.name} will contact you shortly to confirm the details and price. Questions: ${info}. – Jérôme`;
    if (r) return `${b}: thanks, got it! For a fast quote, call our partner ${r.name} at ${r.phone}${r.url ? ` (${r.url})` : ""}. Mention ${b}.${tip("en")} – Jérôme`;
    return `${b}: thanks, got it! We'll get back to you shortly with a local partner for your request. Questions: ${info}. – Jérôme`;
  }
  if (p) return `${b}: thanks! ${p.name} has your details and will be in touch shortly. Other questions: ${info}. – Jérôme`;
  if (r) return `${b}: thanks! Our partner: ${r.name} ${r.phone}${r.url ? ` (${r.url})` : ""}. Other questions: ${info}. – Jérôme`;
  return `${b}: thanks! Other questions: ${info}. – Jérôme`;
}

export function emailHandoff(lang: Lang, firstName: string, comment: string): { subject: string; text: string } {
  const p = partner();
  const r = referral();
  const b = brand(lang);
  const quoted = comment ? (lang === "fr" ? `\n« ${comment} »\n` : `\n"${comment}"\n`) : "";
  if (lang === "fr") {
    const next = p
      ? `Notre partenaire ${p.name} a reçu votre demande et vous contactera sous peu pour confirmer les détails et le prix.`
      : r
        ? `Pour une soumission rapide, appelez notre partenaire ${r.name} au ${r.phone}${r.url ? ` (${r.url})` : ""}. Dites-leur que vous venez de ${b}.${tip("fr")}`
        : `Nous vous revenons sous peu avec un partenaire local pour votre demande.`;
    return {
      subject: `Votre demande — ${b}`,
      text: `Bonjour ${firstName},

Merci d'avoir communiqué avec nous via ${siteConfig.domain}. Nous avons bien reçu votre demande :${quoted}
${next}

Si vous avez une question, répondez à ce courriel ou écrivez-nous par texto au ${siteConfig.phoneDisplay}.

Merci,
Jérôme
${b}
${siteConfig.phoneDisplay} · ${siteConfig.domain}`,
    };
  }
  const next = p
    ? `Our partner ${p.name} has your request and will contact you shortly to confirm the details and price.`
    : r
      ? `For a fast quote, call our partner ${r.name} at ${r.phone}${r.url ? ` (${r.url})` : ""}. Tell them you came from ${b}.${tip("en")}`
      : `We'll get back to you shortly with a local partner for your request.`;
  return {
    subject: `Your request — ${b}`,
    text: `Hi ${firstName},

Thanks for reaching out through ${siteConfig.domain}. We've received your request:${quoted}
${next}

Any question, reply to this email or text us at ${siteConfig.phoneDisplay}.

Thanks,
Jérôme
${b}
${siteConfig.phoneDisplay} · ${siteConfig.domain}`,
  };
}

export function textToHtml(text: string): string {
  const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return text.split("\n").map((l) => (l.trim() === "" ? "<br/>" : `<p style="margin:0 0 10px">${esc(l)}</p>`)).join("");
}
