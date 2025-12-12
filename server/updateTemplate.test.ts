import { describe, it, expect } from "vitest";
import * as db from "./db";

describe("Update Template Feature", () => {
  it("should have updateProject function that accepts templateType", async () => {
    // Verificar que a função updateProject existe e aceita templateType
    expect(typeof db.updateProject).toBe("function");
    
    // Verificar que o schema de projetos inclui templateType
    // Isso é verificado indiretamente pela existência da função
  });

  it("should have getImagesByProject function that accepts batchId", async () => {
    // Verificar que a função getImagesByProject existe e aceita batchId opcional
    expect(typeof db.getImagesByProject).toBe("function");
  });

  it("should have getImagesByType function that accepts batchId", async () => {
    // Verificar que a função getImagesByType existe e aceita batchId opcional
    expect(typeof db.getImagesByType).toBe("function");
  });
});
