import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useStore } from "./store/useStore";
import { cn } from "./lib/utils";
import { useTrackedSession } from "./hooks/useTrackedSession";
import { AppHeader } from "./components/layout/AppHeader";
import { Toaster } from "@/components/ui/sonner";
import { AlertBar } from "@/components/shared/AlertBar";
import { StorageGate } from "@/components/shared/StorageGate";
import { UploadLabelModal } from "@/components/shared/UploadLabelModal";
import { GoLiveTipDialog } from "@/components/shared/GoLiveTipDialog";
import { ResetOverlay } from "@/components/shared/ResetOverlay";
import { LoadingArea } from "@/components/shared/LoadingArea";
import { GuideModal } from "./features/onboarding/GuideModal";
import { WhatsNewModal } from "./features/whatsNew/WhatsNewModal";
import { UpdateNotice } from "./features/appUpdate/UpdateNotice";
import { useAppWork } from "./features/appUpdate/useAppWork";
import { Dashboard } from "./features/dashboard/Dashboard";
import { ManuscriptLibrary } from "./features/manuscripts/ManuscriptLibrary";
import { ManuscriptEditor } from "./features/manuscripts/ManuscriptEditor";
import { BiblePage } from "./features/bible/BiblePage";
import { ScriptureEditor } from "./features/bible/ScriptureEditor";
import { ImagesPage, VideosPage } from "./features/media/MediaLibraryPage";
import {
  ImageEditorPage,
  VideoEditorPage,
} from "./features/media/MediaEditorPage";
import { SharePage } from "./features/share/SharePage";
import { CameraSharePage } from "./features/cameraShare/CameraSharePage";
import { AccountCameraPrompt } from "./features/cameraShare/AccountCameraPrompt";
import { StudioPage } from "./features/studio/StudioPage";
import { StudioItemPage } from "./features/studio/itemEditor/StudioItemPage";
import { StudioRuntime } from "./features/studio/StudioRuntime";
import { StudioPip } from "./features/studio/pip/StudioPip";
import { RecordingReadyDialog } from "./features/studio/recording/RecordingReadyDialog";
import { Presentation } from "./features/presentation/Presentation";
import { useActivityReporting } from "./features/activity/useActivityReporting";
import { AssetsModal } from "./features/assets/AssetsModal";
import { AudioEditorPage } from "./features/assets/AudioEditorPage";
import { AssetUsageEditorPage } from "./features/assets/AssetUsageEditorPage";
import { SettingsModal } from "./features/settings/SettingsModal";
import { ThemesPage } from "./features/themes/ThemesPage";
import { ShortcutsModal } from "./features/shortcuts/ShortcutsModal";
import { AboutModal } from "./features/about/AboutModal";
import { SignInPage } from "./features/account/pages/SignInPage";
import { SignUpPage } from "./features/account/pages/SignUpPage";
import { ForgotPasswordPage } from "./features/account/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "./features/account/pages/ResetPasswordPage";
import { AccountPage } from "./features/account/pages/AccountPage";
import { SyncResumeDialog } from "./features/sync/components/SyncResumeDialog";
import { useRealtimeLifecycle } from "./features/realtime/useRealtimeLifecycle";
import { useSyncLifecycle } from "./features/sync/useSyncLifecycle";
import { useBillingLifecycle } from "./features/billing/useBillingLifecycle";
import { TermsPage } from "./features/billing/pages/TermsPage";
import { PricingPage } from "./features/billing/pages/PricingPage";
import routes, { isSelfScrollingRoute } from "./routes";

const BillingPage = lazy(() =>
  import("./features/billing/pages/BillingPage").then((module) => ({
    default: module.BillingPage,
  })),
);

const UsagePage = lazy(() =>
  import("./features/billing/pages/UsagePage").then((module) => ({
    default: module.UsagePage,
  })),
);

const AnalyticsDashboardPage = lazy(() =>
  import("./features/analytics/AnalyticsDashboardPage").then((module) => ({
    default: module.AnalyticsDashboardPage,
  })),
);

const SyncActivityPage = lazy(() =>
  import("./features/sync/pages/SyncActivityPage").then((module) => ({
    default: module.SyncActivityPage,
  })),
);

