import type { ReactNode } from "react";
import {
  IconLegal,
  IconHealthcare,
  IconCounseling,
  IconProtection,
  IconAwareness,
  IconEconomic,
  IconEmergency,
  IconFamily,
  IconOrganizations,
} from "../icons";
import { CATEGORY_ICONS } from "../../utils/constants";

const FACTORIES: Record<string, (size: number) => ReactNode> = {
  legal: (s) => <IconLegal size={s} />,
  healthcare: (s) => <IconHealthcare size={s} />,
  counseling: (s) => <IconCounseling size={s} />,
  protection: (s) => <IconProtection size={s} />,
  awareness: (s) => <IconAwareness size={s} />,
  education: (s) => <IconAwareness size={s} />,
  economic: (s) => <IconEconomic size={s} />,
  emergency: (s) => <IconEmergency size={s} />,
  family: (s) => <IconFamily size={s} />,
  organization: (s) => <IconOrganizations size={s} />,
};

export function CategoryIcon({ icon, size = 22 }: { icon: string | null | undefined; size?: number }) {
  if (!icon) return <IconOrganizations size={size} />;
  const key = CATEGORY_ICONS[icon] ?? icon;
  const make = FACTORIES[key];
  return make ? make(size) : <IconOrganizations size={size} />;
}
