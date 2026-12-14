import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "./page";

describe("Home", () => {
  it("renders the product headline", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", {
        level: 1,
      }),
    ).toHaveTextContent("Transforme consultas SQL em relatórios");
  });

  it("links to the admin and login routes", () => {
    render(<Home />);

    expect(screen.getByRole("link", { name: /abrir admin/i })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByRole("link", { name: /entrar/i })).toHaveAttribute(
      "href",
      "/login",
    );
  });
});
