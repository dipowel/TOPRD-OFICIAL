export const DOP_TO_USD_RATE = 60.5;
export const SOL_PRICE_USD = 180;

export function formatDOP(amount: number): string {
  if (typeof amount !== 'number' || isNaN(amount)) return 'RD$ 0';
  return `RD$ ${new Intl.NumberFormat('es-DO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

export function formatUSD(dopAmount: number): string {
  if (typeof dopAmount !== 'number' || isNaN(dopAmount)) return '$0.00';
  const usd = dopAmount / DOP_TO_USD_RATE;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(usd);
}

export function dopToSol(dopAmount: number): string {
  const usd = dopAmount / DOP_TO_USD_RATE;
  const sol = usd / SOL_PRICE_USD;
  return sol.toFixed(3);
}

export function dopToUsdc(dopAmount: number): string {
  const usd = dopAmount / DOP_TO_USD_RATE;
  return usd.toFixed(2);
}

export function timeAgo(dateString: string): string {
  try {
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return 'hace unos segundos';
    }
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `hace ${diffInMinutes} min`;
    }
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `hace ${diffInHours}h`;
    }
    const diffInDays = Math.floor(diffInHours / 24);
    return `hace ${diffInDays}d`;
  } catch {
    return 'reciente';
  }
}

export function detectUrlType(url: string): 'instagram' | 'whatsapp' | 'web' | 'x' | 'youtube' | 'tiktok' | 'other' {
  const lower = (url || '').toLowerCase();
  if (lower.includes('instagram.com') || lower.includes('ig.me')) return 'instagram';
  if (lower.includes('wa.me') || lower.includes('whatsapp.com')) return 'whatsapp';
  if (lower.includes('twitter.com') || lower.includes('x.com')) return 'x';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('tiktok.com')) return 'tiktok';
  return 'web';
}

const CLIENT_UID_KEY = 'toprd_client_uid';
const MY_BIDS_KEY = 'toprd_my_bids_list_v2';

export function compressImageFile(
  file: File,
  maxWidth = 1000,
  maxHeight = 1000,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    // If not an image, fallback to standard FileReader
    if (!file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // Convert to optimized JPEG data URL
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = () => resolve(e.target?.result as string);
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function clearAllAppCookiesAndStorage() {
  if (typeof window === 'undefined') return;
  try {
    // 1. Clear all cookies across root, current domain and parent domain
    const cookies = document.cookie.split(';');
    for (let i = 0; i < cookies.length; i++) {
      const cookie = cookies[i];
      const eqPos = cookie.indexOf('=');
      const name = eqPos > -1 ? cookie.substr(0, eqPos).trim() : cookie.trim();
      if (name) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${window.location.hostname};`;
      }
    }

    // 2. Clear all local storage keys
    localStorage.clear();

    // 3. Clear session storage
    sessionStorage.clear();
  } catch (err) {
    console.error('Error clearing cookies and storage:', err);
  }
}

export function clearLocalUserSessionData() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(CLIENT_UID_KEY);
    localStorage.removeItem(MY_BIDS_KEY);
    localStorage.removeItem('toprd_my_bids_list');
    localStorage.removeItem('toprd_liked_profiles');
  } catch (err) {
    console.error('Error clearing local user session data:', err);
  }
}

export function getClientUserId(): string {
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem(CLIENT_UID_KEY);
  if (!id) {
    id = `client_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    localStorage.setItem(CLIENT_UID_KEY, id);
  }
  return id;
}

export function saveUserPlacedBidId(bidId: string) {
  if (typeof window === 'undefined' || !bidId) return;
  try {
    const existing = getUserPlacedBidIds();
    if (!existing.includes(bidId)) {
      existing.push(bidId);
      localStorage.setItem(MY_BIDS_KEY, JSON.stringify(existing));
    }
  } catch (err) {
    console.error('Error saving placed bid id:', err);
  }
}

export function getUserPlacedBidIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(MY_BIDS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}
