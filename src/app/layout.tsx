import type { Metadata } from "next"; import "./globals.css"; import "./night-vision.css"; import NightVisionToggle from "@/components/NightVisionToggle";
export const metadata: Metadata = { title: "FounderFlow — Discover founders. Build connections.", description: "Startup discovery and thoughtful founder outreach in one workspace." };
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}<NightVisionToggle/></body></html>}
