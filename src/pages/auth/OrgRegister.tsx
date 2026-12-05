import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { orgService } from "../../services/orgs";
import { authService } from "../../services/auth";
import { Button, Field, Input, Select, Textarea } from "../../components/common/ui";
import { FileDrop } from "../../components/common/FileDrop";
import { ORG_TYPES, ETHIOPIA_REGIONS } from "../../utils/constants";

/**
 * Journey C — organization registration in 5 clear steps:
 * 1 organization info → 2 representative → 3 license → 4 account → 5 submit.
 */
export default function OrgRegister() {
  useDocumentTitle("Register your organization");
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ name: string; demoVerificationUrl: string; note: string } | null>(null);

  const cats = useCategories();

  // Step 1
  const [name, setName] = useState("");
  const [orgType, setOrgType] = useState("ngo");
  const [categorySlug, setCategorySlug] = useState("");
  const [description, setDescription] = useState("");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");

  // Step 2
  const [repName, setRepName] = useState("");
  const [repPosition, setRepPosition] = useState("");
  const [email, setEmail] = useState("");
  const [repPhone, setRepPhone] = useState("");

  // Step 3
  const [licenseFile, setLicenseFile] = useState<File | null>(null);

  // Step 4
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);

  const validateStep1 = () => {
    if (name.trim().length < 3) return "Enter the official organization name.";
    if (!categorySlug) return "Choose a category.";
    if (description.trim().length < 30) return "Describe the organization in at least 30 characters.";
    if (!region || !city) return "Choose the region and city.";
    if (phone.trim().length < 7) return "Enter a valid phone number.";
    if (website && !/^https?:\/\//i.test(website)) return "Website must start with http:// or https://";
    return "";
  };
  const validateStep2 = () => {
    if (repName.trim().length < 2) return "Enter the representative's name.";
    if (repPosition.trim().length < 2) return "Enter their official position.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid official email.";
    if (repPhone.trim().length < 7) return "Enter a valid contact number.";
    return "";
  };
  const validateStep3 = () => (licenseFile ? "" : "Attach the organization license document (PDF or image).");
  const validateStep4 = () => {
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return "Password needs at least 8 characters with a letter and a number.";
    }
    if (!agree) return "Please accept the platform terms.";
    return "";
  };

  const submit = async () => {
    const err = validateStep4();
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await authService.registerOrg({
        name: name.trim(),
        orgType,
        categorySlug,
        description: description.trim(),
        region,
        city,
        address,
        phone,
        website,
        representativeName: repName.trim(),
        representativePosition: repPosition.trim(),
        email: email.trim().toLowerCase(),
        representativePhone: repPhone,
        license: {
          fileName: licenseFile!.name,
          mime: licenseFile!.type || "application/octet-stream",
          dataBase64: await fileToBase64(licenseFile!),
          sizeBytes: licenseFile!.size,
        },
        password,
        agreeTerms: true,
      });
      setResult({
        name: res.organization.name,
        demoVerificationUrl: res.emailVerification.demoVerificationUrl,
        note: res.emailVerification.note,
      });
      setStep(5);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    const err = [validateStep1, validateStep2, validateStep3][step - 1]?.() ?? "";
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep((s) => s + 1);
  };

  return (
    <div className="auth-wrap" style={{ alignItems: "flex-start" }}>
      <div className="card auth-card" style={{ maxWidth: 640, marginTop: 20 }}>
        <div className="auth-brand">
          <h1 style={{ fontSize: 24 }}>Register your organization</h1>
          <p className="muted small">Five short steps. Verification happens after an administrator reviews your license.</p>
        </div>

        <div className="wizard-steps" aria-hidden>
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className={n < step ? "wizard-step done" : n === step ? "wizard-step now" : "wizard-step"} />
          ))}
        </div>

        {error && <div className="form-banner error">{error}</div>}

        {step === 1 && (
          <>
            <h2 style={{ fontSize: 18, marginBottom: 16 }}>Step 1 — Organization information</h2>
            <Field label="Official organization name">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Selam Women's Legal Aid Center" />
            </Field>
            <Field label="Organization type">
              <Select value={orgType} onChange={(e) => setOrgType(e.target.value)}>
                {ORG_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Main category">
              <Select value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)}>
                <option value="">Choose a category…</option>
                {(cats.data?.categories ?? []).map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Description" hint="What does the organization do, and for whom? (30+ characters)">
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            <div className="grid-2">
              <Field label="Region">
                <Select value={region} onChange={(e) => { setRegion(e.target.value); setCity(""); }}>
                  <option value="">Choose region…</option>
                  {ETHIOPIA_REGIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </Select>
              </Field>
              <Field label="City / town">
                <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Addis Ababa" list="city-list" />
              </Field>
              <datalist id="city-list">
                {(cats.data?.services ?? []).length === 0 && null}
                {["Addis Ababa", "Adama", "Bahir Dar", "Hawassa", "Mekelle", "Dire Dawa", "Jimma", "Gondar", "Dessie", "Jijiga", "Harar"].map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <Field label="Address (optional)">
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Sub-city, woreda, landmark…" />
            </Field>
            <div className="grid-2">
              <Field label="Phone number">
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+251 …" />
              </Field>
              <Field label="Official website (optional)">
                <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://…" />
              </Field>
            </div>
            <Button onClick={next}>Continue</Button>
          </>
        )}

        {step === 2 && (
          <>
            <h2 style={{ fontSize: 18, marginBottom: 16 }}>Step 2 — Representative information</h2>
            <Field label="Representative full name">
              <Input value={repName} onChange={(e) => setRepName(e.target.value)} />
            </Field>
            <Field label="Official position">
              <Input value={repPosition} onChange={(e) => setRepPosition(e.target.value)} placeholder="e.g. Executive Director" />
            </Field>
            <Field label="Official email (used for the account)" hint="This email signs in to the organization dashboard.">
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </Field>
            <Field label="Contact number">
              <Input value={repPhone} onChange={(e) => setRepPhone(e.target.value)} />
            </Field>
            <div style={{ display: "flex", gap: 10 }}>
              <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>
              <Button onClick={next}>Continue</Button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 style={{ fontSize: 18, marginBottom: 16 }}>Step 3 — License submission</h2>
            <p className="muted small" style={{ marginBottom: 16 }}>
              Upload the organization's license or registration certificate. Documents are stored privately, are reviewed only by SafePath
              administrators, and are never published — organizations may later choose to display a redacted version.
            </p>
            <FileDrop
              label="License document"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              file={licenseFile}
              onFile={setLicenseFile}
            />
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <Button variant="ghost" onClick={() => setStep(2)}>Back</Button>
              <Button onClick={next}>Continue</Button>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h2 style={{ fontSize: 18, marginBottom: 16 }}>Step 4 — Account & submission</h2>
            <Field label="Password" hint="At least 8 characters, with a letter and a number.">
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
            </Field>
            <label className="checkbox-row" style={{ marginBottom: 18 }}>
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              I confirm the information is accurate and accept the platform terms. I understand registration does not automatically grant a
              Verified badge.
            </label>
            <div style={{ display: "flex", gap: 10 }}>
              <Button variant="ghost" onClick={() => setStep(3)}>Back</Button>
              <Button onClick={submit} disabled={busy}>
                {busy ? "Submitting…" : "Submit for verification"}
              </Button>
            </div>
          </>
        )}

        {step === 5 && result && (
          <>
            <h2 style={{ fontSize: 20, marginBottom: 12 }}>Registration submitted</h2>
            <div className="form-banner success">
              Thank you. <b>{result.name}</b> is now <b>pending verification</b>. An administrator will review the submitted license and
              contact information.
            </div>
            <div className="form-banner info">
              {result.note}
              <div style={{ marginTop: 8 }}>
                <Link to={result.demoVerificationUrl} className="link-quiet">
                  Verify your email now (demo link) →
                </Link>
              </div>
            </div>
            <Link to="/login" className="btn btn-primary">
              Go to sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

function useCategories() {
  return useQuery({ queryKey: ["categories"], queryFn: () => orgService.categories() });
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}
