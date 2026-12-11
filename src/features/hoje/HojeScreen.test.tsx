import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HojeScreen } from "./HojeScreen";
import { parseClock } from "../../domain/time";

const now = parseClock("15:00");

describe("tela Hoje", () => {
  it("mostra trabalhado, banco, previsão de saída e inconsistências sem scroll", () => {
    render(<HojeScreen now={now} />);
    expect(screen.getByText("05:18")).toBeInTheDocument(); // 208 + 110 min
    expect(screen.getByText("+06:20")).toBeInTheDocument();
    expect(screen.getByText("17:42")).toBeInTheDocument();
    expect(screen.getByText("Inconsistências")).toBeInTheDocument();
    expect(screen.getByText("Ajuste de 11/12 aguardando aprovação")).toBeInTheDocument();
  });

  it("muda a ação conforme o estado: entrar em intervalo e voltar", () => {
    render(<HojeScreen now={now} />);
    expect(screen.getByRole("button", { name: "Registrar saída" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Iniciar intervalo" }));
    expect(screen.getByRole("button", { name: "Voltar do intervalo" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Em intervalo desde 15:00");
  });
});
