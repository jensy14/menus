import { notFound } from "next/navigation";
import { MenuExperience } from "../../../components/menu-experience";
import { getQrLookup, getVenueMenu } from "../../../lib/api";

type PageProps = {
  params: {
    code: string;
  };
};

export default async function MenuCodePage({ params }: PageProps) {
  const qr = await getQrLookup(params.code).catch(() => null);

  if (!qr) {
    notFound();
  }

  const initialMenu = await getVenueMenu(qr.venue.id, "latest").catch(() => null);

  if (!initialMenu) {
    notFound();
  }

  return (
    <MenuExperience
      code={params.code}
      venue={qr.venue}
      table={qr.table}
      initialMenu={initialMenu}
    />
  );
}

