import { Platform } from 'react-native';
import { configuredApiUrl } from '../auth/api-url';
export function mediaUrl(path: string) {
  const origin = configuredApiUrl(Platform.OS).replace(/\/api\/?$/, '').replace(/\/$/, '');
  return path.startsWith('/') ? `${origin}${path}` : path;
}
