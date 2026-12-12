import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it } from "vitest";

import { Badge } from "./badge";
import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { cx } from "./cx";
import { Input, Select } from "./field-controls";
import { Card } from "./card";

describe("cx", () => {
  it("joins the truthy parts and drops the rest", () => {
    expect(cx("a", false, undefined, null, "b", "")).toBe("a b");
    expect(cx()).toBe("");
  });
});

describe("Button", () => {
  it("is a button that cannot submit a form by accident", () => {
    expect(renderToStaticMarkup(<Button>Save</Button>)).toContain('type="button"');
  });

  it("keeps an explicit type and extra attributes", () => {
    const html = renderToStaticMarkup(
      <Button type="submit" aria-busy="true">
        Save
      </Button>,
    );
    expect(html).toContain('type="submit"');
    expect(html).toContain('aria-busy="true"');
  });

  it("uses the audited pairs for each variant", () => {
    expect(renderToStaticMarkup(<Button>Go</Button>)).toContain("text-on-accent");
    expect(renderToStaticMarkup(<Button variant="secondary">Go</Button>)).toContain(
      "border-line-strong",
    );
    expect(renderToStaticMarkup(<Button variant="ghost">Go</Button>)).toContain("text-accent");
  });

  it("lets the caller extend the classes", () => {
    expect(renderToStaticMarkup(<Button className="w-full">Go</Button>)).toContain("w-full");
  });
});

describe("form controls", () => {
  it("renders a text input by default and passes the type through", () => {
    expect(renderToStaticMarkup(<Input name="q" />)).toContain('type="text"');
    expect(renderToStaticMarkup(<Input type="search" name="q" />)).toContain('type="search"');
  });

  it("flags an invalid input for assistive technology", () => {
    expect(renderToStaticMarkup(<Input aria-invalid="true" />)).toContain('aria-invalid="true"');
    expect(renderToStaticMarkup(<Input aria-invalid="true" />)).toContain(
      "aria-invalid:border-danger",
    );
  });

  it("renders a select with its options", () => {
    const html = renderToStaticMarkup(
      <Select aria-label="Level" defaultValue="pg">
        <option value="pg">Postgraduate</option>
      </Select>,
    );
    expect(html).toContain("<select");
    expect(html).toContain("Postgraduate");
  });

  it("lets a multiple select size itself instead of clipping its rows", () => {
    const html = renderToStaticMarkup(
      <Select aria-label="Destinations" multiple size={8}>
        <option value="DE">Germany</option>
      </Select>,
    );

    expect(html).toContain('multiple=""');
    expect(html).not.toContain("h-10");
    expect(html).toContain("h-auto");
  });

  it("associates the checkbox label with the control", () => {
    const html = renderToStaticMarkup(<Checkbox id="remote" label="Remote" />);
    expect(html).toContain('for="remote"');
    expect(html).toContain('id="remote"');
  });
});

describe("surfaces", () => {
  it("renders a card on the audited surface", () => {
    expect(renderToStaticMarkup(<Card>Body</Card>)).toContain("bg-surface");
  });

  it("keeps badge text on surface or the accent pair", () => {
    expect(renderToStaticMarkup(<Badge tone="warn">Soon</Badge>)).toContain("text-warn");
    expect(renderToStaticMarkup(<Badge tone="accent">New</Badge>)).toContain("text-on-accent");
  });
});
