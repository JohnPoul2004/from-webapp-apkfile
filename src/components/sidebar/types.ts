import React from 'react';
import { DashboardSection } from '../../types';

export type SidebarStatusBadge = {
  label: string;
  tone: 'live' | 'connected' | 'offline';
};

export interface SidebarQuotaProgress {
  used: number;
  limit: number;
  tierName: string;
}

export interface SidebarNavItemConfig {
  id: DashboardSection;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  statusBadge?: SidebarStatusBadge;
  quotaProgress?: SidebarQuotaProgress;
}

export interface SidebarSectionConfig {
  id: string;
  heading: string;
  moreLabel?: string;
  items: SidebarNavItemConfig[];
  moreItems?: SidebarNavItemConfig[];
}

export type AccountDropdownAction =
  | 'my-profile'
  | 'edit-profile'
  | 'account-info'
  | 'manage-account'
  | 'privacy-security'
  | 'sign-out';
