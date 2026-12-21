import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import SEO from "@/components/SEO";
import brainLogo from "@/assets/brain-logo-nobg.png";
import { motion, AnimatePresence } from "framer-motion";
import {
  Stethoscope, HeartPulse, CalendarCheck, Settings,
  CheckCircle2, Loader2, Mail, Phone, KeyRound, Sparkles, ShieldCheck, ClipboardCheck, Languages, ArrowRight
} from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

// Mock phone OTP code for pilot mode
const MOCK_PHONE_OTP = "123456";

// Platform admin emails — auto-promoted
const PLATFORM_ADMIN_EMAILS = ["raviteja@elixair.uk", "raviteja.nvr@elixair.uk", "raviteja.nvr@gmail.com"];

const ROLES_INFO = [
  { key: "doctor", icon: Stethoscope, label: "Doctor" },
  { key: "nurse", icon: HeartPulse, label: "Nurse" },
  { key: "front_desk", icon: CalendarCheck, label: "Front Desk" },
  { key: "admin", icon: Settings, label: "Admin" },
] as const;

export default function Onboard() {
  const navigate = useNavigate();
  const { toast } = useToast();

  // Form state
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  

  // Email OTP state
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailResendCooldown, setEmailResendCooldown] = useState(0);

  // Phone OTP state (mock)
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneVerified, setPhoneVerified] = useState(false);

  // Final state
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);

  // Email resend cooldown timer
  useEffect(() => {
    if (emailResendCooldown <= 0) return;
    const timer = setTimeout(() => setEmailResendCooldown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [emailResendCooldown]);

  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isValidPhone = phone.trim().length >= 10;
  const isFullyVerified = emailVerified && phoneVerified;

  // --- Email OTP ---
  const sendEmailOtp = async () => {
    if (!isValidEmail) return;
    setEmailLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: true },
      });
      if (error) {
        toast({ title: "Failed to send code", description: error.message, variant: "destructive" });
      } else {
        setEmailOtpSent(true);
        setEmailResendCooldown(60);
        toast({ title: "Code sent", description: `Check your inbox at ${email}` });
      }
    } catch {
      toast({ title: "Connection error", variant: "destructive" });
    } finally {
      setEmailLoading(false);
    }
  };

  const verifyEmailOtp = async () => {
    if (emailOtp.length !== 6) return;
    setEmailLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: emailOtp,
        type: "email",
      });
      if (error) {
        toast({ title: "Invalid code", description: "Please check and try again.", variant: "destructive" });
      } else if (data.session) {
        setEmailVerified(true);
        toast({ title: "Email verified" });
      }
    } catch {
      toast({ title: "Verification failed", variant: "destructive" });
    } finally {
      setEmailLoading(false);
    }
  };

  // --- Phone OTP (Mock) ---
  const sendPhoneOtp = () => {
    if (!isValidPhone) return;
    setPhoneOtpSent(true);
    toast({
      title: "Pilot mode",
      description: "SMS verification is in pilot mode. Use code: 123456",
    });
  };

  const verifyPhoneOtp = () => {
    if (phoneOtp === MOCK_PHONE_OTP) {
      setPhoneVerified(true);
      toast({ title: "Phone verified" });
    } else {
      toast({ title: "Invalid code", description: "Use code: 123456", variant: "destructive" });
    }
  };

  // --- Create workspace and start consultation ---
  const startFirstConsultation = async () => {
    setCreatingWorkspace(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({ title: "Session error", description: "Please refresh and try again.", variant: "destructive" });
        setCreatingWorkspace(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke("onboard-user", {
        body: { email: email.trim(), phone },
      });

      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);

      // Compute trust score (non-blocking)
      supabase.functions.invoke("compute-trust-score", { body: { user_id: user.id } }).catch(() => {});

      toast({ title: "Workspace ready", description: "Opening your first consultation..." });

      if (data?.is_platform_admin) {
        navigate("/platform-admin");
      } else {
        navigate("/clinical");
      }
    } catch (err) {
      console.error("Workspace creation error:", err);
      toast({ title: "Setup failed", description: "Please try again.", variant: "destructive" });
    } finally {
      setCreatingWorkspace(false);
    }
  };

  return (
    <>
      <SEO title="Request Pilot Access — DATAelixAIr" description="Request pilot access to DATAelixAIr: pre-visit brief and medication-safety support for Indian primary care, with doctor sign-off. Pilots start with synthetic cases." />
      <div className="page-hero min-h-screen bg-background px-4 py-10 lg:py-16">
        <div className="mx-auto grid w-full max-w-6xl items-start gap-10 lg:grid-cols-[1.05fr_1fr]">
          {/* Value panel */}
          <div className="pt-2 lg:sticky lg:top-16">
            <div className="flex items-center gap-3">
              <img src={brainLogo} alt="DATAelixAIr Logo" className="h-11" />
              <span className="font-display text-2xl font-extrabold tracking-tight text-foreground">DATAelixAIr<sup className="text-[0.5em] text-muted-foreground">™</sup></span>
            </div>
            <p className="eyebrow mt-10">Clinic pilot</p>
            <h1 className="font-display mt-3 text-[clamp(2.2rem,4.5vw,3.6rem)] font-extrabold leading-[1.05] tracking-tight text-foreground">
              Request pilot access for your clinic
            </h1>
            <p className="mt-5 max-w-xl text-base font-light leading-relaxed text-muted-foreground">
              Patients answer before the visit in Telugu, Hindi or English. You receive a one-page
              pre-visit brief with red flags, medicines and allergies — a draft you review, edit and sign off.
            </p>
            <div className="mt-8 space-y-3">
              {[
                { icon: ClipboardCheck, title: "Synthetic cases first", text: "Pilots start with synthetic cases and a doctor test before any live-patient use. No live-patient pilot is running yet." },
                { icon: ShieldCheck, title: "Doctor decides", text: "Assistive, not autonomous. Nothing diagnoses or prescribes; every brief needs doctor sign-off." },
                { icon: Languages, title: "Built for your patients", text: "Type or speak, upload old prescriptions and reports, customised to your speciality." },
              ].map((row) => (
                <div key={row.title} className="modern-card flex gap-4 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><row.icon className="h-5 w-5" /></div>
                  <div><p className="font-semibold text-foreground">{row.title}</p><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{row.text}</p></div>
                </div>
              ))}
            </div>
            <ol className="mt-8 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground" aria-label="Pilot steps">
              {["Verify email", "Verify mobile", "Create demo workspace"].map((step, i) => (
                <li key={step} className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">{i + 1}</span>{step}
                  {i < 2 && <ArrowRight className="h-3.5 w-3.5" />}
                </li>
              ))}
            </ol>
          </div>
          <div className="w-full">

          {/* Main card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="modern-card space-y-6 p-6 sm:p-8"
          >
            {/* Email Section */}
            <div className="space-y-3">
              <label className="text-xs font-medium text-muted-foreground flex items-center gap-2">
                <Mail className="h-3.5 w-3.5" />
                Email
                {emailVerified && <CheckCircle2 className="h-3.5 w-3.5 text-primary ml-auto" />}
              </label>

              {!emailVerified ? (
                <>
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setEmailOtpSent(false); setEmailOtp(""); }}
                      placeholder="you@clinic.com"
                      className="h-11"
                      disabled={emailOtpSent}
                    />
                    {!emailOtpSent && (
                      <Button
                        onClick={sendEmailOtp}
                        disabled={!isValidEmail || emailLoading}
                        className="shrink-0 h-11"
                      >
                        {emailLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send Code"}
                      </Button>
                    )}
                  </div>

                  <AnimatePresence>
                    {emailOtpSent && !emailVerified && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="space-y-3"
                      >
                        <p className="text-xs text-muted-foreground">Enter the 6-digit code sent to {email}</p>
                        <div className="flex items-center gap-3">
                          <InputOTP maxLength={6} value={emailOtp} onChange={setEmailOtp}>
                            <InputOTPGroup>
                              <InputOTPSlot index={0} />
                              <InputOTPSlot index={1} />
                              <InputOTPSlot index={2} />
                              <InputOTPSlot index={3} />
                              <InputOTPSlot index={4} />
                              <InputOTPSlot index={5} />
                            </InputOTPGroup>
                          </InputOTP>
                          <Button
                            size="sm"
                            onClick={verifyEmailOtp}
                            disabled={emailOtp.length !== 6 || emailLoading}
                          >
                            {emailLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify"}
                          </Button>
                        </div>
                        <button
                          type="button"
                          onClick={sendEmailOtp}
                          disabled={emailResendCooldown > 0 || emailLoading}
                          className="text-[11px] text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
                        >
                          {emailResendCooldown > 0 ? `Resend in ${emailResendCooldown}s` : "Resend code"}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                <div className="flex items-center gap-2 text-sm text-foreground bg-muted/50 rounded-lg px-3 py-2">
                  <span>{email}</span>
                  <CheckCircle2 className="h-4 w-4 text-primary ml-auto" />
                </div>
              )}
            </div>

            {/* Phone Section */}
            <div className="space-y-3 pt-4 border-t border-border">
              <label className="text-xs font-medium text-muted-foreground flex items-center gap-2">
                <Phone className="h-3.5 w-3.5" />
                Mobile
                {phoneVerified && <CheckCircle2 className="h-3.5 w-3.5 text-primary ml-auto" />}
              </label>

              {!phoneVerified ? (
                <>
                  <div className="flex gap-2">
                    <Input
                      type="tel"
                      value={phone}
                      onChange={(e) => { setPhone(e.target.value); setPhoneOtpSent(false); setPhoneOtp(""); }}
                      placeholder="+91 98765 43210"
                      className="h-11"
                      disabled={phoneOtpSent}
                    />
                    {!phoneOtpSent && (
                      <Button
                        onClick={sendPhoneOtp}
                        disabled={!isValidPhone}
                        className="shrink-0 h-11"
                      >
                        Send Code
                      </Button>
                    )}
                  </div>

                  <AnimatePresence>
                    {phoneOtpSent && !phoneVerified && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="space-y-3"
                      >
                        <div className="rounded-lg border border-border bg-muted/50 p-2 text-center">
                          <p className="text-[11px] text-muted-foreground">
                            Pilot mode — use code: <span className="font-semibold text-foreground">123456</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <InputOTP maxLength={6} value={phoneOtp} onChange={setPhoneOtp}>
                            <InputOTPGroup>
                              <InputOTPSlot index={0} />
                              <InputOTPSlot index={1} />
                              <InputOTPSlot index={2} />
                              <InputOTPSlot index={3} />
                              <InputOTPSlot index={4} />
                              <InputOTPSlot index={5} />
                            </InputOTPGroup>
                          </InputOTP>
                          <Button
                            size="sm"
                            onClick={verifyPhoneOtp}
                            disabled={phoneOtp.length !== 6}
                          >
                            Verify
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                <div className="flex items-center gap-2 text-sm text-foreground bg-muted/50 rounded-lg px-3 py-2">
                  <span>{phone}</span>
                  <CheckCircle2 className="h-4 w-4 text-primary ml-auto" />
                </div>
              )}
            </div>


            {/* Start Consultation CTA */}
            <div className="space-y-4 pt-6 border-t border-border">
              <Button
                className="w-full h-12 text-base gap-2"
                onClick={startFirstConsultation}
                disabled={!isFullyVerified || creatingWorkspace}
              >
                {creatingWorkspace ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Creating workspace...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5" />
                    Create demo workspace
                  </>
                )}
              </Button>

              <div className="rounded-lg border border-border bg-muted/30 p-3 text-center">
                <p className="text-[11px] text-muted-foreground">
                  <span className="font-medium text-foreground">Demo Mode</span> — Real patient messaging activates after clinic verification.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Footer */}
          <div className="text-center mt-6 space-y-3">
            <p className="text-[10px] text-muted-foreground/80">
              Secure verification • Synthetic demo workspace • Doctor sign-off
            </p>
            <button
              onClick={() => navigate("/auth")}
              className="text-xs text-muted-foreground hover:text-primary transition-colors"
            >
              Already have an account? Sign in
            </button>
          </div>
          </div>
        </div>
      </div>
    </>
  );
}
