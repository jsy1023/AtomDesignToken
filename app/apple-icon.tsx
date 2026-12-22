import { renderAppIcon } from '@/lib/i18n/appIdentity';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return renderAppIcon(180);
}
