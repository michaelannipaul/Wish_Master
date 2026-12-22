import React, { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Navbar, type AppView } from "./components/Navbar";
import { LandingPage } from "./components/LandingPage";
import { Dashboard } from "./components/Dashboard";
import { TemplateGallery } from "./components/TemplateGallery";
import { ScheduleWishWizard } from "./components/ScheduleWishWizard";
import { AdminPanel } from "./components/AdminPanel";
import { AuthModal } from "./components/AuthModal";
import { SurprisePage } from "./components/SurprisePage";
import type { Template, TemplateTheme } from "./types";

const AppShell: React.FC = () => {
  const { user, loading } = useAuth();
  const [activeView, setActiveView] = useState<AppView>("landing");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [preselectedRecipientId, setPreselectedRecipientId] = useState<number | undefined>();
  const [preselectedTemplate, setPreselectedTemplate] = useState<Template | null>(null);
  const [preselectedVisualTheme, setPreselectedVisualTheme] = useState<TemplateTheme | null>(null);

  const navigateWithAuth = (view: AppView) => {
    if (!user && (view === "dashboard" || view === "schedule" || view === "admin")) {
      setAuthModalOpen(true);
      return;
    }
    setActiveView(view);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        Loading Wish Master...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 bg-celebration-gradient">
      <Navbar
        activeView={activeView}
        onNavigate={navigateWithAuth}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
          >
            {activeView === "landing" && (
              <LandingPage
                onGetStarted={() =>
                  user ? setActiveView("dashboard") : setAuthModalOpen(true)
                }
                onExploreTemplates={() => setActiveView("templates")}
              />
            )}

            {activeView === "dashboard" && user && (
              <Dashboard
                onScheduleNew={(recipientId) => {
                  setPreselectedRecipientId(recipientId);
                  setActiveView("schedule");
                }}
              />
            )}

            {activeView === "templates" && (
              <TemplateGallery
                onSelectTemplate={(tpl) => {
                  setPreselectedTemplate(tpl);
                  if (user) {
                    setActiveView("schedule");
                  } else {
                    setAuthModalOpen(true);
                  }
                }}
                onSelectVisualTheme={(theme) => {
                  setPreselectedVisualTheme(theme);
                  if (user) {
                    setActiveView("schedule");
                  } else {
                    setAuthModalOpen(true);
                  }
                }}
              />
            )}

            {activeView === "schedule" && user && (
              <ScheduleWishWizard
                preselectedRecipientId={preselectedRecipientId}
                preselectedTemplate={preselectedTemplate}
                preselectedVisualTheme={preselectedVisualTheme}
                onComplete={() => {
                  setPreselectedRecipientId(undefined);
                  setPreselectedTemplate(null);
                  setPreselectedVisualTheme(null);
                  setActiveView("dashboard");
                }}
              />
            )}

            {activeView === "admin" && user?.role === "superadmin" && <AdminPanel />}
          </motion.div>
        </AnimatePresence>
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => setActiveView("dashboard")}
      />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/wish/:slug" element={<SurprisePage />} />
          <Route path="/*" element={<AppShell />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
