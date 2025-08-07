"use client";

import { usePathname } from "next/navigation";
import { AppLayout } from "@/components/app-layout";

interface ConditionalLayoutProps {
  children: React.ReactNode;
}

export function ConditionalLayout({ children }: ConditionalLayoutProps) {
  const pathname = usePathname();
  
  // Check if we're on an auth route (login, register, etc.)
  const isAuthRoute = pathname?.startsWith("/login") || pathname?.startsWith("/auth");
  
  // If it's an auth route, return children without AppLayout
  if (isAuthRoute) {
    return <>{children}</>;
  }
  
  // For all other routes, wrap with AppLayout
  return (
    <div className="flex h-screen overflow-hidden">
      <AppLayout>{children}</AppLayout>
    </div>
  );
} 