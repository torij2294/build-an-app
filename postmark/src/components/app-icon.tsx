import React from "react";
import { Platform } from "react-native";
import { SymbolView, type SFSymbol } from "expo-symbols";
import {
  Globe,
  BookOpen,
  Plus,
  BookMarked,
  Search,
  User,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Share,
  X,
  Mic,
  Square,
  Settings,
  Check,
  ArrowUpDown,
  MapPin,
  Minus,
  LogOut,
  Download,
  Sparkles,
  Image as ImageIcon,
} from "lucide-react-native";

export type AppIconName =
  | "globe"
  | "issues"
  | "plus"
  | "minus"
  | "passport"
  | "search"
  | "user"
  | "back"
  | "forward"
  | "edit"
  | "share"
  | "close"
  | "mic"
  | "stop"
  | "settings"
  | "check"
  | "reorder"
  | "pin"
  | "signout"
  | "export"
  | "sparkles"
  | "photo";

const SF_MAP: Record<AppIconName, SFSymbol> = {
  globe: "globe.americas",
  issues: "book.pages",
  plus: "plus",
  minus: "minus",
  passport: "book.closed",
  search: "magnifyingglass",
  user: "person",
  back: "chevron.left",
  forward: "chevron.right",
  edit: "pencil",
  share: "square.and.arrow.up",
  close: "xmark",
  mic: "mic.fill",
  stop: "stop.fill",
  settings: "gearshape",
  check: "checkmark",
  reorder: "arrow.up.arrow.down",
  pin: "mappin.and.ellipse",
  signout: "rectangle.portrait.and.arrow.right",
  export: "doc.text",
  sparkles: "sparkles",
  photo: "photo.on.rectangle.angled",
};

const LUCIDE_MAP: Record<AppIconName, React.ComponentType<any>> = {
  globe: Globe,
  issues: BookOpen,
  plus: Plus,
  minus: Minus,
  passport: BookMarked,
  search: Search,
  user: User,
  back: ChevronLeft,
  forward: ChevronRight,
  edit: Pencil,
  share: Share,
  close: X,
  mic: Mic,
  stop: Square,
  settings: Settings,
  check: Check,
  reorder: ArrowUpDown,
  pin: MapPin,
  signout: LogOut,
  export: Download,
  sparkles: Sparkles,
  photo: ImageIcon,
};

/**
 * Real icon pack component:
 * Uses native SF Symbols (`expo-symbols`) on iOS and `lucide-react-native` on Android/Web.
 * Never hand-draws custom SVG icons.
 */
export function AppIcon({
  name,
  size = 20,
  color = "#111113",
  weight = "medium",
}: {
  name: AppIconName;
  size?: number;
  color?: string;
  weight?: "regular" | "medium" | "semibold" | "bold";
}) {
  if (Platform.OS === "ios") {
    return (
      <SymbolView
        name={SF_MAP[name]}
        size={size}
        tintColor={color}
        weight={weight}
        resizeMode="scaleAspectFit"
      />
    );
  }

  const LucideIcon = LUCIDE_MAP[name];
  return <LucideIcon size={size} color={color} strokeWidth={1.85} />;
}
