import Link from "next/link";
import { GraduationCap } from "lucide-react";
import {
  SUPPORT_EMAIL,
  SUPPORT_LOCATION,
  SUPPORT_PHONE,
  SUPPORT_PHONE_DISPLAY,
  SUPPORT_SECONDARY_PHONE,
  SUPPORT_SECONDARY_PHONE_DISPLAY,
} from "@/lib/contact-info";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#d4e2f5] bg-[#eaf2ff]">
      <div className="mx-auto max-w-7xl px-4 pb-0 pt-9 sm:pt-12">
        <div className="mb-8 grid grid-cols-2 gap-6 sm:mb-12 sm:gap-8 lg:grid-cols-4">
          <div className="col-span-2 min-w-0 lg:col-span-1">
            <div className="mb-3 flex items-center gap-2 sm:mb-4">
              <GraduationCap className="h-8 w-8 text-[#1261f5] sm:h-9 sm:w-9" strokeWidth={2.2} aria-hidden="true" />
              <span className="font-bold text-xl tracking-tight">
                <span className="text-[#071b49]">AI</span>{" "}
                <span className="text-[#1261f5]">Explorer</span>
              </span>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-slate-600 sm:text-sm">
              Pakistan's premier online learning platform. Learn skills, build your future, and unlock earning opportunities.
            </p>
          </div>
          <div className="min-w-0">
            <h4 className="mb-3 font-semibold text-[#071b49] sm:mb-6">Quick Links</h4>
            <ul className="space-y-3 text-sm text-slate-600">
              <li><Link href="/courses" className="hover:text-primary transition-colors">Courses</Link></li>
              <li><Link href="/packages" className="hover:text-primary transition-colors">Packages</Link></li>
              <li><Link href="/about" className="hover:text-primary transition-colors">About Us</Link></li>
              <li><Link href="/affiliate" className="hover:text-primary transition-colors">Affiliate Program</Link></li>
              <li><Link href="/contact" className="hover:text-primary transition-colors">Contact</Link></li>
            </ul>
          </div>
          <div className="min-w-0">
            <h4 className="mb-3 font-semibold text-[#071b49] sm:mb-6">Legal</h4>
            <ul className="space-y-3 text-sm text-slate-600">
              <li><Link href="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-primary transition-colors">Terms & Conditions</Link></li>
              <li><Link href="/refund" className="hover:text-primary transition-colors">Refund Policy</Link></li>
            </ul>
          </div>
          <div className="col-span-2 min-w-0 lg:col-span-1">
            <h4 className="mb-3 font-semibold text-[#071b49] sm:mb-6">Contact</h4>
            <ul className="space-y-3 text-sm text-slate-600">
              <li className="flex items-center gap-3">
                <span className="text-slate-500">📧</span>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="break-all hover:text-primary transition-colors">{SUPPORT_EMAIL}</a>
              </li>
              <li className="flex items-center gap-3">
                <span className="text-slate-500">📱</span>
                <a href={`tel:${SUPPORT_PHONE}`} className="hover:text-primary transition-colors">{SUPPORT_PHONE_DISPLAY}</a>
              </li>
              <li className="flex items-center gap-3">
                <span className="text-slate-500">📱</span>
                <a href={`tel:${SUPPORT_SECONDARY_PHONE}`} className="hover:text-primary transition-colors">{SUPPORT_SECONDARY_PHONE_DISPLAY}</a>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-slate-500">📍</span>
                <span>{SUPPORT_LOCATION}</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="flex flex-col items-center justify-between gap-4 border-t border-[#d4e2f5] pb-16 pt-6 text-xs text-slate-500 sm:pb-20 sm:pt-8 sm:text-sm md:flex-row lg:pb-0 lg:pr-16 2xl:pr-0">
          <p className="-translate-y-4 text-center">© {new Date().getFullYear()} AI Explorer. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}