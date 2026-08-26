/**
 * Formats Dominican and international phone numbers into proper WhatsApp wa.me links
 * Supports 809, 829, 849 (Dominican Republic) or international formats (+1, etc.)
 */
export function formatWhatsAppUrl(rawPhone: string, businessName?: string, customMessage?: string): string {
  if (!rawPhone) return '';
  
  // Remove all non-digits
  let digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  
  // Handle Dominican area codes (809, 829, 849) if entered without country code (10 digits)
  if (digits.length === 10 && (digits.startsWith('809') || digits.startsWith('829') || digits.startsWith('849'))) {
    digits = '1' + digits;
  }
  
  // If it's a local 7-digit Dominican number without area code, fallback to 1809
  if (digits.length === 7) {
    digits = '1809' + digits;
  }

  // Build automatic welcome message
  const text = customMessage || (businessName 
    ? `¡Hola ${businessName}! Te contacto desde la Subasta Semanal de TopRD Oficial.`
    : '¡Hola! Te contacto desde la Subasta Semanal de TopRD Oficial.');
    
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/**
 * Standard Dominican phone display formatter (809-000-0000)
 */
export function formatDominicanPhone(rawPhone: string): string {
  if (!rawPhone) return '';
  let digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('1') && digits.length === 11) {
    digits = digits.substring(1);
  }
  if (digits.length === 10) {
    return `(${digits.substring(0, 3)}) ${digits.substring(3, 6)}-${digits.substring(6)}`;
  }
  return rawPhone;
}
