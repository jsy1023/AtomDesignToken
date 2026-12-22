import { renderAppIcon } from '@/lib/i18n/appIdentity';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

export default function Icon() {
  return renderAppIcon(512);
}
