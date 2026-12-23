import { useEffect, useMemo } from "react";
import { keptNames } from "../../lib/keepOnReset";
import { useProductionStore } from "../studio/store/productionStore";
import type { Prefs } from "../../types";
import { useStore } from "../../store/useStore";
import { Modal } from "@/components/shared/Modal";
import {
  AudioSection,
  BibleSection,
  DefaultThemesSection,
  PresentationSection,
  TransitionsSection,
} from "./PreferenceSections";
import { AccountSection } from "./AccountSection";
import { DataSection } from "./DataSection";
import { PrivacySection } from "./PrivacySection";
import { ResetSection } from "./ResetSection";
import { StorageSection } from "./StorageSection";
import { OfflineSavesSection } from "./OfflineSavesSection";

export const SettingsModal = () => {
  const overlay = useStore((s) => s.overlay);
  const close = useStore((s) => s.closeOverlay);
  const prefs = useStore((s) => s.prefs);
  const savePrefs = useStore((s) => s.savePrefs);
  const themes = useStore((s) => s.themes);
  const manuscripts = useStore((s) => s.manuscripts);
  const scriptures = useStore((s) => s.scriptures);
  const media = useStore((s) => s.media);
  const productions = useProductionStore((s) => s.productions);
  const storage = useStore((s) => s.storage);
  const refreshStorage = useStore((s) => s.refreshStorage);

  useEffect(() => {
    if (overlay === "settings") void refreshStorage();
  }, [overlay, refreshStorage]);

  const updatePrefs = (changes: Partial<Prefs>) =>
    savePrefs({ ...prefs, ...changes });

  const keptItems = useMemo(
    () => keptNames({ manuscripts, themes, scriptures, media, productions }),
    [manuscripts, themes, scriptures, media, productions],
  );

  return (
    <Modal
      open={overlay === "settings"}
      onClose={close}
      title="Settings"
      width={560}
    >
      <PresentationSection prefs={prefs} onChange={updatePrefs} />
      <DefaultThemesSection
        prefs={prefs}
        themes={themes}
        onChange={updatePrefs}
      />
      <TransitionsSection prefs={prefs} onChange={updatePrefs} />
      <AudioSection prefs={prefs} onChange={updatePrefs} />
      <BibleSection prefs={prefs} onChange={updatePrefs} />
      <AccountSection />
      <PrivacySection />
      {storage && <StorageSection storage={storage} />}
      <OfflineSavesSection />
      <DataSection />
      <ResetSection keptItems={keptItems} onBeforeReset={close} />
    </Modal>
  );
};
