import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Moon,
  Sun,
  Home,
  LayoutDashboard,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  User,
} from "lucide-react";
import { useTheme } from "./theme-provider";
import { useAuth } from "@/contexts/AuthContext";
import { fazerLogout } from "@/lib/storage";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import logo from "@/assets/logo.png";

interface NavigationProps {
  title?: string;
}

export const Navigation = ({ title }: NavigationProps) => {
  const location = useLocation();
  const { setTheme } = useTheme();
  const { user } = useAuth();

  const nomeUsuario =
    user?.user_metadata?.full_name?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "Usuário";

  return (
    <nav className="fixed top-0 left-0 right-0 bg-background/80 backdrop-blur-md border-b z-50">
      <div className="max-w-7xl mx-auto px-3 py-3 sm:px-6">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo e Título */}
          <Link to="/menu" className="flex items-center gap-2 shrink-0 sm:gap-3">
            <img
              src={logo}
              alt="Pegasus Finance"
              className="h-9 w-9 object-contain bg-white p-1 rounded-lg shadow-sm sm:h-10 sm:w-10"
            />
            <div className="flex items-center">
              <span className="hidden font-semibold text-sm text-foreground min-[375px]:inline sm:border-r sm:pr-2 sm:text-xl">
                Pegasus<span className="hidden sm:inline"> Finance</span>
              </span>
              {title && (
                <span className="hidden sm:inline font-normal text-base text-muted-foreground pl-2">
                  {title}
                </span>
              )}
            </div>
          </Link>

          {/* Navegação e Ações */}
          <div className="flex items-center gap-1 sm:gap-2">
            <Link to="/menu">
              <Button
                variant={location.pathname === "/menu" ? "default" : "ghost"}
                size="sm"
                className="gap-2 px-2 sm:px-3"
              >
                <Home className="h-4 w-4" />
                <span className="sr-only md:not-sr-only">Início</span>
              </Button>
            </Link>

            <Link to="/acompanhamento">
              <Button
                variant={location.pathname === "/acompanhamento" ? "default" : "ghost"}
                size="sm"
                className="gap-2 px-2 sm:px-3"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="sr-only md:not-sr-only">Acompanhamento</span>
              </Button>
            </Link>

            <Link to="/graficos">
              <Button
                variant={location.pathname === "/graficos" ? "default" : "ghost"}
                size="sm"
                className="gap-2 px-2 sm:px-3"
              >
                <ChartNoAxesCombined className="h-4 w-4" />
                <span className="sr-only md:not-sr-only">Inteligência</span>
              </Button>
            </Link>

            <Link to="/matriz">
              <Button
                variant={location.pathname === "/matriz" ? "default" : "ghost"}
                size="sm"
                className="gap-2 px-2 sm:px-3"
              >
                <Settings className="h-4 w-4" />
                <span className="sr-only md:not-sr-only">Configurações</span>
              </Button>
            </Link>

            {/* Alternador de Tema (Claro / Escuro / Sistema) */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" title="Alternar tema" className="h-8 w-8 sm:h-10 sm:w-10">
                  <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                  <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                  <span className="sr-only">Alternar tema</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setTheme("light")}>Claro</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTheme("dark")}>Escuro</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setTheme("system")}>Sistema</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Usuário + Sair */}
            <div className="hidden lg:flex items-center gap-2 pl-2 border-l text-sm text-muted-foreground">
              <User className="h-4 w-4" />
              <span className="font-medium text-foreground">{nomeUsuario}</span>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => fazerLogout()}
              className="text-muted-foreground hover:text-destructive gap-1.5 px-2 sm:px-3"
              title="Sair"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sair</span>
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};
