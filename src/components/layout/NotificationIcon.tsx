"use client";

import { Bell } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { NotificationDrawer } from "./NotificationDrawer";

type NotificationIconProps = {
  hasUnreadNotifications?: boolean;
};

export function NotificationIcon({
  hasUnreadNotifications = false,
}: NotificationIconProps): ReactElement {
  const t = useTranslations();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => setIsDrawerOpen(true)}
        aria-label={
          hasUnreadNotifications
            ? t("Header.unreadNotifications")
            : t("Header.notifications")
        }
        title={t("Header.notifications")}
      >
        <Bell className="h-5 w-5" />
        {hasUnreadNotifications && (
          <span
            className="absolute top-1 right-1 h-2 w-2 rounded-full bg-destructive"
            aria-hidden="true"
            data-testid="unread-indicator"
          />
        )}
      </Button>
      <NotificationDrawer open={isDrawerOpen} onOpenChange={setIsDrawerOpen} />
    </>
  );
}
