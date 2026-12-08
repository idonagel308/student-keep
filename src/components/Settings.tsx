"use client";

import { useEffect, useId, useState } from "react";
import { Modal } from "@/components/Modal";
import { ActionForm } from "@/components/ActionForm";
import { logout, deleteAccount } from "@/app/actions/auth";
import { DeleteButton } from "@/components/DeleteButton";
import { SubmitButton } from "@/components/SubmitButton";
import {
  setLanguage,
  setDegreeSettings,
  setGoogleSyncPreferences,
  disconnectGoogleCalendar,
} from "@/app/actions/settings";
import { inputClass, labelClass, btnPrimary } from "@/components/ui";
import { GearIcon, LogoutIcon } from "@/components/icons";
import { t } from "@/lib/i18n/t";
import type { Lang } from "@/lib/i18n/dictionary";

const THEME_STORAGE_KEY = "theme";

function currentTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function segStyle(active: boolean): string {
  return active ? "btn btn-primary" : "btn btn-secondary";
}

export function Settings({
  lang,
  user,
  degreeName,
  creditsRequired,
  google,
}: {
  lang: Lang;
  user: { name: string | null; email: string };
  degreeName: string | null;
  creditsRequired: number | null;
  google: { connected: boolean; syncLectures: boolean; syncHomework: boolean; syncExams: boolean };
}) {
  const id = useId();
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(currentTheme());
  }, []);

  function applyTheme(next: "light" | "dark") {
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  }

  const initial = (user.name || user.email).charAt(0).toUpperCase();

  return (
    <Modal
      closeLabel={t(lang, "close")}
      title={t(lang, "settings")}
      trigger={(open) => (
        <button
          type="button"
          onClick={open}
          className="btn btn-icon btn-ghost"
          aria-label={t(lang, "settings")}
        >
          <GearIcon />
        </button>
      )}
    >
      {() => (
        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          {/* Appearance */}
          <div>
            <div
              style={{
                fontSize: 10,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--color-accent)",
                marginBottom: 10,
              }}
            >
              {t(lang, "appearance")}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className={segStyle(theme === "light")} onClick={() => applyTheme("light")}>
                {t(lang, "day")}
              </button>
              <button type="button" className={segStyle(theme === "dark")} onClick={() => applyTheme("dark")}>
                {t(lang, "night")}
              </button>
            </div>
          </div>

          {/* Language */}
          <div>
            <div
              style={{
                fontSize: 10,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--color-accent)",
                marginBottom: 10,
              }}
            >
              {t(lang, "language")}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <form action={setLanguage}>
                <input type="hidden" name="lang" value="en" />
                <SubmitButton className={segStyle(lang === "en")}>
                  {t(lang, "english")}
                </SubmitButton>
              </form>
              <form action={setLanguage}>
                <input type="hidden" name="lang" value="he" />
                <SubmitButton className={segStyle(lang === "he")}>
                  {t(lang, "hebrew")}
                </SubmitButton>
              </form>
            </div>
            <p style={{ fontSize: "11.5px", color: "var(--color-neutral-500)", margin: "10px 0 0", lineHeight: 1.5 }}>
              {t(lang, "languageNote")}
            </p>
          </div>

          {/* Degree */}
          <div>
            <div
              style={{
                fontSize: 10,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--color-accent)",
                marginBottom: 10,
              }}
            >
              {t(lang, "degreeSettingsLabel")}
            </div>
            <ActionForm action={setDegreeSettings} resetOnSuccess={false}>
              {(pending) => (
                <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
                  <div className="field">
                    <label className={labelClass} htmlFor={`${id}-degreeNameLabel`}>{t(lang, "degreeNameLabel")}</label>
                    <input id={`${id}-degreeNameLabel`}
                      name="degreeName"
                      defaultValue={degreeName ?? ""}
                      placeholder={t(lang, "degreeNamePlaceholder")}
                      className={inputClass}
                    />
                  </div>
                  <div className="field">
                    <label className={labelClass} htmlFor={`${id}-creditsRequiredLabel`}>{t(lang, "creditsRequiredLabel")}</label>
                    <input id={`${id}-creditsRequiredLabel`}
                      type="number"
                      name="creditsRequired"
                      min={0}
                      defaultValue={creditsRequired ?? ""}
                      className={inputClass}
                    />
                  </div>
                  <button type="submit" disabled={pending} className={`${btnPrimary} btn-block`} style={{ marginTop: 0 }}>
                    {pending ? t(lang, "saving") : t(lang, "save")}
                  </button>
                </div>
              )}
            </ActionForm>
            <p style={{ fontSize: "11.5px", color: "var(--color-neutral-500)", margin: "10px 0 0", lineHeight: 1.5 }}>
              {t(lang, "degreeSettingsNote")}
            </p>
          </div>

          {/* Google Calendar / Tasks */}
          <div>
            <div
              style={{
                fontSize: 10,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--color-accent)",
                marginBottom: 10,
              }}
            >
              {t(lang, "googleSyncLabel")}
            </div>
            {!google.connected ? (
              <>
                <a href="/api/google/connect" className={`${btnPrimary} btn-block`} style={{ textDecoration: "none" }}>
                  {t(lang, "connectGoogle")}
                </a>
                <p style={{ fontSize: "11.5px", color: "var(--color-neutral-500)", margin: "10px 0 0", lineHeight: 1.5 }}>
                  {t(lang, "googleSyncNote")}
                </p>
              </>
            ) : (
              <>
                <p style={{ fontSize: "12.5px", color: "var(--color-accent-700)", margin: "0 0 12px" }}>
                  {t(lang, "googleConnected")}
                </p>
                <ActionForm action={setGoogleSyncPreferences} resetOnSuccess={false}>
                  {(pending) => (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="syncLectures" defaultChecked={google.syncLectures} />
                        {t(lang, "syncLecturesLabel")}
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="syncHomework" defaultChecked={google.syncHomework} />
                        {t(lang, "syncHomeworkLabel")}
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="syncExams" defaultChecked={google.syncExams} />
                        {t(lang, "syncExamsLabel")}
                      </label>
                      <button type="submit" disabled={pending} className={`${btnPrimary} btn-block`} style={{ marginTop: 4 }}>
                        {pending ? t(lang, "saving") : t(lang, "save")}
                      </button>
                      <button
                        type="submit"
                        name="force"
                        value="1"
                        disabled={pending}
                        className="btn btn-secondary btn-block"
                      >
                        {t(lang, "resendAllGoogle")}
                      </button>
                      <p style={{ fontSize: "11.5px", color: "var(--color-neutral-500)", margin: 0, lineHeight: 1.5 }}>
                        {t(lang, "resendAllGoogleNote")}
                      </p>
                    </div>
                  )}
                </ActionForm>
                <form action={disconnectGoogleCalendar}>
                  <SubmitButton className="btn btn-secondary btn-block" style={{ marginTop: 8 }}>
                    {t(lang, "disconnectGoogle")}
                  </SubmitButton>
                </form>
              </>
            )}
          </div>

          {/* Account */}
          <div>
            <div
              style={{
                fontSize: 10,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "var(--color-accent)",
                marginBottom: 10,
              }}
            >
              {t(lang, "account")}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  display: "grid",
                  placeItems: "center",
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: "var(--color-accent)",
                  color: "var(--color-bg)",
                  fontWeight: 600,
                  fontSize: 14,
                  flex: "none",
                }}
              >
                {initial}
              </div>
              <div>
                <div style={{ fontSize: "14.5px" }}>{user.name ?? user.email}</div>
                <div style={{ fontSize: "11.5px", color: "var(--color-neutral-500)" }}>
                  {t(lang, "signedInAs")}
                </div>
              </div>
            </div>
            <form action={logout}>
              <SubmitButton
                className="btn btn-secondary btn-block"
                style={{ marginTop: 16, gap: 7, color: "var(--color-accent-2)" }}
              >
                <LogoutIcon />
                {t(lang, "logOut")}
              </SubmitButton>
            </form>
          </div>

          {/* Danger zone */}
          <div style={{ borderTop: "1px solid var(--color-divider)", paddingTop: 20 }}>
            <p style={{ fontSize: "11.5px", color: "var(--color-accent-2)", margin: "0 0 10px", lineHeight: 1.5 }}>
              {t(lang, "deleteAccountWarning")}
            </p>
            <DeleteButton
              action={deleteAccount}
              hidden={{}}
              label={t(lang, "deleteAccountLabel")}
              className="btn btn-secondary btn-block"
              confirmMessage={t(lang, "deleteAccountConfirm")}
            />
          </div>
        </div>
      )}
    </Modal>
  );
}
