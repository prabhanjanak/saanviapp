import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/Layout";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import RoomsPage from "@/pages/rooms";
import BookingsPage from "@/pages/bookings";
import GuestsPage from "@/pages/guests";
import MenuPage from "@/pages/menu";
import OrdersPage from "@/pages/orders";
import ActivitiesPage from "@/pages/activities";
import BillsPage from "@/pages/bills";
import UsersPage from "@/pages/users";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Redirect to="/login" />;
  return <Layout>{children}</Layout>;
}

function Router() {
  const { user } = useAuth();

  return (
    <Switch>
      <Route path="/login">
        {user ? <Redirect to="/" /> : <LoginPage />}
      </Route>

      <Route path="/">
        <ProtectedRoute><DashboardPage /></ProtectedRoute>
      </Route>
      <Route path="/rooms">
        <ProtectedRoute><RoomsPage /></ProtectedRoute>
      </Route>
      <Route path="/bookings">
        <ProtectedRoute><BookingsPage /></ProtectedRoute>
      </Route>
      <Route path="/guests">
        <ProtectedRoute><GuestsPage /></ProtectedRoute>
      </Route>
      <Route path="/menu">
        <ProtectedRoute><MenuPage /></ProtectedRoute>
      </Route>
      <Route path="/orders">
        <ProtectedRoute><OrdersPage /></ProtectedRoute>
      </Route>
      <Route path="/activities">
        <ProtectedRoute><ActivitiesPage /></ProtectedRoute>
      </Route>
      <Route path="/bills">
        <ProtectedRoute><BillsPage /></ProtectedRoute>
      </Route>
      <Route path="/users">
        <ProtectedRoute><UsersPage /></ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
