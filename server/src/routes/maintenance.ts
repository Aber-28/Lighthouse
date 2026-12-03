import { Router } from "express";
import { badRequest } from "../errors.js";
import { assertBoard, assertInstanceAdmin } from "./authz.js";
import type { MaintenanceMode } from "../services/maintenance-mode.js";

/**
 * "Check for update" and maintenance mode. Anyone signed in can see the state
 * (the banner needs it); only an instance admin can change anything.
 */
export function maintenanceRoutes(maintenance: MaintenanceMode) {
  const router = Router();

  router.get("/instance/maintenance", (req, res) => {
    assertBoard(req);
    const status = maintenance.status();
    res.json({
      ...status,
      canManage: req.actor.source === "local_implicit" || Boolean(req.actor.isInstanceAdmin),
      logTail: status.phase === "failed" ? maintenance.readLogTail() : "",
    });
  });

  router.post("/instance/maintenance/check", async (req, res) => {
    assertInstanceAdmin(req);
    let result;
    try {
      result = await maintenance.check();
    } catch (error) {
      throw badRequest(`Could not check GitHub: ${error instanceof Error ? error.message : String(error)}`);
    }
    res.json({ ...result, state: maintenance.status() });
  });

  router.post("/instance/maintenance/start-update", (req, res) => {
    assertInstanceAdmin(req);
    try { maintenance.startUpdate(); } catch (error) { throw badRequest(error instanceof Error ? error.message : String(error)); }
    res.json(maintenance.status());
  });

  router.post("/instance/maintenance/cancel", (req, res) => {
    assertInstanceAdmin(req);
    try { maintenance.cancelUpdate(); } catch (error) { throw badRequest(error instanceof Error ? error.message : String(error)); }
    res.json(maintenance.status());
  });

  router.post("/instance/maintenance/acknowledge", (req, res) => {
    assertInstanceAdmin(req);
    maintenance.acknowledge();
    res.json(maintenance.status());
  });

  router.post("/instance/maintenance/mode", (req, res) => {
    assertInstanceAdmin(req);
    if (typeof req.body?.on !== "boolean") throw badRequest("Send { \"on\": true } or { \"on\": false }.");
    try { maintenance.setMaintenance(req.body.on); } catch (error) { throw badRequest(error instanceof Error ? error.message : String(error)); }
    res.json(maintenance.status());
  });

  return router;
}
