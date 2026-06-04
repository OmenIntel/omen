import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { MessageSquare, Clock, Menu, X } from "lucide-react";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { href: "/", label: "AI Chat", icon: MessageSquare },
    { href: "/history", label: "History", icon: Clock },
  ];

  return (
    <div className="min-h-[100dvh] flex bg-background text-foreground relative">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed md:static top-0 left-0 h-full z-50 border-r border-border bg-sidebar flex flex-col shrink-0 transition-transform duration-200 ${
        sidebarOpen ? "translate-x-0 w-60" : "-translate-x-full md:translate-x-0 md:w-14 hover:md:w-60 group/sidebar"
      } overflow-hidden`}>
        <div className="p-3 border-b border-border flex items-center gap-2.5 h-12 shrink-0">
          <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
            <img src="/omen-logo.png" alt="Web3 Shield AI" className="w-5 h-5 object-contain" />
          </div>
          <div className="opacity-0 md:group-hover/sidebar:opacity-100 transition-opacity whitespace-nowrap">
            <span className="font-bold text-sm tracking-tight text-sidebar-foreground block leading-tight">Web3 Shield AI</span>
          </div>
          <button
            className="ml-auto md:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <nav className="flex-1 p-2 space-y-0.5">
          {navItems.map((item) => {
            const active = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md transition-colors text-sm ${
                  active
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className="opacity-0 md:group-hover/sidebar:opacity-100 transition-opacity whitespace-nowrap">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-border shrink-0">
          <div className="flex items-center gap-2 opacity-0 md:group-hover/sidebar:opacity-100 transition-opacity whitespace-nowrap">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse shrink-0" />
            <span className="text-[11px] text-muted-foreground">Forta · Venice AI</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden relative">
        {/* Top bar */}
        <div className="h-12 shrink-0 border-b border-border flex items-center px-3 justify-between bg-card/60 backdrop-blur-sm">
          <button
            className="md:hidden text-muted-foreground hover:text-foreground"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 ml-auto">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
