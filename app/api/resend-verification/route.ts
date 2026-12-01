import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/mail";

// Reenvía el email de verificación, pero SOLO si las credenciales son
// correctas: así no filtra qué emails/usuarios están registrados (un atacante
// sin la contraseña siempre recibe "invalid"). Lo usa el login para distinguir
// "falta verificar el email" de "credenciales incorrectas" sin exponer cuál de
// las dos cosas pasó cuando la contraseña está mal.
export async function POST(req: Request) {
  try {
    const { identifier, password } = await req.json();
    if (!identifier || !password) {
      return NextResponse.json({ status: "invalid" });
    }

    const user = await prisma.user.findFirst({
      where: { OR: [{ email: identifier }, { username: identifier }] },
    });
    if (!user) return NextResponse.json({ status: "invalid" });

    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    if (!passwordOk) return NextResponse.json({ status: "invalid" });

    // Credenciales correctas:
    if (user.emailVerified) {
      return NextResponse.json({ status: "verified" });
    }

    // Email sin verificar → regenerar token (válido 24hs) y reenviar el link.
    const token = crypto.randomBytes(32).toString("hex");
    await prisma.verificationToken.create({
      data: {
        identifier: user.email,
        token,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    try {
      await sendVerificationEmail(user.email, token);
      return NextResponse.json({ status: "resent", email: user.email });
    } catch (mailError) {
      console.error("No se pudo reenviar el email de verificación:", mailError);
      return NextResponse.json({ status: "resent_failed", email: user.email });
    }
  } catch {
    return NextResponse.json({ status: "invalid" });
  }
}
