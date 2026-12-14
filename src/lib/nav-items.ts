import {
  LayoutDashboard,
  Building2,
  UserSquare2,
  UserCheck,
  CalendarDays,
  Handshake,
  UserRound,
  Settings,
} from "lucide-react";

export const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/propiedades", label: "Propiedades", icon: Building2 },
  { href: "/propietarios", label: "Propietarios", icon: UserSquare2 },
  { href: "/leads", label: "Leads", icon: UserCheck },
  { href: "/visitas", label: "Visitas", icon: CalendarDays },
  { href: "/cierres", label: "Cierres", icon: Handshake },
  { href: "/equipo", label: "Equipo", icon: UserRound },
  { href: "/configuracion", label: "Ajustes", icon: Settings },
];
