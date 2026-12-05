import { isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  buildContactIconItems,
  buildPersonalContactItems,
} from "@/components/document/templates/primitives";
import type { PersonalInfo } from "@/features/cv-editor/types";

function basePersonal(overrides: Partial<PersonalInfo> = {}): PersonalInfo {
  return {
    givenName: "Test",
    familyName: "User",
    fullName: "Test User",
    title: "",
    useAsHeadline: true,
    email: "",
    phone: "",
    address: "",
    postCode: "",
    city: "",
    location: "",
    driversLicense: "",
    linkedin: "",
    portfolio: "",
    socialLinks: [],
    dateOfBirth: "",
    placeOfBirth: "",
    gender: "",
    nationality: "",
    civilStatus: "",
    customFields: [],
    fieldVisibility: {},
    ...overrides,
  };
}

describe("buildPersonalContactItems", () => {
  it("uses profile handles for GitHub and clean labels for other social links", () => {
    const items = buildPersonalContactItems(
      basePersonal({
        socialLinks: ["https://github.com/KevyKenny", "dribbble.com/kennedy"],
      }),
    );

    expect(
      items.some(
        (item) => item.label === "KevyKenny" && item.platform === "github",
      ),
    ).toBe(true);
    expect(items.some((item) => item.label === "dribbble.com/kennedy")).toBe(true);
  });

  it("uses a hostname for website and profile handle for LinkedIn", () => {
    const items = buildPersonalContactItems(
      basePersonal({
        portfolio: "https://kennedy-sithole-portfolio.vercel.app",
        linkedin: "https://www.linkedin.com/in/kennedysithole15",
      }),
    );

    expect(
      items.find(
        (item) =>
          item.label === "kennedy-sithole-portfolio.vercel.app" &&
          item.platform === "website",
      )?.href,
    ).toBe(
      "https://kennedy-sithole-portfolio.vercel.app/",
    );
    expect(
      items.find(
        (item) =>
          item.label === "kennedysithole15" &&
          item.platform === "linkedin",
      )?.href,
    ).toBe(
      "https://www.linkedin.com/in/kennedysithole15",
    );
  });

  it("keeps only one GitHub and one LinkedIn profile", () => {
    const items = buildPersonalContactItems(
      basePersonal({
        linkedin: "https://linkedin.com/in/primary",
        socialLinks: [
          "https://linkedin.com/in/duplicate",
          "https://github.com/primary",
          "https://github.com/duplicate",
        ],
      }),
    );

    expect(items.filter((item) => item.platform === "linkedin")).toHaveLength(1);
    expect(items.filter((item) => item.platform === "github")).toHaveLength(1);
  });

  it("links custom fields when values look like URLs", () => {
    const items = buildPersonalContactItems(
      basePersonal({
        customFields: [{ id: "1", label: "Blog", value: "https://blog.example.com" }],
      }),
    );

    const blog = items.find((item) => item.fieldLabel === "Blog");
    expect(blog?.label).toBe("blog.example.com");
    expect(blog?.href).toBe("https://blog.example.com/");
  });

  it("detects GitHub when the website field holds a github.com URL", () => {
    const items = buildPersonalContactItems(
      basePersonal({
        portfolio: "https://github.com/KevyKenny",
        fieldVisibility: { website: true },
      }),
    );

    expect(
      items.some(
        (item) => item.platform === "github" && item.label === "github.com/KevyKenny",
      ),
    ).toBe(true);
  });
});

describe("buildContactIconItems", () => {
  it("assigns a GitHub brand icon for social, website, and custom GitHub links", () => {
    const fromSocial = buildContactIconItems(
      basePersonal({
        socialLinks: ["https://github.com/from-social"],
      }),
    );
    const fromWebsite = buildContactIconItems(
      basePersonal({
        portfolio: "https://github.com/from-website",
        fieldVisibility: { website: true },
      }),
    );
    const fromCustom = buildContactIconItems(
      basePersonal({
        customFields: [
          { id: "1", label: "GitHub", value: "https://github.com/from-custom" },
        ],
      }),
    );

    for (const items of [fromSocial, fromWebsite, fromCustom]) {
      const github = items.find((item) =>
        String(item.label).toLowerCase().includes("from-"),
      );
      expect(github?.icon).toBeTruthy();
      expect(isValidElement(github?.icon)).toBe(true);
      const markup = renderToStaticMarkup(github?.icon as ReactElement);
      expect(markup).toContain("tpl-brand-icon");
      expect(markup).toContain('viewBox="0 0 24 24"');
    }
  });

  it("omits redundant field labels when an icon is shown", () => {
    const items = buildContactIconItems(
      basePersonal({
        customFields: [
          { id: "1", label: "Github", value: "https://github.com/KevyKenny" },
        ],
      }),
    );

    const github = items.find((item) => item.href?.includes("github.com"));
    expect(github?.label).toBe("github.com/KevyKenny");
    expect(github?.label.toLowerCase()).not.toContain("github:");
  });

  it("keeps an icon on every personal-detail row", () => {
    const items = buildContactIconItems(
      basePersonal({
        email: "a@b.com",
        phone: "+123",
        city: "Harare",
        driversLicense: "BE",
        linkedin: "linkedin.com/in/test",
        portfolio: "example.com",
        socialLinks: ["https://github.com/test"],
        nationality: "Zimbabwean",
        fieldVisibility: {
          driversLicense: true,
          website: true,
          linkedin: true,
          nationality: true,
        },
      }),
    );

    expect(items.length).toBeGreaterThan(5);
    for (const item of items) {
      expect(item.icon).toBeTruthy();
    }
  });
});
