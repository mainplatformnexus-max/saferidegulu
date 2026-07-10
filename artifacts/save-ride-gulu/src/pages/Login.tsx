import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Bike, Loader2, AlertCircle } from "lucide-react";

export default function Login() {
  const { signIn, error } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signIn(email, password);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-[hsl(262_46%_10%)]">
      <div
        className="absolute inset-0 bg-contain bg-center bg-no-repeat"
        style={{ backgroundImage: "url(/assets/login-bg.jpeg)" }}
      />
      <div className="absolute inset-0 bg-[hsl(262_46%_10%)]/70" />
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-purple/30 blur-3xl" />
      <div className="absolute -bottom-32 -right-24 w-96 h-96 rounded-full bg-pink/25 blur-3xl" />
      <div className="absolute top-1/3 right-1/4 w-72 h-72 rounded-full bg-blue/20 blur-3xl" />
      <div className="absolute bottom-1/4 left-1/4 w-64 h-64 rounded-full bg-yellow/10 blur-3xl" />

      <div className="w-full max-w-sm relative z-10">
        {/* Brand header */}
        <div className="text-center mb-8">
          <img src="/assets/logo.png" alt="Save Ride Gulu logo" className="w-32 h-32 object-contain mb-4 mx-auto" />
          <h1 className="text-3xl font-extrabold text-white tracking-tight leading-none">
            Save Ride Gulu
          </h1>
          <p className="text-white/40 text-xs uppercase tracking-widest mt-2">Admin Management</p>
        </div>

        <Card className="glass-dark border-white/10 shadow-2xl rounded-3xl">
          <CardHeader className="pb-4">
            <p className="text-white/70 text-sm text-center">Sign in to your admin account</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-white/70 text-sm">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@saveride.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="bg-white/5 border-white/15 text-white placeholder:text-white/30 focus-visible:ring-primary rounded-xl h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-white/70 text-sm">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="bg-white/5 border-white/15 text-white placeholder:text-white/30 focus-visible:ring-primary rounded-xl h-11"
                />
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full gradient-purple-pink border-0 text-white font-bold h-11 rounded-xl shadow-lg shadow-purple/30 hover:opacity-90 transition-opacity"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Signing in…</>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-white/30 text-xs mt-6">
          Save Ride Gulu · Gulu, Uganda
        </p>
      </div>
    </div>
  );
}
