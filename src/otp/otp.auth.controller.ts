import { Request, Response } from "express";
import { normalizeIndianPhone, validateOtp } from "./otp.validator";
import { sendOtp, verifyOtp } from "./otp.auth.service";

export async function sendOtpAuthController(
  req: Request,
  res: Response
) {
  try {
    const phone = normalizeIndianPhone(req.body.phone);

    const result = await sendOtp(phone);

    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({
      message: error instanceof Error ? error.message : "Request failed",
    });
  }
}

export async function verifyOtpAuthController(
  req: Request,
  res: Response
) {
  try {
    const { phone, otp, deviceId, deviceName } = req.body;

    if (
      typeof phone !== "string" ||
      typeof otp !== "string" ||
      !validateOtp(otp) ||
      !Number.isInteger(deviceId) ||
      typeof deviceName !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid OTP verification request",
      });
    }

    const result = await verifyOtp(
      normalizeIndianPhone(phone),
      otp,
      deviceId,
      deviceName
    );

    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({
      message: error instanceof Error ? error.message : "Verification failed",
    });
  }
}