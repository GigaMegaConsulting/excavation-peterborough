import { NextResponse } from "next/server";
import { siteConfig } from "@/lib/site.config";
import { sendSms, parseTwilioForm, outboundBodiesTo } from "@/lib/twilio";
import { smsReply } from "@/lib/reply";

// <Record action="/api/voice/recorded"> — fires the moment a voicemail ends.
// Texts the caller immediately (handoff on first contact, followup after),
// then returns the farewell TwiML. Transcription + owner email happen in
// /api/voice/recording-ready once Twilio has finished storing the audio.

export const runtime = "nodejs";

// The site's main language is spoken first, and the text that follows is in
// that language too: a voicemail tells us nothing about the caller's language
// at this point, so an English-first site must not answer in French.
function twiml(): string {
  const fr = `<Say voice="Polly.Chantal" language="fr-CA">Merci, un texto avec les prochaines étapes vous est envoyé à l'instant.</Say>`;
  const en = `<Say voice="Polly.Joanna" language="en-US">Thanks, a text with next steps is on its way to you now.</Say>`;
  const [first, second] = siteConfig.primaryLang === "en" ? [en, fr] : [fr, en];
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  ${first}
  ${second}
  <Hangup/>
</Response>`;
}
const xml = (b: string) => new NextResponse(b, { headers: { "Content-Type": "text/xml; charset=utf-8" } });

export async function POST(req: Request) {
  let p: Record<string, string> = {};
  try {
    p = await parseTwilioForm(req);
  } catch (err) {
    console.error("[voice/recorded] failed to parse body", err);
  }
  const from = p.From || "";
  // A few seconds of recording from a number outside Canada is an automated
  // call: no text is sent (it would not be delivered anyway).
  const country = p.FromCountry || p.CallerCountry || "";
  const automated = country !== "" && country !== "CA" && Number(p.RecordingDuration || 0) <= 6;
  if (automated) console.log("[voice/recorded] short call from outside Canada, no text sent:", from);
  if (!automated && /^\+\d{8,15}$/.test(from)) {
    const prior = await outboundBodiesTo(siteConfig.phone, from);
    const stage = prior.some((b) => /partenaire|partner/i.test(b)) ? "followup" : "handoff";
    const r = await sendSms({ from: siteConfig.phone, to: from, body: smsReply(siteConfig.primaryLang, stage) });
    if (!r.ok) console.error("[voice/recorded] sms failed:", r.error);
  }
  return xml(twiml());
}

export async function GET() {
  return xml(twiml());
}
