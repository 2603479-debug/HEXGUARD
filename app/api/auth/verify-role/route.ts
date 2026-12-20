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
      return NextResponse.json({ authenticated: false }, { status: 401 });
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
  if (!checkRateLimit(`verify-role:${ip}`, 30, 60_000)) {
    return NextResponse.json(
      { error: "Too many authentication attempts. Please try again shortly." },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      selectedRole?: LoginRoleOption;
    };
    const selectedRole: LoginRoleOption =
      body.selectedRole === "lawyer" || body.selectedRole === "admin"
        ? body.selectedRole
        : "user";

    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return NextResponse.json(
        { error: "Authentication session could not be verified." },
        { status: 401 }
      );
    }

    const { role, accountStatus, fullName } = await resolveUserRole(
      supabase,
      user
    );

    if (accountStatus === "blocked" || accountStatus === "soft_deleted") {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            "This account is currently unavailable. Please contact HexGuard support.",
        },
        { status: 403 }
      );
    }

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

    // Strict check: selecting "Administrative Login" or "Lawyer Login"
    // NEVER grants that role.
    if (selectedRole === "admin" && role !== "admin") {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            "Access denied. This account does not have administrator privileges.",
        },
        { status: 403 }
      );
    }

    if (selectedRole === "lawyer" && role !== "lawyer" && role !== "admin") {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            "This account is not registered as a lawyer. Please sign in using User Login.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      verified: true,
      role,
      fullName,
      redirectTo: roleToDashboardPath(role),
    });
  } catch (err) {
    console.error("Verify-role POST error:", err);
    return NextResponse.json(
      { error: "Unable to verify account privileges." },
      { status: 500 }
    );
  }
}
