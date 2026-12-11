"use client";

import {
  createContext,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { StudioSectionGroup } from "@/components/edge/studio/edge-studio-section-nav";

export type EdgeStudioNavigation = {
  pathname: string;
  groups: StudioSectionGroup[];
  section: string;
};

type EdgeStudioNavigationContextValue = {
  studioNavigation: EdgeStudioNavigation | null;
  setStudioNavigation: Dispatch<SetStateAction<EdgeStudioNavigation | null>>;
};

export const EdgeStudioNavigationContext =
  createContext<EdgeStudioNavigationContextValue | null>(null);
