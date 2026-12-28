export function digitsWhatsApp(value: string): string {
  return value.replace(/\D/g, "");
}

export function waLink(phone: string, text: string): string {
  const digits = digitsWhatsApp(phone);
  const encoded = encodeURIComponent(text);
  if (digits.length >= 8) {
    const withCountry = digits.startsWith("54") ? digits : `54${digits}`;
    return `https://wa.me/${withCountry}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function waShare(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
