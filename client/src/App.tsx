import { Switch, Route, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import { BillProvider } from "@/lib/store";

import Layout from "@/components/layout";
import Home from "@/pages/home";
import Scan from "@/pages/scan";
import Split from "@/pages/split";
import Share from "@/pages/share";
import Guest from "@/pages/guest";
import Groups from "@/pages/groups";
import History from "@/pages/history";
import Pools from "@/pages/pools";
import Pay from "@/pages/pay";
import Organizer from "@/pages/organizer";
import Profile from "@/pages/profile";
import Storefront from "@/pages/storefront";

function Router() {
  const [location] = useLocation();
  
  // Public pages that render without the app shell
  const isPublicPage = location?.startsWith('/p/') || location?.startsWith('/organizer/') || location?.startsWith('/storefront/');

  if (isPublicPage) {
    return (
      <Switch>
        <Route path="/p/:paymentLinkId" component={Pay} />
        <Route path="/organizer/:billId" component={Organizer} />
        <Route path="/storefront/:accountId" component={Storefront} />
        <Route component={NotFound} />
      </Switch>
    );
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/scan" component={Scan} />
        <Route path="/split" component={Split} />
        <Route path="/share" component={Share} />
        <Route path="/guest" component={Guest} />
        <Route path="/groups" component={Groups} />
        <Route path="/history" component={History} />
        <Route path="/pools" component={Pools} />
        <Route path="/profile" component={Profile} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BillProvider>
        <Router />
        <Toaster />
      </BillProvider>
    </QueryClientProvider>
  );
}

export default App;
