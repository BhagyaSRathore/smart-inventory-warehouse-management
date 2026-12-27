import jwt from "jsonwebtoken";
import { createClerkClient, verifyToken } from "@clerk/backend";
import { db } from "../db.ts";

export const ROLES = {
  ADMIN: "ADMIN",
  WAREHOUSE_MANAGER: "WAREHOUSE_MANAGER",
  STAFF: "STAFF",
};

export const normalizeRole = (role) => {
  if (!role) return ROLES.STAFF;
  const clean = String(role).trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (clean === "ADMIN" || clean === "ROLE_ADMIN") return ROLES.ADMIN;
  if (
    clean === "WAREHOUSE_MANAGER" ||
    clean === "WAREHOUSEMANAGER" ||
    clean === "MANAGER" ||
    clean === "ROLE_WAREHOUSE_MANAGER"
  ) {
    return ROLES.WAREHOUSE_MANAGER;
  }
  if (clean === "STAFF" || clean === "ROLE_STAFF") return ROLES.STAFF;
  return clean;
};

let clerkClient = null;
const getClerkClient = () => {
  if (!process.env.CLERK_SECRET_KEY) return null;
  if (!clerkClient) {
    clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
  }
  return clerkClient;
};

const getAdminEmails = () =>
  String(process.env.CLERK_ADMIN_EMAILS || "admin@inventory.com")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

const syncClerkUserToDatabase = async (claims) => {
  const clerkUserId = claims.sub;
  let email = claims.email || claims.primary_email || "";
  let name = claims.name || "";
  let clerkRole = claims.metadata?.role || claims.public_metadata?.role || "";
  let phone = "";

  const client = getClerkClient();
  if (client && (!email || !name)) {
    try {
      const remoteUser = await client.users.getUser(clerkUserId);
      const primaryEmailObj =
        remoteUser.emailAddresses?.find((e) => e.id === remoteUser.primaryEmailAddressId) ||
        remoteUser.emailAddresses?.[0];
      email = email || primaryEmailObj?.emailAddress || "";
      name =
        name ||
        remoteUser.fullName ||
        [remoteUser.firstName, remoteUser.lastName].filter(Boolean).join(" ") ||
        remoteUser.username ||
        "";
      clerkRole = clerkRole || remoteUser.publicMetadata?.role || "";
      phone = remoteUser.phoneNumbers?.[0]?.phoneNumber || "";
    } catch (err) {
      console.warn("[auth.middleware] Failed to fetch Clerk user profile:", err?.message);
    }
  }

  const normalizedEmail = email ? email.trim().toLowerCase() : `${clerkUserId}@clerk.local`;
  const usernameFallback = `clerk_${clerkUserId}`;
  const adminEmails = getAdminEmails();

  let user = await db.orm.public.User.first({ email: normalizedEmail });
  if (!user) {
    const allUsers = await db.orm.public.User.all();
    user =
      allUsers.find(
        (u) =>
          u.email?.toLowerCase() === normalizedEmail ||
          u.username === usernameFallback
      ) || null;
  }

  if (!user) {
    const assignedRole = clerkRole
      ? normalizeRole(clerkRole)
      : adminEmails.includes(normalizedEmail)
        ? ROLES.ADMIN
        : ROLES.WAREHOUSE_MANAGER;

    user = await db.orm.public.User.create({
      email: normalizedEmail,
      username: usernameFallback,
      name: name || normalizedEmail.split("@")[0],
      phone,
      passwordHash: "CLERK_MANAGED_USER",
      role: assignedRole,
    });
  }

  return {
    userId: user.id,
    clerkId: clerkUserId,
    email: user.email,
    name: user.name,
    role: normalizeRole(user.role),
    provider: "clerk",
  };
};

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access token required",
      });
    }

    const token = authHeader.split(" ")[1];

    // 1. Verify with Clerk when CLERK_SECRET_KEY is configured
    if (process.env.CLERK_SECRET_KEY) {
      try {
        const claims = await verifyToken(token, {
          secretKey: process.env.CLERK_SECRET_KEY,
        });

        if (claims?.sub) {
          req.user = await syncClerkUserToDatabase(claims);
          return next();
        }
      } catch {
        // Fall through to local JWT verification for MobileApp / legacy tokens
      }
    }

    // 2. Fallback: verify local JWT token
    if (!process.env.JWT_SECRET) {
      return res.status(401).json({
        message: "Invalid or expired token",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    decoded.role = normalizeRole(decoded.role);
    req.user = decoded;

    return next();
  } catch {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

export const requireRole = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map((r) => normalizeRole(r));

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const userRole = normalizeRole(req.user.role);

    if (!normalizedAllowed.includes(userRole)) {
      return res.status(403).json({
        message: "Access denied. Insufficient permissions for this operation.",
        requiredRoles: normalizedAllowed,
        currentRole: userRole,
      });
    }

    next();
  };
};
