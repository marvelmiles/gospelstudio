import { Modal } from "@/components/shared/Modal";
import { SwitchField } from "@/components/shared/SwitchField";
import type { SceneTransitionKind } from "../types/scene";
import {
  SCENE_TRANSITION_OPTIONS,
  TRANSITION_DURATION_MAX_MS,
  TRANSITION_DURATION_MIN_MS,
} from "../lib/sceneTransitions";
import {
  STUDIO_PIP_SHORTCUT_GROUP,
  STUDIO_SHORTCUT_GROUP,
} from "../../../lib/shortcuts";
import { ShortcutKeys } from "../../shortcuts/ShortcutKeys";
import { useProductionStore } from "../store/productionStore";
import { updateSettings } from "../store/productionActions";
import {
  PropertySection,
  SelectField,
  SliderField,
} from "../properties/fields";

const SHORTCUT_GROUPS = [STUDIO_SHORTCUT_GROUP, STUDIO_PIP_SHORTCUT_GROUP];

export const StudioSettingsDialog = ({ onClose }: { onClose: () => void }) => {
  const settings = useProductionStore((state) => state.production?.settings);
  if (!settings) return null;
  const transition = settings.defaultTransition;

  return (
    <Modal open onClose={onClose} title="Studio settings" width={560}>
      <PropertySection
        title="Editing"
        info="With the second switch off, changes made in Open editor wait until you press Update scene. The editors have the same switch, called Auto update."
      >
        <SwitchField
          label="Snap to edges, centres and other items while dragging"
          checked={settings.snapToGuides}
          onChange={(snapToGuides) => updateSettings({ snapToGuides })}
        />
        <SwitchField
          label="Send changes from Open editor to the scene as you make them"
          checked={settings.autoUpdateScene}
          onChange={(autoUpdateScene) => updateSettings({ autoUpdateScene })}
        />
      </PropertySection>

      <PropertySection
        title="Fixing words"
        info="When you choose Edit text on a passage or manuscript and correct a word, the same word is corrected in the passage or manuscript in your library, so it is right next time too. Bold, colour, size and other formatting always stay in this production. With this off, word fixes stay in this production too."
      >
        <SwitchField
          label="Send word fixes to the passage or manuscript in your library"
          checked={settings.syncWordFixes}
          onChange={(syncWordFixes) => updateSettings({ syncWordFixes })}
        />
      </PropertySection>

      <PropertySection
        title="Slide keys"
        info="They change the slide in the Preview, and GO LIVE sends it to the Live screen. They move the passage or manuscript whose slides are listed, then the selected one, then the one in the bar under the Preview. Up, down and Shift with an arrow still nudge the selected item. With this off, the arrows, Page Up, Page Down and the Ctrl shortcuts leave slides, passages and manuscripts alone."
      >
        <SwitchField
          label="Change slides with the left and right arrows and shortcuts like Ctrl+3 and Ctrl+C"
          checked={settings.slideKeys}
          onChange={(slideKeys) => updateSettings({ slideKeys })}
        />
      </PropertySection>

      <PropertySection
        title="Long text"
        info="Words are sized to fill their box. When they don't all fit, or you zoom in, the rest moves to another slide that you reach with Next. With this off, everything stays on one slide and words that don't fit are cut off."
      >
        <SwitchField
          label="Breakdown text into multiple slides"
          checked={settings.breakdownText}
          onChange={(breakdownText) => updateSettings({ breakdownText })}
        />
      </PropertySection>

      <PropertySection
        title="Transition for new scenes"
        info="Each scene can still have its own. Click an empty part of the preview to change it for that scene."
      >
        <SelectField
          label="Transition"
          value={transition.kind}
          options={SCENE_TRANSITION_OPTIONS}
          onChange={(kind) =>
            updateSettings({
              defaultTransition: {
                ...transition,
                kind: kind as SceneTransitionKind,
              },
            })
          }
        />
        {transition.kind !== "cut" && (
          <SliderField
            label="Length"
            value={transition.durationMs}
            min={TRANSITION_DURATION_MIN_MS}
            max={TRANSITION_DURATION_MAX_MS}
            step={50}
            suffix="ms"
            onChange={(durationMs) =>
              updateSettings({
                defaultTransition: { ...transition, durationMs },
              })
            }
          />
        )}
      </PropertySection>

      {SHORTCUT_GROUPS.map((group) => (
        <PropertySection
          key={group.title}
          title={`${group.title} keyboard shortcuts`}
          defaultOpen={false}
        >
          <dl className="m-0 flex flex-col gap-2">
            {group.shortcuts.map((shortcut) => (
              <div
                key={shortcut.description}
                className="flex items-center justify-between gap-3"
              >
                <dt className="text-[13px] text-muted-foreground">
                  {shortcut.description}
                </dt>
                <dd className="m-0">
                  <ShortcutKeys keys={shortcut.keys} />
                </dd>
              </div>
            ))}
          </dl>
        </PropertySection>
      ))}
    </Modal>
  );
};
