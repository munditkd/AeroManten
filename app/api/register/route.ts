import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/mail";

export async function POST(req: Request) {
  try {
    const { name, username, email, password } = await req.json();

    if (!username || !email || !password) {
      return NextResponse.json(
        { error: "Usuario, email y contraseña son obligatorios" },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 8 caracteres" },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (existingUser) {
      return NextResponse.json(
        { error: "Ya existe una cuenta con ese email o usuario" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // El primer usuario de una instancia nueva (base sin usuarios todavía)
    // queda como ADMIN automáticamente, para poder arrancar una instalación
    // limpia sin tener que tocar la base a mano. En instancias que ya tienen
    // usuarios, los registros nuevos son USER (no hay forma de auto-promoverse).
    const esPrimerUsuario = (await prisma.user.count()) === 0;

    const user = await prisma.user.create({
      data: {
        name,
        username,
        email,
        passwordHash,
        role: esPrimerUsuario ? "ADMIN" : "USER",
      },
      select: { id: true, email: true, username: true, name: true },
    });

    // Generar token de verificación de email (válido 24hs)
    const token = crypto.randomBytes(32).toString("hex");
    await prisma.verificationToken.create({
      data: {
        identifier: email,
        token,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    try {
      await sendVerificationEmail(email, token);
    } catch (mailError) {
      // No falla el registro si el email no se pudo enviar, pero lo logueamos
      console.error("Error enviando email de verificación:", mailError);
    }

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Error en registro:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
