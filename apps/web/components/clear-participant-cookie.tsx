"use client";

import { useEffect } from "react";

type ClearParticipantCookieProps = {
  sessionId?: string;
};

export function ClearParticipantCookie({ sessionId }: ClearParticipantCookieProps) {
  useEffect(() => {
    const url = sessionId
      ? `/api/auth/clear-participant?sessionId=${encodeURIComponent(sessionId)}`
      : "/api/auth/clear-participant";
    fetch(url).catch(() => {});
  }, [sessionId]);

  return null;
}
