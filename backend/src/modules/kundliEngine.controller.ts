import { Request, Response } from "express";
import { IUserKundliRequest } from "../types/user.type";
import { generateKundli } from "../utils/kundliEngin";

export const getUserKundliDetilas = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const {
      name,
      date,
      latitude,
      longitude,
      timezone = "Asia/Kolkata",
      ayanamsa,
    } = req.body as IUserKundliRequest;

    if (
      !name ||
      !date ||
      latitude === undefined ||
      longitude === undefined ||
      !timezone
    ) {
      return res.status(400).json({
        success: false,
        message: "All required fields are mandatory.",
      });
    }

    if (typeof name !== "string" || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: "Invalid name.",
      });
    }

    const birthDate = new Date(date);

    if (Number.isNaN(birthDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid birth date.",
      });
    }

    if (latitude < -90 || latitude > 90) {
      return res.status(400).json({
        success: false,
        message: "Latitude must be between -90 and 90.",
      });
    }

    if (longitude < -180 || longitude > 180) {
      return res.status(400).json({
        success: false,
        message: "Longitude must be between -180 and 180.",
      });
    }

    if (typeof timezone !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid timezone.",
      });
    }

    const result = {
      name: name.trim(),
      birthDate,
      latitude: Number(latitude),
      longitude: Number(longitude),
      timezone,
      ayanamsa: ayanamsa ?? "lahiri",
    };

    const kundli = await generateKundli(result);

    return res.status(200).json({
      success: true,
      message: "Data validated successfully.",
      data: kundli,
    });
  } catch (error: unknown) {
    console.error(error);

    const message =
      error instanceof Error ? error.message : "Internal Server Error";

    return res.status(500).json({
      success: false,
      message,
    });
  }
};
