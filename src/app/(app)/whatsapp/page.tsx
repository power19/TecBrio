"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import {
  MessageCircle,
  RefreshCw,
  Wifi,
  WifiOff,
  Loader2,
  Send,
  PhoneCall,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Image from "next/image";

type WAStatus = "disconnected" | "connecting" | "qr" | "connected";

interface Worker {
  id: number;
  name: string;
  phone: string | null;
  notificationsEnabled: boolean;
}

interface WAState {
  status: WAStatus;
  qrDataUrl: string | null;
}

const STATUS_LABEL: Record<WAStatus, string> = {
  disconnected: "Disconnected",
  connecting: "Connecting…",
  qr: "Scan QR Code",
  connected: "Connected",
};

const STATUS_COLOR: Record<WAStatus, string> = {
  disconnected: "text-slate-500",
  connecting: "text-yellow-600",
  qr: "text-blue-600",
  connected: "text-green-600",
};

export default function WhatsAppPage() {
  const [waState, setWAState] = useState<WAState>({ status: "disconnected", qrDataUrl: null });
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loadingWorkers, setLoadingWorkers] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [sendingTest, setSendingTest] = useState<number | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/whatsapp/status");
      const data = await res.json();
      setWAState(data);
    } catch {
      // silent
    }
  }, []);

  // Poll status every 3 seconds while not connected
  useEffect(() => {
    fetchStatus();
    const interval = setInterval(() => {
      if (waState.status !== "connected") {
        fetchStatus();
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [fetchStatus, waState.status]);

  useEffect(() => {
    fetch("/api/workers")
      .then((r) => r.json())
      .then((data) => {
        setWorkers(data.filter((w: Worker) => w.phone));
        setLoadingWorkers(false);
      });
  }, []);

  async function handleConnect() {
    setConnecting(true);
    try {
      await fetch("/api/whatsapp/connect", { method: "POST" });
      await fetchStatus();
    } catch {
      toast.error("Failed to initiate connection");
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    if (!confirm("Disconnect WhatsApp? You'll need to scan the QR code again.")) return;
    setDisconnecting(true);
    try {
      await fetch("/api/whatsapp/disconnect", { method: "POST" });
      await fetchStatus();
      toast.success("WhatsApp disconnected");
    } catch {
      toast.error("Failed to disconnect");
    } finally {
      setDisconnecting(false);
    }
  }

  async function sendTest(worker: Worker) {
    if (!worker.phone) return;
    setSendingTest(worker.id);
    try {
      const res = await fetch("/api/whatsapp/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: worker.phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to send");
      } else {
        toast.success(`Test sent to ${worker.name}`);
      }
    } catch {
      toast.error("Failed to send test message");
    } finally {
      setSendingTest(null);
    }
  }

  const isConnected = waState.status === "connected";

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Connection card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500">
              <MessageCircle className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-800">WhatsApp Bot</h2>
              <p className={`text-sm font-medium ${STATUS_COLOR[waState.status]}`}>
                {STATUS_LABEL[waState.status]}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {isConnected ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDisconnect}
                disabled={disconnecting}
                className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
              >
                {disconnecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <WifiOff className="mr-2 h-4 w-4" />}
                Disconnect
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={handleConnect}
                disabled={connecting || waState.status === "connecting" || waState.status === "qr"}
              >
                {connecting || waState.status === "connecting" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Wifi className="mr-2 h-4 w-4" />
                )}
                Connect
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={fetchStatus}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* QR Code display */}
        {waState.status === "qr" && waState.qrDataUrl && (
          <div className="flex flex-col items-center gap-4 py-4">
            <p className="text-sm text-slate-600 text-center">
              Open <strong>WhatsApp</strong> on your phone → <strong>Settings → Linked Devices → Link a Device</strong> and scan this QR code.
            </p>
            <div className="rounded-xl border-4 border-green-500 p-3 shadow-md">
              <Image
                src={waState.qrDataUrl}
                alt="WhatsApp QR Code"
                width={240}
                height={240}
                unoptimized
              />
            </div>
            <p className="text-xs text-slate-400">QR code refreshes automatically every 20 seconds</p>
          </div>
        )}

        {/* Connected state */}
        {isConnected && (
          <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
            WhatsApp is connected and ready to send notifications.
          </div>
        )}

        {/* Disconnected state */}
        {waState.status === "disconnected" && (
          <p className="text-sm text-slate-500">
            Click <strong>Connect</strong> to link your WhatsApp account and enable notifications for appointments and repairs.
          </p>
        )}
      </div>

      {/* Workers notifications card */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">Worker Notifications</h3>
          <p className="text-sm text-slate-500 mt-0.5">Send test messages to workers with phone numbers</p>
        </div>
        <div className="divide-y divide-slate-50">
          {loadingWorkers ? (
            <div className="py-8 text-center">
              <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
            </div>
          ) : workers.length === 0 ? (
            <div className="py-10 text-center">
              <PhoneCall className="mx-auto mb-3 h-8 w-8 text-slate-300" />
              <p className="text-sm text-slate-400">No workers with phone numbers found.</p>
              <p className="text-xs text-slate-400 mt-1">Add phone numbers in the Workers page.</p>
            </div>
          ) : (
            workers.map((w) => (
              <div key={w.id} className="flex items-center justify-between px-5 py-3.5">
                <div>
                  <p className="font-medium text-slate-900 text-sm">{w.name}</p>
                  <p className="text-xs text-slate-500 font-mono">{w.phone}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    w.notificationsEnabled ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-500"
                  }`}>
                    {w.notificationsEnabled ? "Notifications on" : "Notifications off"}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!isConnected || sendingTest === w.id}
                    onClick={() => sendTest(w)}
                  >
                    {sendingTest === w.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span className="ml-2">Test</span>
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Quick test card */}
      {isConnected && <QuickTestCard />}
    </div>
  );
}

function QuickTestCard() {
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("Hello from Tecbrio! This is a test notification. ✅");
  const [sending, setSending] = useState(false);

  async function send() {
    if (!phone) return;
    setSending(true);
    try {
      const res = await fetch("/api/whatsapp/send-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, message }),
      });
      const data = await res.json();
      if (!res.ok) toast.error(data.error ?? "Failed to send");
      else toast.success("Message sent!");
    } catch {
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <div>
        <h3 className="font-semibold text-slate-800">Quick Send</h3>
        <p className="text-sm text-slate-500 mt-0.5">Send a test message to any number</p>
      </div>
      <div className="flex gap-3">
        <Input
          placeholder="Phone number (e.g. 5551234567)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="max-w-[200px]"
        />
        <Input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="flex-1"
        />
        <Button onClick={send} disabled={sending || !phone}>
          {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
          Send
        </Button>
      </div>
    </div>
  );
}
