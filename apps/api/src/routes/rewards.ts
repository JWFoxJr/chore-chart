import { Router } from "express";
import { prisma } from "../db/prisma.js";
import { Prisma } from "@prisma/client";

export const rewardsRouter = Router();

rewardsRouter.get("/rewards", async (_req, res, next) => {
  try {
    const rewards = await prisma.reward.findMany({
      orderBy: {
        title: "asc",
      },
      select: {
        id: true,
        title: true,
        costPoints: true,
        active: true,
      },
    });

    res.json(rewards);
  } catch (err) {
    next(err);
  }
});

rewardsRouter.post("/rewards", async (req, res, next) => {
  const body: unknown = req.body;

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return res.status(400).json({
      error: "body must be a JSON object",
    });
  }

  const { title, costPoints } = body as {
    title?: unknown;
    costPoints?: unknown;
  };

  if (typeof title !== "string" || title.trim().length === 0) {
    return res.status(400).json({
      error: "title is required",
    });
  }

  if (
    typeof costPoints !== "number" ||
    !Number.isInteger(costPoints) ||
    costPoints <= 0 ||
    costPoints > 2147483647
  ) {
    return res.status(400).json({
      error: "costPoints must be a positive integer no greater than 2147483647",
    });
  }

  try {
    const reward = await prisma.reward.create({
      data: {
        title: title.trim(),
        costPoints,
        active: true,
      },
      select: {
        id: true,
        title: true,
        costPoints: true,
        active: true,
      },
    });

    res.status(201).json(reward);
  } catch (err) {
    next(err);
  }
});

rewardsRouter.patch("/rewards/:id", async (req, res, next) => {
  const { id } = req.params;
  const body: unknown = req.body;

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return res.status(400).json({
      error: "body must be a JSON object",
    });
  }

  const { title, costPoints, active } = body as {
    title?: unknown;
    costPoints?: unknown;
    active?: unknown;
  };

  const data: {
    title?: string;
    costPoints?: number;
    active?: boolean;
  } = {};

  if (title !== undefined) {
    if (typeof title !== "string" || title.trim().length === 0) {
      return res.status(400).json({
        error: "title must be a non-empty string",
      });
    }

    data.title = title.trim();
  }

  if (costPoints !== undefined) {
    if (
      typeof costPoints !== "number" ||
      !Number.isInteger(costPoints) ||
      costPoints <= 0 ||
      costPoints > 2147483647
    ) {
      return res.status(400).json({
        error:
          "costPoints must be a positive integer no greater than 2147483647",
      });
    }

    data.costPoints = costPoints;
  }

  if (active !== undefined) {
    if (typeof active !== "boolean") {
      return res.status(400).json({
        error: "active must be a boolean",
      });
    }

    data.active = active;
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({
      error: "provide title, costPoints, or active",
    });
  }

  try {
    const reward = await prisma.reward.update({
      where: { id },
      data,
      select: {
        id: true,
        title: true,
        costPoints: true,
        active: true,
      },
    });

    res.json(reward);
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      return res.status(404).json({
        error: "reward not found",
      });
    }

    next(err);
  }
});
