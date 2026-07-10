import { Route, Switch, Router as WouterRouter } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import { Loader2 } from "lucide-react";

import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import UsersList from "@/pages/Users";
import UserDetail from "@/pages/UserDetail";
import BodasList from "@/pages/Bodas";
import BodaDetail from "@/pages/BodaDetail";
import BodaRegister from "@/pages/BodaRegister";
import RequestsList from "@/pages/Requests";
import RequestDetail from "@/pages/RequestDetail";
import LiveMap from "@/pages/LiveMap";
import Wallet from "@/pages/Wallet";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/not-found";

function Router() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!user) return <Login />;

  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/users" component={UsersList} />
        <Route path="/users/:id" component={UserDetail} />
        <Route path="/bodas/new" component={BodaRegister} />
        <Route path="/bodas" component={BodasList} />
        <Route path="/bodas/:id" component={BodaDetail} />
        <Route path="/requests" component={RequestsList} />
        <Route path="/requests/:id" component={RequestDetail} />
        <Route path="/map" component={LiveMap} />
        <Route path="/wallet" component={Wallet} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <TooltipProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <AuthProvider>
          <Router />
        </AuthProvider>
        <Toaster />
      </WouterRouter>
    </TooltipProvider>
  );
}

export default App;
