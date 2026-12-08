import { describe, expect, it } from "vitest";

import { htmlToText } from "./page-text.js";

describe("page text", () => {
  it("drops scripts, styles and comments", () => {
    const text = htmlToText(
      "<html><head><style>p{color:red}</style><script>alert('x')</script></head>" +
        "<body><!-- hidden --><p>Visible words</p></body></html>",
    );

    expect(text).toBe("Visible words");
  });

  it("spaces block elements and decodes entities", () => {
    const text = htmlToText(
      "<p>EUR&nbsp;1,200</p><p>per month &amp; tuition</p><ul><li>One</li><li>Two</li></ul>",
    );

    expect(text).toBe("EUR 1,200 per month & tuition One Two");
  });

  it("decodes numeric character references", () => {
    expect(htmlToText("<p>&#163;1,200 &#x20ac;</p>")).toBe("\u00a31,200 \u20ac");
  });
});
