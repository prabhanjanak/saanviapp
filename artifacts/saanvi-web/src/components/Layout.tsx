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

  const roleLabel =
    user?.role === "admin" ? "Administrator" :
    user?.role === "management" ? "Management" :
    "Employee";

  const roleAccent =
    user?.role === "admin" ? "bg-red-500/80" :
    user?.role === "management" ? "bg-amber-500/80" :
    "bg-emerald-500/80";

  return (
    <div className="flex h-screen overflow-hidden relative">
      {/* Resort photo background */}
      <img
        src="/resort-bg.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover z-0"
      />
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-black/50 via-black/30 to-primary/50 z-0" />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-20 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — glassmorphism */}
      <aside
        className={cn(
          "fixed lg:relative inset-y-0 left-0 z-30 flex flex-col w-64 transition-transform duration-300",
          "bg-black/40 backdrop-blur-xl border-r border-white/10",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
          <div className="w-9 h-9 rounded-full overflow-hidden ring-1 ring-white/20 flex-shrink-0">
            <img src="/logo.png" alt="Saanvi Resorts" className="w-full h-full object-cover" />
          </div>
          <div>
            <p className="font-bold text-sm text-white leading-tight tracking-tight">Saanvi Resorts</p>
            <p className="text-white/40 text-[11px] tracking-wide">Thuppur, Shivamogga</p>
          </div>
          <button className="ml-auto lg:hidden text-white/40 hover:text-white transition" onClick={() => setSidebarOpen(false)}>
            <X size={18} />
          </button>
        </div>

        {/* User info */}
        <div className="flex items-center gap-3 px-4 py-4 mx-3 mt-3 rounded-2xl bg-white/5 border border-white/10">
          <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-lg", roleAccent)}>
            {user?.name?.split(" ").map(n => n[0]).slice(0, 2).join("")}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-white/40 text-[11px] tracking-wide">{roleLabel}</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          {visibleItems.map(({ href, icon: Icon, label }) => {
            const isActive = location === href || (href !== "/" && location.startsWith(href));
            return (
              <Link key={href} href={href}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all group",
                    isActive
                      ? "bg-primary/60 text-white shadow-lg shadow-primary/20 backdrop-blur-sm"
                      : "text-white/50 hover:bg-white/8 hover:text-white"
                  )}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon size={17} className="shrink-0" />
                  <span className="text-sm font-medium tracking-tight">{label}</span>
                  {isActive && <ChevronRight size={13} className="ml-auto opacity-70" />}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="px-3 pb-4 border-t border-white/10 pt-3">
          <button
            onClick={logout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-white/40 hover:bg-red-500/15 hover:text-red-300 transition-all"
          >
            <LogOut size={17} />
            <span className="text-sm font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden relative z-10 bg-background">
        {/* Top bar (mobile) */}
        <header className="lg:hidden flex items-center gap-4 px-4 py-3 bg-black/30 backdrop-blur-xl border-b border-white/10">
          <button onClick={() => setSidebarOpen(true)} className="text-white/70 hover:text-white transition">
            <Menu size={22} />
          </button>
          <span className="font-semibold text-white tracking-tight">Saanvi Resorts</span>
        </header>

        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
