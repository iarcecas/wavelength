"use client";

import { Sparkles } from "lucide-react";
import type { TakeawayHeadline } from "@/lib/headlines";

interface TakeawayBannerProps {
  headline: TakeawayHeadline;
}

export function TakeawayBanner({ headline }: TakeawayBannerProps) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-[#22E58B]/20 bg-[#22E58B]/[0.04] px-4 py-3">
      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#22E58B]" />
      <div className="min-w-0 text-sm leading-snug">
        <span className="font-semibold text-[#FAFAFA]">{headline.lead}</span>
        {headline.detail && (
          <span className="ml-2 text-xs text-[#A1A1AA]">{headline.detail}</span>
        )}
      </div>
    </div>
  );
}
