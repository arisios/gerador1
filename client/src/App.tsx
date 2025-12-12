import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import NewProject from "./pages/NewProject";
import Project from "./pages/Project";
import NewReelProject from "./pages/NewReelProject";
import ReelProject from "./pages/ReelProject";
import ReelEditor from "./pages/ReelEditor";
import ProjectQuiz from "./pages/ProjectQuiz";
import ProjectDiscovery from "./pages/ProjectDiscovery";
import ProjectTemplates from "./pages/ProjectTemplates";
import SmartImageBank from "./pages/SmartImageBank";
import SelectMode from "./pages/SelectMode";
import ProjectSelectMode from "./pages/ProjectSelectMode";
import SelectFastTemplate from "./pages/SelectFastTemplate";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/project/new" component={NewProject} />
      <Route path="/project/select-mode" component={SelectMode} />
      <Route path="/project/fast-template" component={SelectFastTemplate} />
      <Route path="/project/quiz" component={ProjectQuiz} />
      <Route path="/project/:id" component={Project} />
      <Route path="/project/:id/discovery" component={ProjectDiscovery} />
      <Route path="/project/:id/templates" component={ProjectTemplates} />
      <Route path="/project/:id/images" component={SmartImageBank} />
      <Route path="/project/:id/select-mode" component={ProjectSelectMode} />
      <Route path="/reel/new" component={NewReelProject} />
      <Route path="/reel/:id" component={ReelProject} />
      <Route path="/reel/edit/:scriptId" component={ReelEditor} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
