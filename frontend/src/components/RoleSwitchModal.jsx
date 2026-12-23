import React, { useState, useEffect } from "react";
import { X, ShieldCheck, Users, Bike, Lock, AlertTriangle } from "lucide-react";
import { ROLES } from "../utils/roles";

const ROLE_ICONS = {
  owner: ShieldCheck,
  staff: Users,
  rider: Bike,
};

export default function RoleSwitchModal({
  open,
  onClose,
  activeRole = "owner",
  profile = {},
  onSwitchRole,
  onOpenSettings,
  onForgotPin,
}) {
  const [selectedRole, setSelectedRole] = useState(null);
  const [pinInput, setPinInput] = useState("");
  const [error, setError] = useState("");

  const ownerPin = String(profile?.ownerPin || "1234").trim();
  const isDefaultOwnerPin = ownerPin === "1234" || ownerPin.length < 4;

  useEffect(() => {
    if (open) {
      setSelectedRole(null);
      setPinInput("");
      setError("");
    }
  }, [open]);

  if (!open) return null;

  const handleChooseRole = (roleId) => {
    setError("");
    setPinInput("");

    if (roleId === activeRole) {
      onClose();
      return;
    }

    // Security guard: require changing Owner PIN off default "1234" before handing device to Staff/Rider
    if (roleId !== "owner" && isDefaultOwnerPin) {
      setSelectedRole(roleId);
      setError(
        'Change your default Owner PIN (currently "1234") in Settings before switching to Staff or Delivery Boy mode.'
      );
      return;
    }

    // Switching DOWN from Owner to Staff/Rider takes 1 tap (no PIN)
    if (activeRole === "owner" && roleId !== "owner") {
      onSwitchRole(roleId);
      onClose();
      return;
    }

    // Switching UP to Owner (or between Staff <-> Rider) always requires PIN
    setSelectedRole(roleId);
  };

  const handleConfirmPin = (e) => {
    e.preventDefault();
    if (!selectedRole) return;
    const entered = pinInput.trim();
    const targetPin =
      selectedRole === "staff" && profile?.staffPin
        ? String(profile.staffPin).trim()
        : selectedRole === "rider" && profile?.riderPin
          ? String(profile.riderPin).trim()
          : ownerPin;

    if (entered === ownerPin || entered === targetPin) {
      onSwitchRole(selectedRole);
      onClose();
    } else {
      setError(
        selectedRole === "owner"
          ? "Incorrect Owner PIN."
          : "Incorrect PIN. Enter Owner PIN or this role's PIN."
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold">Switch Staff Role</h2>
            <p className="text-[11px] text-slate-300">
              Hand this phone/tablet to Staff or Delivery Boy safely.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Close role switcher"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3 text-xs">
          {/* 3 Role Cards */}
          <div className="space-y-2">
            {["owner", "staff", "rider"].map((roleId) => {
              const meta = ROLES[roleId];
              const Icon = ROLE_ICONS[roleId];
              const isActive = activeRole === roleId;
              const isSelected = selectedRole === roleId;
              return (
                <button
                  key={roleId}
                  type="button"
                  onClick={() => handleChooseRole(roleId)}
                  className={`w-full p-3 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                    isActive
                      ? "bg-emerald-50 border-emerald-500 ring-1 ring-emerald-300"
                      : isSelected
                        ? "bg-slate-50 border-slate-900"
                        : "bg-white border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="p-2 rounded-xl bg-slate-100 text-slate-800 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{meta.fullLabel}</span>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                          Active
                        </span>
                      )}
                      {!isActive && activeRole !== "owner" && roleId === "owner" && (
                        <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      {meta.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Warning if Owner PIN is still default "1234" */}
          {selectedRole && selectedRole !== "owner" && isDefaultOwnerPin && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2">
              <div className="flex items-start gap-2 text-[11px]">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {onOpenSettings && activeRole === "owner" && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer"
                >
                  Change Owner PIN in Settings
                </button>
              )}
            </div>
          )}

          {/* PIN Entry Form when switching up to Owner */}
          {selectedRole && !(selectedRole !== "owner" && isDefaultOwnerPin) && (
            <form
              onSubmit={handleConfirmPin}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
            >
              <label className="block font-bold text-slate-800">
                Enter {selectedRole === "owner" ? "Owner" : "PIN"} to switch to{" "}
                {ROLES[selectedRole].fullLabel}
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="4-digit PIN"
                className="w-full px-3 py-2.5 text-center tracking-widest text-base font-black bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {error && <div className="text-[11px] font-semibold text-rose-600">{error}</div>}
              <button
                type="submit"
                className="w-full min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
              >
                Unlock {ROLES[selectedRole].shortLabel} Mode
              </button>
              {selectedRole === "owner" && onForgotPin && (
                <button
                  type="button"
                  onClick={onForgotPin}
                  className="w-full text-center text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 hover:underline pt-1 cursor-pointer"
                >
                  Forgot Owner PIN? Sign out &amp; log in as Owner
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
