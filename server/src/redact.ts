/** Removes secrets before a message is sent to the model or stored. */
const HIDDEN = "[hidden]";

function luhn(digits: string) {
  let sum = 0;
  [...digits].reverse().forEach((c, i) => {
    let n = +c * (i % 2 ? 2 : 1);
    if (n > 9) n -= 9;
    sum += n;
  });
  return sum % 10 === 0;
}

export function redact(text: string): { text: string; count: number } {
  let count = 0;
  const hide = () => (count++, HIDDEN);
  let out = text;

  // Payment card numbers
  out = out.replace(/\b(?:\d[ -]?){12,18}\d\b/g, (m) => (luhn(m.replace(/\D/g, "")) ? hide() : m));
  // Aadhaar written in groups of four
  out = out.replace(/\b\d{4}[ -]\d{4}[ -]\d{4}\b/g, hide);

  // Numbers that follow or precede a secret keyword
  const key = "(?:otp|o\\.t\\.p|upi\\s*pin|atm\\s*pin|pin|cvv|password|passcode|account\\s*(?:no|number)|a\\/c|aadhaar|aadhar)";
  if (new RegExp(`\\b${key}\\b|ओटीपी|पासवर्ड|पिन`, "i").test(out)) {
    out = out.replace(/\b\d{3,18}\b/g, (m, offset: number, all: string) => {
      // keep years and clock times
      if (/^20\d\d$/.test(m) || all[offset - 1] === ":") return m;
      return hide();
    });
  }
  // "password is Sharma@123"
  out = out.replace(/\b(password|passcode|pwd)(\s*(?:is|hai|:|=|-)\s*)(?!\[hidden\])(\S+)/gi, (_m, k, sep) => (count++, `${k}${sep}${HIDDEN}`));
  return { text: out, count };
}
