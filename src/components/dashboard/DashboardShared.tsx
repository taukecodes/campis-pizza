"use client";

import React, { useState } from "react";
import { apiRequest } from "@/lib/api";
import { useAuth, useToast } from "@/context/AppProviders";
import type { AuthUser } from "@/lib/constants";
import ImageUploader from "@/components/ImageUploader";

export function StatCard({
  label,
  value,
  subtext,
  accent = "red",
}: {
  label: string;
  value: string | number;
  subtext?: string;
  accent?: "red" | "amber" | "emerald" | "stone";
}) {
  const accentMap = {
    red: "border-red-100 bg-white dark:border-red-950/60 dark:bg-[#170E0D]",
    amber:
      "border-amber-200/70 bg-amber-50/40 dark:border-amber-900/50 dark:bg-amber-950/20",
    emerald:
      "border-emerald-200/70 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20",
    stone:
      "border-stone-200 bg-white dark:border-stone-800 dark:bg-[#170E0D]",
  };

  return (
    <div className={`rounded-2xl border p-5 shadow-xs ${accentMap[accent]}`}>
      <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
        {label}
      </p>
      <p className="mt-2 font-serif text-3xl font-extrabold text-stone-900 dark:text-stone-100">
        {value}
      </p>
      {subtext && (
        <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
          {subtext}
        </p>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status?: string }) {
  const normalized = String(status || "pending").toLowerCase();
  const styles: Record<string, string> = {
    approved:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300",
    completed:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300",
    paid: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300",
    accepted:
      "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300",
    demo_paid:
      "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300",
    pending:
      "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
    unpaid:
      "bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300",
    rejected:
      "bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300",
    cancelled:
      "bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
        styles[normalized] || styles.pending
      }`}
    >
      {normalized.replace("_", " ")}
    </span>
  );
}

export function ProfileSettingsPanel() {
  const { user, setUser } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [address, setAddress] = useState(user?.address || "");
  const [image, setImage] = useState(user?.image || "");
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name cannot be empty.");
      return;
    }

    try {
      setSaving(true);
      const res = await apiRequest<{ user: AuthUser }>("/api/auth/profile", {
        method: "PATCH",
        auth: true,
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          image: image.trim(),
        }),
      });
      if (res.user) {
        setUser(res.user);
      }
      toast.success("Profile settings updated.");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl rounded-3xl border border-stone-200 bg-white p-6 shadow-xs dark:border-stone-800 dark:bg-[#170E0D]">
      <h2 className="font-serif text-2xl font-bold text-stone-900 dark:text-stone-100">
        Profile Settings
      </h2>
      <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
        Manage your display name, contact details, and ImgBB-hosted avatar.
      </p>

      <form onSubmit={handleSave} className="mt-6 space-y-4">
        <ImageUploader
          label="Profile Photo"
          value={image}
          onChange={setImage}
          helperText="JPG, PNG, WEBP, GIF up to 5 MB (uploaded via Express to ImgBB)"
          shape="circle"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Email Address (Read-only)
            </label>
            <input
              type="email"
              disabled
              value={user.email}
              className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-100 px-3.5 py-2.5 text-sm text-stone-500 dark:border-stone-800 dark:bg-stone-900/60 dark:text-stone-400"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555-0192"
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              Role &amp; Plan
            </label>
            <div className="mt-1 flex h-[42px] items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 text-xs font-bold uppercase text-stone-700 dark:border-stone-800 dark:bg-stone-900/60 dark:text-stone-300">
              <span>{user.role}</span>
              {user.role === "vendor" && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    user.premium
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200"
                      : "bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300"
                  }`}
                >
                  {user.premium ? "Premium" : "Standard"}
                </span>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
            Default Address / Kitchen Location
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, neighborhood, city"
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-red-500 focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Profile Changes"}
        </button>
      </form>
    </div>
  );
}
