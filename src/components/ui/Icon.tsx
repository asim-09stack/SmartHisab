import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  CirclePlus,
  CreditCard,
  Ellipsis,
  Hammer,
  HandCoins,
  House,
  Package,
  ShoppingBag,
  Smartphone,
  Tag,
  Truck,
  Users,
  Utensils,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';

/** Maps category icon slugs (stored in SQLite) to lucide components. */
const REGISTRY: Record<string, LucideIcon> = {
  'shopping-bag': ShoppingBag,
  wrench: Wrench,
  'circle-plus': CirclePlus,
  house: House,
  zap: Zap,
  wifi: Wifi,
  truck: Truck,
  users: Users,
  package: Package,
  utensils: Utensils,
  hammer: Hammer,
  ellipsis: Ellipsis,
  banknote: Banknote,
  'credit-card': CreditCard,
  smartphone: Smartphone,
  'hand-coins': HandCoins,
  'arrow-up-right': ArrowUpRight,
  'arrow-down-left': ArrowDownLeft,
  tag: Tag,
};

interface Props {
  name: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

export function CategoryIcon({ name, size = 20, color, strokeWidth = 2 }: Props) {
  const Component = REGISTRY[name] ?? Tag;
  return <Component size={size} color={color} strokeWidth={strokeWidth} />;
}

/** Icon slugs available when creating custom categories. */
export const CUSTOM_ICON_CHOICES: string[] = [
  'tag',
  'shopping-bag',
  'package',
  'truck',
  'utensils',
  'house',
  'zap',
  'wifi',
  'users',
  'hammer',
  'wrench',
  'credit-card',
];
