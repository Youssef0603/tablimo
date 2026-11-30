import { ImageResponse } from "next/og";
import { IconImage } from "@/components/brand/icon-image";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<IconImage size={32} rounded />, size);
}
