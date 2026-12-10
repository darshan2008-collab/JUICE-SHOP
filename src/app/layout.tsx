import type { Metadata } from "next";
import {
  Anybody,
  Big_Shoulders,
  Fraunces,
  Fredoka,
  Instrument_Serif,
  Inter_Tight,
  Sedgwick_Ave_Display,
} from "next/font/google";
import "./globals.css";

const anybody = Anybody({
  variable: "--font-anybody",
  subsets: ["latin"],
  axes: ["wdth"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "WONK", "opsz"],
});

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
});

const sedgwick = Sedgwick_Ave_Display({
  variable: "--font-sedgwick",
  subsets: ["latin"],
  weight: "400",
});

const bigShoulders = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "TN47 Juice — Chilled Cans & Drinks",
  description:
    "Six iconic chilled cans — Coca-Cola, Fanta, Sprite, Campa, Mirinda, and Red Bull at TN47 Juice.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={[
        anybody.variable,
        fraunces.variable,
        interTight.variable,
        fredoka.variable,
        sedgwick.variable,
        bigShoulders.variable,
        instrumentSerif.variable,
      ].join(" ")}
    >
      <body>{children}</body>
    </html>
  );
}
