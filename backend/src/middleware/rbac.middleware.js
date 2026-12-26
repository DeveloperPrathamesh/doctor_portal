import pool from "../config/database.js";

const sendUnauthorized = (res) =>
    res.status(401).json({
        success: false,
        error: {
            code: "AUTH_REQUIRED",
            message: "Authentication required.",
        },
    });

const sendForbidden = (res, code = "FORBIDDEN", message = "You do not have permission to perform this action.") =>
    res.status(403).json({
        success: false,
        error: {
            code,
            message,
        },
    });

/**
 * Checks whether the authenticated user holds at least one of the allowed global roles.
 * Must always be mounted AFTER requireAuth so req.user is populated from the database.
 *
 * @param {string | string[]} allowedRoles
 */
export const requireRole = (allowedRoles) => {
    const rolesList = (Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles])
        .filter((role) => typeof role === "string" && role.trim().length > 0);

    if (rolesList.length === 0) {
        throw new Error("requireRole requires at least one valid role code.");
    }

    return (req, res, next) => {
        if (!req.user || !Number.isInteger(req.user.id)) {
            return sendUnauthorized(res);
        }

        // Fail closed if database-loaded roles are missing or malformed
        if (!Array.isArray(req.user.roles) || req.user.roles.length === 0) {
            return sendForbidden(res, "FORBIDDEN_ROLE", "Insufficient role privileges.");
        }

        const hasMatch = rolesList.some((role) => req.user.roles.includes(role));
        if (!hasMatch) {
            return sendForbidden(res, "FORBIDDEN_ROLE", "Insufficient role privileges.");
        }

        return next();
    };
};

/**
 * Checks whether the authenticated user holds the required global permission
 * (or every permission when an array is provided).
 * Must always be mounted AFTER requireAuth.
 *
 * @param {string | string[]} requiredPermission
 */
export const requirePermission = (requiredPermission) => {
    const requiredList = (Array.isArray(requiredPermission) ? requiredPermission : [requiredPermission])
        .filter((perm) => typeof perm === "string" && perm.trim().length > 0);

    if (requiredList.length === 0) {
        throw new Error("requirePermission requires at least one valid permission code.");
    }

    return (req, res, next) => {
        if (!req.user || !Number.isInteger(req.user.id)) {
            return sendUnauthorized(res);
        }

        // Fail closed if database-loaded permissions are missing or malformed
        if (!Array.isArray(req.user.permissions) || req.user.permissions.length === 0) {
            return sendForbidden(res, "FORBIDDEN_PERMISSION", "You lack the required permission.");
        }

        const hasAll = requiredList.every((perm) => req.user.permissions.includes(perm));
        if (!hasAll) {
            return sendForbidden(res, "FORBIDDEN_PERMISSION", "You lack the required permission.");
        }

        return next();
    };
};

/**
 * Clinic-scoped authorization middleware.
 * Evaluates membership strictly against clinic_owners and clinic_staff in MySQL
 * for the authenticated req.user.id and the target clinicId.
 *
 * Never treats clinic roles as global roles, and never grants clinic ownership
 * merely because a doctor is associated via doctor_clinics.
 *
 * @param {object} options
 * @param {string[]} [options.ownerRoles] - e.g. ["OWNER", "AUTHORIZED_REPRESENTATIVE"]
 * @param {string[]} [options.staffRoles] - e.g. ["CLINIC_ADMIN", "RECEPTIONIST", "STAFF"]
 * @param {(req: import("express").Request) => number | string | undefined} [options.getClinicId]
 * @param {(req: import("express").Request) => number | string | null | undefined} [options.getLocationId]
 */
export const requireClinicAccess = ({
    ownerRoles = [],
    staffRoles = [],
    getClinicId = (req) => req.params?.clinicId,
    getLocationId = () => null,
} = {}) => {
    if (ownerRoles.length === 0 && staffRoles.length === 0) {
        throw new Error("requireClinicAccess requires at least one ownerRole or staffRole.");
    }

    return async (req, res, next) => {
        if (!req.user || !Number.isInteger(req.user.id)) {
            return sendUnauthorized(res);
        }

        const rawClinicId = getClinicId(req);
        const clinicId = Number(rawClinicId);
        if (!Number.isInteger(clinicId) || clinicId <= 0) {
            return res.status(400).json({
                success: false,
                error: {
                    code: "INVALID_CLINIC_CONTEXT",
                    message: "A valid clinic ID is required for this operation.",
                },
            });
        }

        const rawLocationId = getLocationId(req);
        const locationId =
            rawLocationId === null || rawLocationId === undefined || rawLocationId === ""
                ? null
                : Number(rawLocationId);

        if (locationId !== null && (!Number.isInteger(locationId) || locationId <= 0)) {
            return res.status(400).json({
                success: false,
                error: {
                    code: "INVALID_LOCATION_CONTEXT",
                    message: "Invalid clinic location ID.",
                },
            });
        }

        try {
            if (ownerRoles.length > 0) {
                const placeholders = ownerRoles.map(() => "?").join(", ");
                const [ownerRows] = await pool.execute(
                    `SELECT id, ownership_role
                     FROM clinic_owners
                     WHERE clinic_id = ?
                       AND user_id = ?
                       AND membership_status = 'ACTIVE'
                       AND ownership_role IN (${placeholders})
                     LIMIT 1`,
                    [clinicId, req.user.id, ...ownerRoles]
                );

                if (ownerRows.length > 0) {
                    req.clinicAccess = {
                        clinicId,
                        locationId: null,
                        membershipType: "OWNER",
                        role: ownerRows[0].ownership_role,
                    };
                    return next();
                }
            }

            if (staffRoles.length > 0) {
                const placeholders = staffRoles.map(() => "?").join(", ");
                const params = [clinicId, req.user.id, ...staffRoles];
                let locationClause = "";

                // If a specific branch is requested, allow clinic-wide staff (clinic_location_id IS NULL)
                // or staff explicitly assigned to that exact branch.
                if (locationId !== null) {
                    locationClause = "AND (clinic_location_id IS NULL OR clinic_location_id = ?)";
                    params.push(locationId);
                }

                const [staffRows] = await pool.execute(
                    `SELECT id, staff_role, clinic_location_id
                     FROM clinic_staff
                     WHERE clinic_id = ?
                       AND user_id = ?
                       AND membership_status = 'ACTIVE'
                       AND staff_role IN (${placeholders})
                       ${locationClause}
                     LIMIT 1`,
                    params
                );

                if (staffRows.length > 0) {
                    req.clinicAccess = {
                        clinicId,
                        locationId: staffRows[0].clinic_location_id,
                        membershipType: "STAFF",
                        role: staffRows[0].staff_role,
                    };
                    return next();
                }
            }

            return sendForbidden(
                res,
                "FORBIDDEN_CLINIC_ACCESS",
                "You do not have the required membership for this clinic."
            );
        } catch (error) {
            // Fail closed without exposing internal SQL errors
            console.error("[requireClinicAccess] Authorization check failed:", {
                name: error?.name,
                code: error?.code,
            });
            return res.status(500).json({
                success: false,
                error: {
                    code: "INTERNAL_SERVER_ERROR",
                    message: "Unable to verify clinic authorization.",
                },
            });
        }
    };
};
