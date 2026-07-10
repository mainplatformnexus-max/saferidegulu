import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, Bike, Route, LogOut, MapPinned, WalletCards, Settings as SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/requests", label: "Requests", icon: Route },
  { href: "/users", label: "Customers", icon: Users },
  { href: "/bodas", label: "Riders", icon: Bike },
  { href: "/map", label: "Live Map", icon: MapPinned },
  { href: "/wallet", label: "Wallet", icon: WalletCards },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

export function Sidebar() {
  const [location] = useLocation();
  const { user, signOut } = useAuth();

  return (
    <div className="flex flex-col w-64 bg-sidebar text-sidebar-foreground h-screen sticky top-0 border-r border-sidebar-border/60">
      <div className="p-6">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl gradient-purple-pink flex items-center justify-center shadow-lg shadow-purple/30 shrink-0 overflow-hidden">
            <img src="/assets/logo.png" alt="Save Ride Gulu logo" className="w-full h-full object-contain p-0.5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-white leading-tight">
              Save Ride
            </h1>
            <p className="text-[11px] font-medium text-sidebar-foreground/45 tracking-wide -mt-0.5">
              Gulu Admin
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3.5 space-y-1 mt-2">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? location === "/"
              : location.startsWith(item.href);

          return (
            <Link key={item.href} href={item.href} className="block">
              <div
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group cursor-pointer",
                  isActive
                    ? "gradient-purple-pink text-white shadow-md shadow-purple/25"
                    : "text-sidebar-foreground/65 hover:bg-sidebar-accent hover:text-white"
                )}
              >
                <item.icon className={cn("w-[18px] h-[18px]", isActive ? "text-white" : "text-sidebar-foreground/45 group-hover:text-white")} />
                {item.label}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-3.5 border-t border-sidebar-border/40 space-y-2">
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-sidebar-accent/40">
          <div className="w-8 h-8 rounded-full gradient-blue-purple flex items-center justify-center text-xs font-bold text-white shrink-0">
            {(user?.email || "A").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">Admin</p>
            <p className="text-[10px] text-sidebar-foreground/45 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={() => signOut()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-300/80 hover:bg-red-500/10 hover:text-red-300 cursor-pointer transition-colors"
        >
          <LogOut className="w-[18px] h-[18px]" />
          Log out
        </button>
      </div>
    </div>
  );
}
