import { Switch, Route } from "wouter";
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

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/scan" component={Scan} />
        <Route path="/split" component={Split} />
        <Route path="/share" component={Share} />
        <Route path="/guest" component={Guest} />
        <Route path="/groups" component={Groups} />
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
