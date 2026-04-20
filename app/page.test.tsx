import type { ImgHTMLAttributes } from "react";

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Home from "./page";

vi.mock("next/image", () => ({
  default: (
    props: ImgHTMLAttributes<HTMLImageElement> & {
      src?: string;
      priority?: boolean;
    },
  ) => {
    const { alt, src, priority, ...rest } = props;
    void priority;
    return (
      // eslint-disable-next-line @next/next/no-img-element -- mock for tests
      <img alt={alt ?? ""} src={typeof src === "string" ? src : ""} {...rest} />
    );
  },
}));

describe("Home", () => {
  it("renders the main heading", () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", {
        level: 1,
      }),
    ).toHaveTextContent("To get started, edit the page.tsx file.");
  });

  it("links to Next.js documentation", () => {
    render(<Home />);
    const docLinks = screen.getAllByRole("link", { name: /^documentation$/i });
    expect(docLinks.length).toBeGreaterThanOrEqual(1);
    expect(docLinks[0]).toHaveAttribute(
      "href",
      expect.stringContaining("nextjs.org/docs"),
    );
  });
});
