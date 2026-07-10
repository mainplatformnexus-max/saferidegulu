import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, Bike, Route, LogOut, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/users", label: "Users", icon: Users },
  { href: "/bodas", label: "Bodas", icon: Bike },
  { href: "/requests", label: "Requests", icon: Route },
];

export function Sidebar() {
  const [location] = useLocation();
  const { signOut } = useAuth();

  return (
    <div className="flex flex-col w-64 bg-sidebar text-sidebar-foreground h-screen sticky top-0 border-r border-sidebar-border shadow-xl">
      <div className="p-6">
        <h1 className="text-3xl font-bold tracking-tighter text-sidebar-primary leading-tight font-mono">
          SAVE RIDE
          <br />
          GULU
        </h1>
        <p className="text-xs font-medium text-sidebar-foreground/50 tracking-widest uppercase mt-2">
          Admin Management
        </p>
      </div>

      <nav className="flex-1 px-4 space-y-1.5 mt-4">
        {NAV_ITEMS.map((item) => {
          const isActive = 
            item.href === "/" 
              ? location === "/"
              : location.startsWith(item.href);

          return (
            <Link key={item.href} href={item.href} className="block">
              <div
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all group cursor-pointer",
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <item.icon className={cn("w-5 h-5", isActive ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/50 group-hover:text-sidebar-accent-foreground")} />
                {item.label}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border/50">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground cursor-pointer transition-colors">
          <Settings className="w-5 h-5 text-sidebar-foreground/50" />
          Settings
        </div>
        <button
          onClick={() => signOut()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground cursor-pointer transition-colors text-red-400 hover:text-red-400"
        >
          <LogOut className="w-5 h-5 text-red-400/50" />
          Log out
        </button>
      </div>
    </div>
  );
}
