import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
const key = () => { if (!process.env.AUTH_SECRET) throw new Error("AUTH_SECRET is not configured."); return new TextEncoder().encode(process.env.AUTH_SECRET); };
export async function setSession(userId: string) { const token = await new SignJWT({ sub: userId }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(key()); (await cookies()).set("founderflow_session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 }); }
export async function getUserId(): Promise<string | null> { const token = (await cookies()).get("founderflow_session")?.value; if (!token) return null; try { return (await jwtVerify(token, key())).payload.sub ?? null; } catch { return null; } }