const App = () => {
  const load = useStore((s) => s.load);
  const loading = useStore((s) => s.loading);
  const presentation = useStore((s) => s.presentation);
  const location = useLocation();
  const presentedContent = presentation?.kind;

  useTrackedSession(
    "presentation",
    presentedContent ? [{ props: { content: presentedContent } }] : null,
  );

  useEffect(() => {
    void load();
  }, [load]);

  useSyncLifecycle();
  useRealtimeLifecycle();
  useActivityReporting();
  useBillingLifecycle();
  useAppWork();

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
      <AlertBar />
      <AppHeader />

      <main
        className={cn(
          "min-h-0 flex-1 overflow-x-hidden",
          isSelfScrollingRoute(location.pathname)
            ? "overflow-y-hidden"
            : "overflow-y-auto",
        )}
      >
        {loading ? (
          <LoadingArea />
        ) : (
          <Routes>
            <Route path={routes.dashboard()} element={<Dashboard />} />
            <Route
              path={routes.manuscripts()}
              element={<ManuscriptLibrary />}
            />
            <Route path={routes.manuscript()} element={<ManuscriptEditor />} />
            <Route path={routes.bible()} element={<BiblePage />} />
            <Route path={routes.passage()} element={<ScriptureEditor />} />
            <Route path={routes.images()} element={<ImagesPage />} />
            <Route path={routes.image()} element={<ImageEditorPage />} />
            <Route path={routes.videos()} element={<VideosPage />} />
            <Route path={routes.video()} element={<VideoEditorPage />} />
            <Route path={routes.sound()} element={<AudioEditorPage />} />
            <Route
              path={routes.assetUsage()}
              element={<AssetUsageEditorPage />}
            />
            <Route path={routes.themes()} element={<ThemesPage />} />
            <Route path={routes.theme()} element={<ThemesPage />} />
            <Route path={routes.studio()} element={<StudioPage />} />
            <Route path={routes.studioItem()} element={<StudioItemPage />} />
            <Route path={routes.cameraShare()} element={<CameraSharePage />} />
            <Route path={routes.share()} element={<SharePage />} />
            <Route path={routes.signIn()} element={<SignInPage />} />
            <Route path={routes.signUp()} element={<SignUpPage />} />
            <Route
              path={routes.forgotPassword()}
              element={<ForgotPasswordPage />}
            />
            <Route
              path={routes.resetPassword()}
              element={<ResetPasswordPage />}
            />
            <Route path={routes.account()} element={<AccountPage />} />
            <Route
              path={routes.syncActivity()}
              element={
                <Suspense fallback={<LoadingArea />}>
                  <SyncActivityPage />
                </Suspense>
              }
            />
            <Route
              path={routes.billing()}
              element={
                <Suspense fallback={<LoadingArea />}>
                  <BillingPage />
                </Suspense>
              }
            />
            <Route
              path={routes.usage()}
              element={
                <Suspense fallback={<LoadingArea />}>
                  <UsagePage />
                </Suspense>
              }
            />
            <Route path={routes.pricing()} element={<PricingPage />} />
            <Route path={routes.terms()} element={<TermsPage />} />
            <Route
              path={routes.analytics()}
              element={
                <Suspense fallback={<LoadingArea />}>
                  <AnalyticsDashboardPage />
                </Suspense>
              }
            />
            <Route
              path={routes.notFound()}
              element={<Navigate to={routes.dashboard()} replace />}
            />
          </Routes>
        )}
      </main>

      {presentation && (
        <Presentation key={`${presentation.kind}:${presentation.id}`} />
      )}
      <StudioRuntime />
      <StudioPip />
      <RecordingReadyDialog />
      <AccountCameraPrompt />
      <AssetsModal />
      <SettingsModal />
      <ShortcutsModal />
      <AboutModal />
      <UploadLabelModal />
      <GoLiveTipDialog />
      <GuideModal />
      <WhatsNewModal />
      <SyncResumeDialog />
      <ResetOverlay />
      <StorageGate />
      <Toaster position="bottom-center" duration={3400} />
      <UpdateNotice />
    </div>
  );
};

export default App;
