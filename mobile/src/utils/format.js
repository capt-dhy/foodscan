export function getGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getFirstName(fullName) {
  if (!fullName || typeof fullName !== 'string') return 'there';
  const trimmed = fullName.trim();
  if (!trimmed) return 'there';
  return trimmed.split(/\s+/)[0];
}

export function getInitials(fullName, email) {
  const source = (fullName || email || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function formatHistoryDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const month = months[date.getMonth()];
  const day = date.getDate();
  const year = date.getFullYear();

  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;

  return `${month} ${day}, ${year} • ${hours}:${minutes} ${ampm}`;
}

export function formatConfidence(confidence) {
  const val = Number(confidence);
  if (!Number.isFinite(val)) return null;
  const pct = val <= 1 ? Math.round(val * 100) : Math.round(val);
  return Math.max(0, Math.min(100, pct));
}

export function isValidRemoteImage(uri) {
  return (
    typeof uri === 'string' &&
    (uri.startsWith('http://') ||
      uri.startsWith('https://') ||
      uri.startsWith('file://') ||
      uri.startsWith('content://') ||
      uri.startsWith('data:image/'))
  );
}

export function getFileUploadObject(uri, fallbackName = 'dish.jpg') {
  const cleanUri = uri || '';
  const match = cleanUri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
  let ext = match ? match[1].toLowerCase() : 'jpg';
  if (ext === 'jpeg') ext = 'jpg';

  let type = 'image/jpeg';
  if (ext === 'png') type = 'image/png';
  else if (ext === 'webp') type = 'image/webp';
  else ext = 'jpg';

  return {
    uri: cleanUri,
    name: fallbackName.endsWith(`.${ext}`) ? fallbackName : `foodscan.${ext}`,
    type,
  };
}
