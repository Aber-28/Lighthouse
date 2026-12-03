import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Wrench } from "lucide-react";
import {
  CHECK_FOR_UPDATE_EVENT,
  maintenanceApi,
  type ChangelogEntry,
  type MaintenanceStatus,
  type UpdateCheck,
} from "@/api/maintenance";
import { queryKeys } from "@/lib/queryKeys";
import { resolveDialogView, shortSha } from "@/lib/maintenance-view";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type CheckState = "idle" | "checking" | "up-to-date" | "unsupported" | "error" | "available";

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function ChangeList({ entries }: { entries: ChangelogEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">No change notes were published for this update.</p>;
  }
  return (
    <ul className="max-h-64 space-y-1.5 overflow-y-auto rounded-md border border-border p-3 text-sm" aria-label="Changes">
      {entries.map((entry) => (
        <li key={entry.sha} className="flex gap-2">
          <span className="mt-0.5 shrink-0 font-mono text-xs text-muted-foreground">{shortSha(entry.sha)}</span>
          <span className="min-w-0 break-words">{entry.title}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * "Check for update" + maintenance mode.
 * Mounted once in the app layout. The account-menu item only fires CHECK_FOR_UPDATE_EVENT.
 */
export function MaintenanceUpdate() {
  const queryClient = useQueryClient();
  const [userOpened, setUserOpened] = useState(false);
  const [checkState, setCheckState] = useState<CheckState>("idle");
  const [check, setCheck] = useState<UpdateCheck | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [askExit, setAskExit] = useState(false);

  const statusQuery = useQuery({
    queryKey: queryKeys.maintenance,
    queryFn: maintenanceApi.status,
    retry: false,
    refetchInterval: (query) => {
      const data = query.state.data as MaintenanceStatus | undefined;
      return userOpened || query.state.status === "error" || data?.maintenance || (data && data.phase !== "idle") ? 3000 : false;
    },
  });
  const status = statusQuery.data;
  const setStatus = useCallback(
    (next: MaintenanceStatus) => queryClient.setQueryData(queryKeys.maintenance, (prev: MaintenanceStatus | undefined) => ({ ...next, canManage: prev?.canManage ?? next.canManage })),
    [queryClient],
  );

  const runCheck = useCallback(async () => {
    setUserOpened(true);
    setCheckState("checking");
    setMessage(null);
    try {
      const result = await maintenanceApi.check();
      setCheck(result);
      setCheckState(!result.supported ? "unsupported" : result.updateAvailable ? "available" : "up-to-date");
    } catch (error) {
      setMessage(errorText(error));
      setCheckState("error");
    }
    void queryClient.invalidateQueries({ queryKey: queryKeys.maintenance });
  }, [queryClient]);

  useEffect(() => {
    const handler = () => { void runCheck(); };
    window.addEventListener(CHECK_FOR_UPDATE_EVENT, handler);
    return () => window.removeEventListener(CHECK_FOR_UPDATE_EVENT, handler);
  }, [runCheck]);

  const startUpdate = useMutation({ mutationFn: maintenanceApi.startUpdate, onSuccess: setStatus, onError: (e) => setMessage(errorText(e)) });
  const cancel = useMutation({ mutationFn: maintenanceApi.cancel, onSuccess: setStatus, onError: (e) => setMessage(errorText(e)) });
  const acknowledge = useMutation({
    mutationFn: maintenanceApi.acknowledge,
    onSuccess: (next) => { setStatus(next); setUserOpened(false); setCheckState("idle"); setAskExit(Boolean(next.maintenance)); },
  });
  const setMode = useMutation({
    mutationFn: maintenanceApi.setMode,
    onSuccess: (next) => { setStatus(next); setAskExit(false); },
    onError: (e) => setMessage(errorText(e)),
  });

  const view = askExit ? "hidden" : resolveDialogView({
    status,
    serverUnreachable: statusQuery.isError,
    userOpened,
    checkState,
  });
  const closeable = view !== "waiting" && view !== "updating" && view !== "updated" && view !== "failed";
  const close = () => { setUserOpened(false); setCheckState("idle"); setMessage(null); };

  const entries = view === "updated" ? (status?.changelog ?? []) : (check?.changelog ?? []);
  const latest = check && check.supported ? check : null;

  return (
    <>
      {status?.maintenance && !askExit ? (
        <div
          role="status"
          className="fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs shadow-md"
        >
          <Wrench className="size-3.5 text-amber-500" aria-hidden="true" />
          <span>Maintenance mode is on. New tasks will not start.</span>
          {status.canManage && status.phase === "idle" ? (
            <button
              type="button"
              className="font-medium underline underline-offset-2 hover:no-underline"
              onClick={() => setMode.mutate(false)}
              disabled={setMode.isPending}
            >
              Switch off
            </button>
          ) : null}
        </div>
      ) : null}

      <Dialog open={view !== "hidden"} onOpenChange={(open) => { if (!open && closeable) close(); }}>
        <DialogContent showCloseButton={closeable} onInteractOutside={(e) => { if (!closeable) e.preventDefault(); }}>
          {view === "checking" ? (
            <>
              <DialogHeader>
                <DialogTitle>Checking for updates</DialogTitle>
                <DialogDescription>Asking GitHub if there is a newer version of Lighthouse…</DialogDescription>
              </DialogHeader>
              <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" aria-label="Checking" />
            </>
          ) : null}

          {view === "up-to-date" ? (
            <>
              <DialogHeader>
                <DialogTitle>Lighthouse is up to date</DialogTitle>
                <DialogDescription>
                  You are on the latest version{latest ? ` (${shortSha(latest.currentSha)})` : ""}. Nothing to do.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter><Button onClick={close}>OK</Button></DialogFooter>
            </>
          ) : null}

          {view === "unsupported" ? (
            <>
              <DialogHeader>
                <DialogTitle>Cannot update from here</DialogTitle>
                <DialogDescription>{check && !check.supported ? check.reason : ""}</DialogDescription>
              </DialogHeader>
              <DialogFooter><Button onClick={close}>OK</Button></DialogFooter>
            </>
          ) : null}

          {view === "check-error" ? (
            <>
              <DialogHeader>
                <DialogTitle>Could not check for updates</DialogTitle>
                <DialogDescription>{message}</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={close}>Close</Button>
                <Button onClick={() => void runCheck()}>Try again</Button>
              </DialogFooter>
            </>
          ) : null}

          {view === "available" ? (
            <>
              <DialogHeader>
                <DialogTitle>A new version is available</DialogTitle>
                <DialogDescription>
                  {latest ? `${shortSha(latest.currentSha)} → ${shortSha(latest.latestSha)}` : ""}
                </DialogDescription>
              </DialogHeader>
              <ChangeList entries={entries} />
              <div className="space-y-1 text-sm">
                <p className="font-medium">Go into maintenance mode and update now?</p>
                <p className="text-muted-foreground">
                  No new tasks will start. The update waits for tasks that are running to finish, then
                  Lighthouse restarts. If you choose No, nothing changes.
                </p>
              </div>
              {message ? <p className="text-sm text-destructive">{message}</p> : null}
              <DialogFooter>
                <Button variant="outline" onClick={close}>No, not now</Button>
                <Button onClick={() => startUpdate.mutate()} disabled={startUpdate.isPending}>
                  Yes, enter maintenance mode
                </Button>
              </DialogFooter>
            </>
          ) : null}

          {view === "waiting" ? (
            <>
              <DialogHeader>
                <DialogTitle>Maintenance mode is on</DialogTitle>
                <DialogDescription>
                  Waiting for {status?.activeRuns ?? 0} running task{(status?.activeRuns ?? 0) === 1 ? "" : "s"} to finish.
                  The update starts by itself when nothing is running.
                </DialogDescription>
              </DialogHeader>
              <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" aria-label="Waiting" />
              {message ? <p className="text-sm text-destructive">{message}</p> : null}
              <DialogFooter>
                <Button variant="outline" onClick={() => cancel.mutate()} disabled={cancel.isPending}>
                  Cancel update
                </Button>
              </DialogFooter>
            </>
          ) : null}

          {view === "updating" ? (
            <>
              <DialogHeader>
                <DialogTitle>Updating Lighthouse</DialogTitle>
                <DialogDescription>
                  Downloading, building and restarting. This can take several minutes and this page will be
                  unavailable for a moment. It reconnects by itself.
                </DialogDescription>
              </DialogHeader>
              <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" aria-label="Updating" />
            </>
          ) : null}

          {view === "updated" ? (
            <>
              <DialogHeader>
                <DialogTitle>Lighthouse was updated</DialogTitle>
                <DialogDescription>
                  Now on {shortSha(status?.installed?.sha ?? status?.targetSha)}. Here is what changed:
                </DialogDescription>
              </DialogHeader>
              <ChangeList entries={entries} />
              <DialogFooter>
                <Button onClick={() => acknowledge.mutate()} disabled={acknowledge.isPending}>OK</Button>
              </DialogFooter>
            </>
          ) : null}

          {view === "failed" ? (
            <>
              <DialogHeader>
                <DialogTitle>The update did not finish</DialogTitle>
                <DialogDescription>{status?.error}</DialogDescription>
              </DialogHeader>
              {status?.logTail ? (
                <pre className="max-h-48 overflow-auto rounded-md bg-muted p-3 text-xs whitespace-pre-wrap">{status.logTail}</pre>
              ) : null}
              <DialogFooter>
                <Button onClick={() => acknowledge.mutate()} disabled={acknowledge.isPending}>OK</Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={askExit} onOpenChange={() => undefined}>
        <DialogContent showCloseButton={false} onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>Leave maintenance mode?</DialogTitle>
            <DialogDescription>
              While it is on, no new tasks start. Switch it off to let your agents work again.
            </DialogDescription>
          </DialogHeader>
          {message ? <p className="text-sm text-destructive">{message}</p> : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setAskExit(false)}>No, stay in maintenance</Button>
            <Button onClick={() => setMode.mutate(false)} disabled={setMode.isPending}>Yes, leave maintenance mode</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
