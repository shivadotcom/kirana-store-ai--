// Simple 3-Role Permission Helper (Owner / Staff / Delivery Boy)
// Zero-friction default: solo shop owners remain in "owner" mode automatically.

export const ROLES = {
  owner: {
    id: "owner",
    label: "Owner",
    fullLabel: "Owner / Admin",
    shortLabel: "Owner",
    badgeCls: "bg-slate-900 text-white border-slate-800",
    description: "Full access to profits, costs, settings, deletes & PINs.",
  },
  staff: {
    id: "staff",
    label: "Staff",
    fullLabel: "Staff / Counter",
    shortLabel: "Staff",
    badgeCls: "bg-blue-50 text-blue-800 border-blue-200",
    description: "POS billing, GRN inbound, pack orders & Khata receipts. No cost/profit/deletes.",
  },
  rider: {
    id: "rider",
    label: "Rider",
    fullLabel: "Delivery Boy",
    shortLabel: "Rider",
    badgeCls: "bg-amber-50 text-amber-900 border-amber-300",
    description: "Deliveries only — address, Maps pin, mark delivered & collect payment.",
  },
};

const STAFF_TABS = new Set([
  "dashboard",
  "sales",
  "inventory",
  "restock",
  "deliveries",
  "customers",
]);

const RIDER_TABS = new Set(["deliveries"]);

export function canAccessTab(role = "owner", tabId = "dashboard") {
  if (role === "owner") return true;
  if (role === "rider") return RIDER_TABS.has(tabId);
  if (role === "staff") return STAFF_TABS.has(tabId);
  return false;
}

export function getDefaultTabForRole(role = "owner") {
  if (role === "rider") return "deliveries";
  return "dashboard";
}

export function canViewCost(role = "owner") {
  return role === "owner";
}

export function canDelete(role = "owner") {
  return role === "owner";
}

export function canManageSettings(role = "owner") {
  return role === "owner";
}

export function canCancelWithoutPin(role = "owner") {
  return role === "owner";
}

export function getRoleMeta(role = "owner") {
  return ROLES[role] || ROLES.owner;
}
