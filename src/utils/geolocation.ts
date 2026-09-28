// Geolocation utilities with robust fallback and coordinate parsing

export function getDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000; // Earth's radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function getRobustCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('المتصفح أو الجهاز لا يدعم خدمة تحديد الموقع (GPS)'));
      return;
    }

    // Try high accuracy first (e.g. mobile GPS)
    navigator.geolocation.getCurrentPosition(
      resolve,
      (err1) => {
        // User explicitly denied permission
        if (err1.code === 1) {
          reject(new Error('تم رفض إذن الموقع. يرجى تفعيل إذن الموقع (Location) من إعدادات المتصفح'));
          return;
        }

        // Retry with standard/network accuracy for laptops/PCs
        navigator.geolocation.getCurrentPosition(
          resolve,
          (err2) => {
            if (err2.code === 1) {
              reject(new Error('تم رفض إذن الموقع. يرجى تفعيل إذن الموقع من إعدادات المتصفح'));
            } else if (err2.code === 2) {
              reject(new Error('خدمة الموقع غير متاحة حالياً على هذا الجهاز. تأكد من تفعيل Location في إعدادات الويندوز/الهاتف أو أدخل الإحداثيات يدوياً'));
            } else if (err2.code === 3) {
              reject(new Error('انتهت مهلة تحديد الموقع. يرجى المحاولة مرة أخرى'));
            } else {
              reject(new Error(err2.message || 'تعذر الحصول على الموقع الجغرافي'));
            }
          },
          { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
        );
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  });
}

// Parses latitude and longitude from raw strings or Google Maps URLs
export function parseCoordinates(input: string): { lat: number; lng: number } | null {
  if (!input) return null;
  const trimmed = input.trim();

  // Pattern 1: "@30.0444,31.2357" or "q=30.0444,31.2357" or "ll=30.0444,31.2357"
  const urlMatch = trimmed.match(/[@?&](?:q|ll)?=?(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (urlMatch) {
    const lat = parseFloat(urlMatch[1]);
    const lng = parseFloat(urlMatch[2]);
    if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
  }

  // Pattern 2: "30.0444, 31.2357" or "30.0444 31.2357"
  const plainMatch = trimmed.match(/(-?\d+\.\d+)[\s,]+(-?\d+\.\d+)/);
  if (plainMatch) {
    const lat = parseFloat(plainMatch[1]);
    const lng = parseFloat(plainMatch[2]);
    if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
  }

  return null;
}
