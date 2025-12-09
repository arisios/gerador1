import { describe, it, expect } from "vitest";
import * as db from "./db";

describe("Check Carousel URLs", () => {
  it("should show URLs of finalized carousels", async () => {
    const finalized = await db.getFinalizedCarouselsByProject(1);
    console.log("=== Carrosséis Finalizados ===");
    console.log("Total:", finalized.length);
    
    if (finalized.length > 0) {
      const c = finalized[0];
      console.log("\n=== Primeiro Carrossel Finalizado ===");
      console.log("ID:", c.id);
      console.log("hookImageUrl:", c.hookImageUrl?.substring(0, 80) || "NULL");
      console.log("slide1ImageUrl:", c.slide1ImageUrl?.substring(0, 80) || "NULL");
      console.log("slide2ImageUrl:", c.slide2ImageUrl?.substring(0, 80) || "NULL");
      console.log("msgSubImageUrl:", c.msgSubImageUrl?.substring(0, 80) || "NULL");
      console.log("ctaImageUrl:", c.ctaImageUrl?.substring(0, 80) || "NULL");
      
      // Test if URL is accessible
      if (c.hookImageUrl) {
        console.log("\n=== Testando acesso à URL ===");
        try {
          const response = await fetch(c.hookImageUrl);
          console.log("Status:", response.status, response.ok ? "OK" : "ERRO");
          console.log("Content-Type:", response.headers.get("content-type"));
          console.log("Content-Length:", response.headers.get("content-length"));
        } catch (e: any) {
          console.log("Erro ao acessar URL:", e.message);
        }
      }
    }
    
    expect(finalized.length).toBeGreaterThan(0);
  });
});
