import { Request, Response } from "express";
import {
  normalizeIndianPhone,
  validateOtp,
} from "./otp.validator";

export async function sendOtpController(
  req: Request,
  res: Response
) {
  try {
    const { phone } = req.body;

    if (typeof phone !== "string") {
      return res.status(400).json({
        message: "Phone number is required",
      });
    }

    const normalizedPhone = normalizeIndianPhone(phone);

    return res.status(200).json({
      message: "Send OTP request validated",
      phone: normalizedPhone,
    });
  } catch (error) {
    return res.status(400).json({
      message:
        error instanceof Error
          ? error.message
          : "Invalid request",
    });
  }
}

export async function verifyOtpController(
  req: Request,
  res: Response
) {
  try {
    const { phone, otp } = req.body;

    if (
      typeof phone !== "string" ||
      typeof otp !== "string"
    ) {
      return res.status(400).json({
        message: "Phone and OTP are required",
      });
    }

    const normalizedPhone = normalizeIndianPhone(phone);

    if (!validateOtp(otp)) {
      return res.status(400).json({
        message: "OTP must contain exactly 6 digits",
      });
    }

    return res.status(200).json({
      message: "Verify OTP request validated",
      phone: normalizedPhone,
    });
  } catch (error) {
    return res.status(400).json({
      message:
        error instanceof Error
          ? error.message
          : "Invalid request",
    });
  }
}