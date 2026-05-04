import { describe, expect, it } from "vitest";
import { buildTelegramMessageContextForTest } from "./bot-message-context.test-harness.js";

describe("buildTelegramMessageContext reply metadata", () => {
  /**
   * Build an inbound group context where requireMention is explicitly off so
   * non-mention messages are not gated out and we can inspect the canonical
   * reply metadata that flows into FinalizedMsgContext.
   */
  async function buildOpenGroupReplyCtx(params: {
    replyFromId: number;
    replyFromUsername?: string;
    replyText?: string;
  }) {
    return await buildTelegramMessageContextForTest({
      message: {
        message_id: 200,
        chat: { id: -1009999999999, type: "supergroup", title: "Open Group" },
        date: 1700000100,
        text: "ну такое",
        from: { id: 42, first_name: "Alice" },
        reply_to_message: {
          message_id: 17,
          text: params.replyText ?? "earlier turn",
          from: {
            id: params.replyFromId,
            first_name: "Sender",
            username: params.replyFromUsername,
            is_bot: false,
          },
        },
      },
      resolveGroupActivation: () => false,
      resolveGroupRequireMention: () => false,
      resolveTelegramGroupConfig: () => ({
        groupConfig: { requireMention: false },
        topicConfig: undefined,
      }),
    });
  }

  it("marks IsReplyToBot true and exposes reply sender metadata when replying to the bot", async () => {
    // Test harness primaryCtx.me.id is 7.
    const ctx = await buildOpenGroupReplyCtx({
      replyFromId: 7,
      replyFromUsername: "openclaw_test_bot",
      replyText: "earlier bot turn",
    });

    expect(ctx).not.toBeNull();
    expect(ctx?.ctxPayload?.ReplyToId).toBe("17");
    expect(ctx?.ctxPayload?.ReplyToSenderId).toBe("7");
    expect(ctx?.ctxPayload?.ReplyToSenderUsername).toBe("openclaw_test_bot");
    expect(ctx?.ctxPayload?.IsReplyToBot).toBe(true);
  });

  it("leaves IsReplyToBot undefined when replying to another user", async () => {
    const ctx = await buildOpenGroupReplyCtx({
      replyFromId: 999,
      replyFromUsername: "someoneelse",
    });

    expect(ctx).not.toBeNull();
    expect(ctx?.ctxPayload?.ReplyToId).toBe("17");
    expect(ctx?.ctxPayload?.ReplyToSenderId).toBe("999");
    expect(ctx?.ctxPayload?.ReplyToSenderUsername).toBe("someoneelse");
    expect(ctx?.ctxPayload?.IsReplyToBot).toBeUndefined();
  });
});
