import { Router } from "express";
import { prisma } from "../db/prisma.js";

export const redemptionsRouter = Router();

redemptionsRouter.post("/redemptions", async (req, res, next) => {
  const body: unknown = req.body;

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return res.status(400).json({
      error: "body must be a JSON object",
    });
  }

  const { userId, rewardId } = body as {
    userId?: unknown;
    rewardId?: unknown;
  };

  if (typeof userId !== "string" || userId.trim().length === 0) {
    return res.status(400).json({
      error: "userId is required",
    });
  }

  if (typeof rewardId !== "string" || rewardId.trim().length === 0) {
    return res.status(400).json({
      error: "rewardId is required",
    });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
      });

      if (user === null) {
        return { status: 404, data: { error: "user not found" } };
      }

      if (!user.active) {
        return { status: 400, data: { error: "user is inactive" } };
      }

      const reward = await tx.reward.findUnique({
        where: { id: rewardId },
      });

      if (reward === null) {
        return { status: 404, data: { error: "reward not found" } };
      }

      if (!reward.active) {
        return { status: 400, data: { error: "reward is inactive" } };
      }

      const now = new Date();

      const earned = await tx.choreCompletion.aggregate({
        where: {
          userId: user.id,
          completedAt: {
            lte: now,
          },
        },
        _sum: {
          pointsAwarded: true,
        },
      });

      const spent = await tx.rewardRedemption.aggregate({
        where: {
          userId: user.id,
        },
        _sum: {
          pointsSpent: true,
        },
      });

      const availablePoints =
        (earned._sum.pointsAwarded ?? 0) - (spent._sum.pointsSpent ?? 0);

      if (availablePoints < reward.costPoints) {
        return {
          status: 409,
          data: {
            error: "insufficient points",
            availablePoints,
            costPoints: reward.costPoints,
          },
        };
      }

      const redemption = await tx.rewardRedemption.create({
        data: {
          userId: user.id,
          rewardId: reward.id,
          pointsSpent: reward.costPoints,
        },
        select: {
          id: true,
          userId: true,
          rewardId: true,
          pointsSpent: true,
          redeemedAt: true,
        },
      });

      return {
        status: 201,
        data: redemption,
      };
    });

    res.status(result.status).json(result.data);
  } catch (err) {
    next(err);
  }
});
