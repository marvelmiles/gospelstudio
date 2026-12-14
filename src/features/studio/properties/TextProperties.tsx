import type { TextLayer, TextPreset } from "../types/layer";
import {
  TEXT_PRESETS,
  TEXT_PRESET_ORDER,
  textPresetPatch,
} from "../lib/textPresets";
import { showLayerPage } from "../store/layerActions";
import { BackgroundFields } from "./BackgroundFields";
import { ChoiceField, PropertySection, type Choice } from "./fields";
import { FillFrameField } from "./FillFrameField";
import { FormattedTextField } from "./FormattedTextField";
import { PageStepper } from "./PageStepper";
import { TextAppearanceFields } from "./TextAppearanceFields";
import { useLayerEditor } from "./useLayerEditor";

const PRESET_CHOICES: Choice<TextPreset>[] = TEXT_PRESET_ORDER.map(
  (preset) => ({
    value: preset,
    label: TEXT_PRESETS[preset].label,
    hint: TEXT_PRESETS[preset].hint,
  }),
);

export const TextProperties = ({ layer }: { layer: TextLayer }) => {
  const edit = useLayerEditor(layer);
  return (
    <>
      <PropertySection title="Words">
        <ChoiceField
          label="Type"
          value={layer.preset}
          choices={PRESET_CHOICES}
          onChange={(preset) =>
            edit({
              ...textPresetPatch(preset, layer.text),
              fillFrame: true,
              part: 0,
            })
          }
        />
        <FormattedTextField
          label="Text"
          value={layer.content}
          onChange={(content) => edit({ content }, "content")}
        />
        <PageStepper
          layer={layer}
          label="Part in the preview"
          onShow={(position) => showLayerPage(layer, position)}
        />
        <FillFrameField
          checked={layer.fillFrame}
          onChange={(fillFrame) => edit({ fillFrame, part: 0 })}
        />
      </PropertySection>
      <BackgroundFields
        fill={layer.fill}
        onChange={(fill, field) => edit({ fill }, field)}
      />
      <TextAppearanceFields
        text={layer.text}
        onChange={(text, field) =>
          edit(
            text.fontSize === layer.text.fontSize
              ? { text }
              : { text, fillFrame: false },
            field,
          )
        }
      />
    </>
  );
};
