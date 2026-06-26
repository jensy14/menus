import { botanaBrand } from "./botana";
import { marYFuegoVenue } from "./mar-y-fuego";

export type VenueBrand = {
  venueId: string;
  name: string;
  accent: string;
  logo: string;
  mark: string;
  demoQrCode: string;
};

const defaultVenueBrand: VenueBrand = {
  venueId: "menus-platform",
  name: "Menus SaaS",
  accent: botanaBrand.colors.red,
  logo: "/menus/logo.svg",
  mark: "/menus/logo-mark.svg",
  demoQrCode: botanaBrand.qrCode
};

const venueBrands: Record<string, VenueBrand> = {
  [botanaBrand.venueId]: {
    venueId: botanaBrand.venueId,
    name: botanaBrand.venueName,
    accent: botanaBrand.colors.red,
    logo: botanaBrand.assets.logo,
    mark: botanaBrand.assets.mark,
    demoQrCode: botanaBrand.qrCode
  },
  [marYFuegoVenue.id]: {
    venueId: marYFuegoVenue.id,
    name: marYFuegoVenue.name,
    accent: marYFuegoVenue.baseColor,
    logo: "/mar-y-fuego/logo.svg",
    mark: "/mar-y-fuego/logo-mark.svg",
    demoQrCode: "qr-mar-y-fuego-01"
  }
};

export function getVenueBrand(venueId?: string | null) {
  if (!venueId) {
    return defaultVenueBrand;
  }

  return venueBrands[venueId] ?? defaultVenueBrand;
}
