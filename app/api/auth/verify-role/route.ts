import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import {
  checkRateLimit,
  getClientIp,
  resolveUserRole,
} from "@/lib/admin-auth";
import {
  roleToDashboardPath,
  type LoginRoleOption,
} from "@/lib/admin-types";

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json(
        { authenticated: false },
        { status: 401 }
      );
    }

    const resolved = await resolveUserRole(supabase, user);

    return NextResponse.json({
      authenticated: true,
      userId: user.id,
      email: user.email,
      role: resolved.role,
      accountStatus: resolved.accountStatus,
      fullName: resolved.fullName,
      redirectTo: roleToDashboardPath(resolved.role),
    });
  } catch (err) {
    console.error("Verify-role GET error:", err);

    return NextResponse.json(
      { error: "Unable to verify session." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request);

  // Rate-limit authentication attempts.
  if (!checkRateLimit(`verify-role:${ip}`, 30, 60_000)) {
    return NextResponse.json(
      {
        error:
          "Too many authentication attempts. Please try again shortly.",
      },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      selectedRole?: LoginRoleOption;
    };

    // Validate the selected login portal.
    if (
      body?.selectedRole !== "user" &&
      body?.selectedRole !== "lawyer" &&
      body?.selectedRole !== "admin"
    ) {
      return NextResponse.json(
        { error: "Please select a valid login portal." },
        { status: 400 }
      );
    }

    const selectedRole: LoginRoleOption = body.selectedRole;

    const supabase = await createServerSupabaseClient();

    // Verify the authenticated user on the server.
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json(
        {
          error: "Authentication session could not be verified.",
        },
        { status: 401 }
      );
    }

    // Resolve the authoritative account role and status.
    const { role, accountStatus, fullName } =
      await resolveUserRole(supabase, user);

    // Block unavailable accounts.
    if (
      accountStatus === "blocked" ||
      accountStatus === "soft_deleted"
    ) {
      await supabase.auth.signOut();

      return NextResponse.json(
        {
          error:
            "This account is currently unavailable. Please contact HexGuard support.",
        },
        { status: 403 }
      );
    }

    // Block suspended accounts.
    if (accountStatus === "suspended") {
      await supabase.auth.signOut();

      return NextResponse.json(
        {
          error:
            "This account has been temporarily suspended. Please contact HexGuard support.",
        },
        { status: 403 }
      );
    }

    // STRICT PORTAL SEPARATION
    // User Login allows clients only.
    // Lawyer Login allows lawyers only.
    // Administrative Login allows administrators only.

    const requiredRole =
      selectedRole === "user" ? "client" : selectedRole;

    if (role !== requiredRole) {
      await supabase.auth.signOut({ scope: "local" });

      let message = "Access denied.";

      if (role === "admin") {
        message =
          "Access denied. Please sign in using Administrative Login.";
      } else if (role === "lawyer") {
        message =
          "Access denied. Please sign in using Lawyer Login.";
      } else if (role === "client") {
        message =
          "Access denied. Please sign in using User Login.";
      }

      return NextResponse.json(
        { error: message },
        { status: 403 }
      );
    }

    // Redirect only after authentication, account status
    // and portal role have been verified.
    return NextResponse.json({
      verified: true,
      role,
      fullName,
      redirectTo: roleToDashboardPath(role),
    });
  } catch (err) {
    console.error("Verify-role POST error:", err);

    return NextResponse.json(
      {
        error: "Unable to verify account privileges.",
      },
      { status: 500 }
    );
  }
}