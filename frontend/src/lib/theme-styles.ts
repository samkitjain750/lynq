import type { CSSProperties } from "react";
import type { Theme } from "@/lib/api";

export type ThemeLike = Pick<
  Theme,
  | "background_color"
  | "background_gradient"
  | "background_image"
  | "background_position"
  | "button_color"
  | "button_text_color"
  | "text_color"
  | "button_style"
  | "button_radius"
  | "button_shadow"
  | "font_family"
  | "avatar_shape"
  | "brand_logo"
>;

export const THEME_DEFAULTS: ThemeLike = {
  background_color: "#ffffff",
  button_color: "#000000",
  button_text_color: "#ffffff",
  text_color: "#0a0a0a",
  button_style: "fill",
  button_radius: 12,
  button_shadow: "soft",
  font_family: "Inter",
  avatar_shape: "circle",
  brand_logo: null,
  background_gradient: null,
  background_image: null,
  background_position: "50% 50%",
};

export function themeButtonStyle(t: ThemeLike, featured?: boolean): CSSProperties {
  return {
    background: t.button_style === "outline" ? "transparent" : t.button_color,
    color: t.button_style === "outline" ? t.text_color : t.button_text_color,
    borderRadius: t.button_radius,
    border:
      t.button_style === "outline"
        ? `2px solid ${t.button_color}`
        : featured
          ? `2px solid ${t.button_color}`
          : "none",
    boxShadow:
      t.button_shadow === "hard"
        ? "4px 4px 0 0 rgba(0,0,0,0.25)"
        : t.button_shadow === "soft"
          ? "0 6px 20px rgba(0,0,0,0.12)"
          : "none",
    opacity: t.button_style === "soft" ? 0.9 : 1,
  };
}

export function themeOutlineButtonStyle(t: ThemeLike): CSSProperties {
  return {
    background: "transparent",
    color: t.text_color,
    borderRadius: t.button_radius,
    border: `2px solid ${t.text_color}40`,
  };
}

/** Icon color on themed link/CTA buttons — matches button label for contrast. */
export function buttonIconColor(t: ThemeLike): string {
  return t.button_style === "outline" ? t.button_color : t.button_text_color;
}
