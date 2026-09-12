import { describe, expect, it } from "vitest";
import { buildSignalGroups, detectConditions } from "./conditions";
import { emptyMarkers } from "./markers";

describe("detectConditions", () => {
  it("separates prediabetes from the diabetes range", () => {
    expect(detectConditions({ ...emptyMarkers(), hba1c: 5.7 }, "female")).toContain("prediabetes");
    expect(detectConditions({ ...emptyMarkers(), hba1c: 6.5 }, "female")).toContain(
      "diabetesRange",
    );
    expect(detectConditions({ ...emptyMarkers(), hba1c: 5.6 }, "female")).toEqual([]);
  });

  it("uses a higher HDL floor for women", () => {
    expect(detectConditions({ ...emptyMarkers(), hdl: 45 }, "female")).toContain("hdlLow");
    expect(detectConditions({ ...emptyMarkers(), hdl: 45 }, "male")).toEqual([]);
  });

  it("uses a higher hemoglobin floor for men", () => {
    expect(detectConditions({ ...emptyMarkers(), hemoglobin: 13 }, "male")).toContain(
      "hemoglobinLow",
    );
    expect(detectConditions({ ...emptyMarkers(), hemoglobin: 13 }, "female")).toEqual([]);
  });

  it("reports nothing when the report carried no markers", () => {
    expect(detectConditions(emptyMarkers(), "other")).toEqual([]);
  });
});

describe("buildSignalGroups", () => {
  it("keeps a group with an empty message when its markers are missing", () => {
    const groups = buildSignalGroups(emptyMarkers(), []);

    expect(groups).toHaveLength(3);
    for (const group of groups) {
      expect(group.readings).toEqual([]);
      expect(group.flag).toBeNull();
    }
    expect(groups[0].emptyMessage).toBe("No glucose data in this report");
  });

  it("labels the group with its most serious flag", () => {
    const markers = { ...emptyMarkers(), hba1c: 6.8, fastingGlucose: 140 };
    const groups = buildSignalGroups(markers, detectConditions(markers, "male"));

    expect(groups[0].flag).toBe("Diabetes range");
    expect(groups[0].readings.map((reading) => reading.label)).toEqual([
      "HbA1c",
      "Fasting glucose",
    ]);
  });
});
