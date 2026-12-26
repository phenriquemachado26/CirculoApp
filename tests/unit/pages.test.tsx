import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import Home from "@/app/page";
import NotFound from "@/app/not-found";

describe("Home Page", () => {
  it("should render the title CírculoApp", () => {
    render(<Home />);
    const title = screen.getByRole("heading", { level: 1, name: /CírculoApp/i });
    expect(title).toBeInTheDocument();
  });

  it("should contain the slogan", () => {
    render(<Home />);
    expect(
      screen.getByText(/Conectando pessoas, aproximando famílias/i)
    ).toBeInTheDocument();
  });

  it("should have disabled login button", () => {
    render(<Home />);
    const button = screen.getByRole("button", {
      name: /Entrar com Google/i,
    });
    expect(button).toBeDisabled();
  });
});

describe("404 Page", () => {
  it("should render 404 heading", () => {
    render(<NotFound />);
    const heading = screen.getByText("404");
    expect(heading).toBeInTheDocument();
  });

  it("should have link back to home", () => {
    render(<NotFound />);
    const link = screen.getByRole("link", {
      name: /Voltar para Home/i,
    });
    expect(link).toHaveAttribute("href", "/");
  });
});
