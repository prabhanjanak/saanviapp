import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, BedDouble, Calendar, Users, UtensilsCrossed,
  ShoppingBag, Dumbbell, Receipt, UserCog, LogOut, Menu, X, ChevronRight,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", icon: LayoutDashboard, label: "Dashboard", roles: ["admin", "management", "employee"] },
  { href: "/rooms", icon: BedDouble, label: "Rooms", roles: ["admin", "management", "employee"] },
  { href: "/bookings", icon: Calendar, label: "Bookings", roles: ["admin", "management", "employee"] },
  { href: "/guests", icon: Users, label: "Guests", roles: ["admin", "management", "employee"] },
  { href: "/menu", icon: UtensilsCrossed, label: "Menu", roles: ["admin", "management"] },
  { href: "/orders", icon: ShoppingBag, label: "Food Orders", roles: ["admin", "management", "employee"] },
  { href: "/activities", icon: Dumbbell, label: "Activities", roles: ["admin", "management", "employee"] },
  { href: "/bills", icon: Receipt, label: "Bills", roles: ["admin", "management"] },
  { href: "/users", icon: UserCog, label: "Users", roles: ["admin"] },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter(item =>
    item.roles.includes(user?.role ?? "")
  );

  const roleColor =
    user?.role === "admin" ? "bg-red-500" :
    user?.role === "management" ? "bg-amber-500" :
    "bg-primary";

  return (
    <div className="flex h-screen overflow-hidden relative">
      {/* Resort photo background (covers entire app behind sidebar + main) */}
      <img
        src="/resort-bg.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover z-0"
      />
      {/* White overlay at 20-25% so image shows at ~75-80% */}
      <div className="absolute inset-0 bg-white/20 z-0" />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed lg:relative inset-y-0 left-0 z-30 flex flex-col w-64 bg-sidebar text-sidebar-foreground transition-transform duration-300",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 p-6 border-b border-sidebar-border">
          <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
            <BedDouble size={20} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-sm leading-tight">Saanvi Resorts</p>
            <p className="text-white/60 text-xs">Thuppur, Shivamogga</p>
          </div>
          <button className="ml-auto lg:hidden text-white/60" onClick={() => setSidebarOpen(false)}>
            <X size={18} />
          </button>
        </div>

        {/* User info */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-sidebar-border">
          <div className={cn("w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold", roleColor)}>
            {user?.name?.split(" ").map(n => n[0]).slice(0, 2).join("")}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{user?.name}</p>
            <p className="text-white/60 text-xs capitalize">{user?.role}</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-2">
          {visibleItems.map(({ href, icon: Icon, label }) => {
            const isActive = location === href || (href !== "/" && location.startsWith(href));
            return (
              <Link key={href} href={href}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 cursor-pointer transition-colors group",
                    isActive
                      ? "bg-white/20 text-white"
                      : "text-white/70 hover:bg-white/10 hover:text-white"
                  )}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon size={18} className="shrink-0" />
                  <span className="text-sm font-medium">{label}</span>
                  {isActive && <ChevronRight size={14} className="ml-auto opacity-60" />}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-sidebar-border">
          <button
            onClick={logout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          >
            <LogOut size={18} />
            <span className="text-sm font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative z-10">
        {/* Top bar (mobile) */}
        <header className="lg:hidden flex items-center gap-4 px-4 py-3 bg-card/90 backdrop-blur-sm border-b border-border">
          <button onClick={() => setSidebarOpen(true)} className="text-foreground">
            <Menu size={22} />
          </button>
          <span className="font-semibold text-foreground">Saanvi Resorts</span>
        </header>

        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
