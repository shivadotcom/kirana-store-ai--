import React, { useState, useEffect } from "react";

const MONTHS = [
  { num: "01", label: "Jan" },
  { num: "02", label: "Feb" },
  { num: "03", label: "Mar" },
  { num: "04", label: "Apr" },
  { num: "05", label: "May" },
  { num: "06", label: "Jun" },
  { num: "07", label: "Jul" },
  { num: "08", label: "Aug" },
  { num: "09", label: "Sep" },
  { num: "10", label: "Oct" },
  { num: "11", label: "Nov" },
  { num: "12", label: "Dec" },
];

function endOfMonthIso(year, monthStr) {
  const y = Number(year);
  const m = Number(monthStr);
  const lastDay = new Date(y, m, 0).getDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
}

function addDaysIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export default function QuickExpiryPicker({
  value = "",
  onChange,
  isFastExpirable = false,
}) {
  const currentYear = new Date().getFullYear();
  const years = [currentYear, currentYear + 1, currentYear + 2, currentYear + 3, currentYear + 4];

  const [selectedYear, setSelectedYear] = useState(
    value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? Number(value.slice(0, 4)) : currentYear + 1
  );
  const selectedMonth =
    value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.slice(5, 7) : "";

  useEffect(() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      setSelectedYear(Number(value.slice(0, 4)));
    }
  }, [value]);

  const handleSelectYear = (yr) => {
    setSelectedYear(yr);
    if (selectedMonth) {
      onChange(endOfMonthIso(yr, selectedMonth));
    }
  };

  const handleSelectMonth = (monthNum) => {
    onChange(endOfMonthIso(selectedYear, monthNum));
  };

  return (
    <div className="space-y-2">
      {isFastExpirable ? (
        /* Fast Expirables (Dairy/Bread): 1-tap exact day buttons */
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { days: 0, label: "Today" },
            { days: 1, label: "Tomorrow" },
            { days: 2, label: "+2 Days" },
            { days: 3, label: "+3 Days" },
          ].map((p) => {
            const iso = addDaysIso(p.days);
            const active = value === iso;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange(iso)}
                className={`py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  active
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      ) : (
        /* Packaged FMCG: 2-Tap Year + Month picker (matches printed JAN-2028) */
        <div className="space-y-1.5">
          <div className="grid grid-cols-5 gap-1">
            {years.map((yr) => {
              const active = selectedYear === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => handleSelectYear(yr)}
                  className={`py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    active
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-emerald-50"
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-6 gap-1">
            {MONTHS.map((m) => {
              const active =
                selectedMonth === m.num &&
                value.startsWith(String(selectedYear));
              return (
                <button
                  key={m.num}
                  type="button"
                  onClick={() => handleSelectMonth(m.num)}
                  className={`py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-emerald-50"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Exact Date Input + Honest Clear Action */}
      <div className="flex items-center gap-2">
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
