import nodemailer from "nodemailer";
import dbConnect from "@/lib/db";
import { Settings } from "@/models";

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail({ to, subject, html, text }: EmailOptions) {
  try {
    await dbConnect();
    const rows = await Settings.find({
      key: { $in: ["smtpHost", "smtpPort", "smtpUser", "smtpPassword", "senderName", "senderEmail"] },
    }).select("key value").lean();
    const settings = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    const host = process.env.SMTP_HOST || String(settings.smtpHost || "");
    const port = Number(process.env.SMTP_PORT || settings.smtpPort || 587);
    const user = process.env.SMTP_USER || String(settings.smtpUser || "");
    const password = process.env.SMTP_PASS || String(settings.smtpPassword || "");
    if (!host || !user || !password) {
      const error = new Error("SMTP is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS or configure stored SMTP settings.");
      console.error(error.message);
      return { success: false, error };
    }
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: process.env.SMTP_SECURE === "true" || port === 465,
      auth: { user, pass: password },
    });
    const info = await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME || settings.senderName || "AI Explorer"}" <${process.env.SMTP_FROM || settings.senderEmail || user}>`,
      to,
      subject,
      html,
      text,
    });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Email send error:", error);
    return { success: false, error };
  }
}

export function getEmailVerificationUrl(token: string) {
  return `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/verify-email?token=${token}`;
}

export function getPasswordResetUrl(token: string) {
  return `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/reset-password?token=${token}`;
}

export function verificationEmailHTML(name: string, url: string) {
  return `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #0f172a;">Welcome to AI Explorer, ${name}!</h2>
      <p style="color: #334155;">Please verify your email address by clicking the button below:</p>
      <a href="${url}" style="display: inline-block; background: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0;">Verify Email</a>
      <p style="color: #64748b; font-size: 14px;">If you didn't create an account, you can safely ignore this email.</p>
    </div>
  `;
}

export function passwordResetEmailHTML(name: string, url: string) {
  return `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #0f172a;">Password Reset Request</h2>
      <p style="color: #334155;">Hi ${name}, you requested a password reset for your AI Explorer account.</p>
      <a href="${url}" style="display: inline-block; background: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0;">Reset Password</a>
      <p style="color: #64748b; font-size: 14px;">This link expires in 1 hour. If you didn't request this, please ignore this email.</p>
    </div>
  `;
}

export function paymentApprovedEmailHTML(name: string, invoiceNumber: string) {
  return `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #0f172a;">Payment Approved ✅</h2>
      <p style="color: #334155;">Hi ${name}, your payment has been approved.</p>
      <p style="color: #334155;">Invoice: <strong>${invoiceNumber}</strong></p>
      <p style="color: #334155;">You can now access your purchased courses.</p>
    </div>
  `;
}

export function commissionGeneratedEmailHTML(name: string, amount: string, currency: string) {
  return `
    <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #0f172a;">Commission Earned 💰</h2>
      <p style="color: #334155;">Hi ${name}, you've earned a commission of <strong>${currency} ${amount}</strong>.</p>
      <p style="color: #334155;">It has been added to your wallet as pending.</p>
    </div>
  `;
}