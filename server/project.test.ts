import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };

  return { ctx };
}

describe("project routes", () => {
  it("should have project.list procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.project.list).toBeDefined();
  });

  it("should have project.create procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.project.create).toBeDefined();
  });

  it("should have pain.discover procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.pain.discover).toBeDefined();
  });

  it("should have carousel.generate procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.carousel.generate).toBeDefined();
  });

  it("should have carousel.regenerate procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.carousel.regenerate).toBeDefined();
  });

  it("should have image.create procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.image.create).toBeDefined();
  });

  it("should have image.upload procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.image.upload).toBeDefined();
  });

  it("should have aiImage.generate procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.aiImage.generate).toBeDefined();
  });

  it("should have aiImage.generatePrompt procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.aiImage.generatePrompt).toBeDefined();
  });

  it("should have imageLibrary.list procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.imageLibrary.list).toBeDefined();
  });

  it("should have referenceImage.list procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.referenceImage.list).toBeDefined();
  });

  it("should have referenceImage.create procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.referenceImage.create).toBeDefined();
  });

  it("should have screenshot.capture procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.screenshot.capture).toBeDefined();
  });

  it("should have screenshot.generateMockup procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.screenshot.generateMockup).toBeDefined();
  });

  it("should have aiImage.calculateNeeded procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.aiImage.calculateNeeded).toBeDefined();
  });

  it("should have aiImage.generateBatch procedure", () => {
    const { ctx } = createAuthContext();
    const caller = appRouter.createCaller(ctx);
    
    // Verify the procedure exists
    expect(caller.aiImage.generateBatch).toBeDefined();
  });
});
