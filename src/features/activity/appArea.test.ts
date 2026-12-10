import { describe, expect, it } from "vitest";
import routes from "../../routes";
import { areaOfPath, currentAreaOf } from "./appArea";
import { deviceKindOf } from "./deviceKind";

describe("app areas", () => {
  it.each([
    [routes.dashboard(), "dashboard"],
    [routes.manuscript("abc"), "manuscripts"],
    [routes.passage("john-3"), "scripture"],
    [routes.sound("hymn"), "audio"],
    [routes.billing(), "billing"],
    [routes.usage(), "billing"],
    [routes.syncActivity(), "settings"],
    [routes.account(), "account"],
    [routes.studioItem("layer"), "studio"],
    [routes.cameraShare(), "camera"],
    [routes.terms(), "other"],
    ["/studioish", "other"],
  ])("maps %s to %s", (path, area) => {
    expect(areaOfPath(path)).toBe(area);
  });

  it("counts any page as presentation while presenting", () => {
    expect(currentAreaOf(routes.bible(), true)).toBe("presentation");
  });
});

describe("device kind", () => {
  it("tells desktops, tablets and phones apart", () => {
    expect(deviceKindOf(false, 400)).toBe("desktop");
    expect(deviceKindOf(true, 400)).toBe("phone");
    expect(deviceKindOf(true, 800)).toBe("tablet");
  });
});
