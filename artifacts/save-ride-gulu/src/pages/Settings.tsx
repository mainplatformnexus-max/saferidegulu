import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Settings as SettingsIcon, KeyRound, Building2, Loader2, MapPin, Percent } from "lucide-react";
import { useSettings, updateSettings } from "@/lib/firebase-hooks";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const { settings, loading } = useSettings();
  const { toast } = useToast();

  const [form, setForm] = useState({
    businessName: "",
    supportPhone: "",
    supportEmail: "",
    currency: "UGX",
    commissionPercent: "",
    mapCenterLat: "",
    mapCenterLng: "",
  });
  const [saving, setSaving] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (!loading && !hydrated) {
      setForm({
        businessName: settings.businessName ?? "Save Ride Gulu",
        supportPhone: settings.supportPhone ?? "",
        supportEmail: settings.supportEmail ?? "",
        currency: settings.currency ?? "UGX",
        commissionPercent: settings.commissionPercent != null ? String(settings.commissionPercent) : "",
        mapCenterLat: settings.mapCenterLat != null ? String(settings.mapCenterLat) : "",
        mapCenterLng: settings.mapCenterLng != null ? String(settings.mapCenterLng) : "",
      });
      setHydrated(true);
    }
  }, [loading, hydrated, settings]);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSaveSettings() {
    setSaving(true);
    try {
      await updateSettings({
        businessName: form.businessName.trim(),
        supportPhone: form.supportPhone.trim(),
        supportEmail: form.supportEmail.trim(),
        currency: form.currency.trim() || "UGX",
        commissionPercent: form.commissionPercent ? Number(form.commissionPercent) : undefined,
        mapCenterLat: form.mapCenterLat ? Number(form.mapCenterLat) : undefined,
        mapCenterLng: form.mapCenterLng ? Number(form.mapCenterLng) : undefined,
      });
      toast({ title: "Settings saved" });
    } catch (e: any) {
      toast({ title: "Failed to save settings", description: e?.message ?? "Unknown error", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-primary" /> Settings
        </h2>
        <p className="text-muted-foreground mt-0.5 text-sm">Manage your business details and admin account.</p>
      </div>

      <Card className="border-card-border card-float">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2"><Building2 className="w-4 h-4 text-primary" /> Business Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Business Name</Label>
              <Input value={form.businessName} onChange={(e) => set("businessName", e.target.value)} placeholder="Save Ride Gulu" />
            </div>
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Input value={form.currency} onChange={(e) => set("currency", e.target.value)} placeholder="UGX" />
            </div>
            <div className="space-y-1.5">
              <Label>Support Phone</Label>
              <Input value={form.supportPhone} onChange={(e) => set("supportPhone", e.target.value)} placeholder="+256 7XX XXX XXX" />
            </div>
            <div className="space-y-1.5">
              <Label>Support Email</Label>
              <Input type="email" value={form.supportEmail} onChange={(e) => set("supportEmail", e.target.value)} placeholder="support@saveride.com" />
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1"><Percent className="w-3 h-3" /> Platform Commission (%)</Label>
              <Input type="number" min="0" max="100" value={form.commissionPercent} onChange={(e) => set("commissionPercent", e.target.value)} placeholder="15" />
            </div>
          </div>

          <div className="pt-2 border-t border-border">
            <Label className="flex items-center gap-1 mb-2"><MapPin className="w-3 h-3" /> Live Map Default Center</Label>
            <div className="grid grid-cols-2 gap-4">
              <Input type="number" step="any" value={form.mapCenterLat} onChange={(e) => set("mapCenterLat", e.target.value)} placeholder="Latitude (e.g. 2.7746)" />
              <Input type="number" step="any" value={form.mapCenterLng} onChange={(e) => set("mapCenterLng", e.target.value)} placeholder="Longitude (e.g. 32.2988)" />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">Used to center the Live Map when no rider or customer location is available yet. Defaults to Gulu, Uganda.</p>
          </div>

          <div className="flex justify-end pt-2">
            <Button onClick={handleSaveSettings} disabled={saving} className="rounded-xl gradient-purple-pink text-white gap-2">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save Settings
            </Button>
          </div>
        </CardContent>
      </Card>

      <ChangePasswordCard />
    </div>
  );
}

function ChangePasswordCard() {
  const { user, changePassword } = useAuth();
  const { toast } = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleChangePassword() {
    if (!current || !next || !confirm) {
      toast({ title: "Fill in all fields", variant: "destructive" });
      return;
    }
    if (next !== confirm) {
      toast({ title: "Passwords don't match", description: "New password and confirmation must match.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      await changePassword(current, next);
      toast({ title: "Password updated", description: "Use your new password next time you sign in." });
      setCurrent(""); setNext(""); setConfirm("");
    } catch (e: any) {
      toast({ title: "Couldn't change password", description: e?.message ?? "Unknown error", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="border-card-border card-float">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2"><KeyRound className="w-4 h-4 text-primary" /> Admin Account</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label>Admin Email</Label>
          <Input value={user?.email ?? ""} disabled />
          <p className="text-[11px] text-muted-foreground">Signing in with a Firebase account instead of this local login is handled separately.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-border">
          <div className="space-y-1.5">
            <Label>Current Password</Label>
            <Input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
          </div>
          <div className="space-y-1.5">
            <Label>New Password</Label>
            <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
          </div>
          <div className="space-y-1.5">
            <Label>Confirm New Password</Label>
            <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={handleChangePassword} disabled={submitting} className="rounded-xl gap-2">
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />} Update Password
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
