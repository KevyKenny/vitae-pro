import { describe, expect, it } from "vitest";
import { normalizePersonalInfo } from "@/lib/cvs/personal-info";

describe("normalizePersonalInfo whitespace", () => {
  it("keeps spaces typed mid-edit when trim is disabled", () => {
    const personal = normalizePersonalInfo(
      {
        givenName: "Mary ",
        title: "ICT ",
        address: "12 Main ",
        city: "Harare ",
      },
      { trim: false },
    );

    expect(personal.givenName).toBe("Mary ");
    expect(personal.title).toBe("ICT ");
    expect(personal.address).toBe("12 Main ");
    expect(personal.city).toBe("Harare ");
  });

  it("trims by default for rendering and export", () => {
    const personal = normalizePersonalInfo({
      title: "  ICT Graduate Trainee  ",
      address: " 12 Main ",
    });

    expect(personal.title).toBe("ICT Graduate Trainee");
    expect(personal.address).toBe("12 Main");
  });
});
